import {
  MAX_CONTEXT_TOKENS,
  RECENT_CONTEXT_TOKENS,
} from "../config/constants";
import type { ChatFunctionTool, ChatMessage } from "../core/llm/llm.types";
import { logger } from "../utils/logger";
import { estimateTokens } from "./context-estimator";
import type { EmitAgentProgress } from "../run/agent-run.types";
import { archiveSuccessfulWrite } from "./tool-output-archive";
import type { AgentWorkspace } from "../sandbox/agent-workspace";
import {
  createSummaryMessage,
  getExistingSummary,
  isSummaryMessage,
  summarizeMessages,
} from "./summarizer";

type MutableToolCall = {
  id: string;
  function: { name: string; arguments: string };
};

type MutableMessage = {
  role: string;
  content?: unknown;
  tool_calls?: MutableToolCall[];
  tool_call_id?: string;
};

const MIN_WRITE_ARCHIVE_CHARS = 1_000;

function parseJsonObject(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== "string") return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

function messageContent(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === undefined || value === null) return "";
  return JSON.stringify(value);
}

async function archiveSuccessfulWrites(
  messages: ChatMessage[],
  agentName: string,
  workspace?: AgentWorkspace,
): Promise<number> {
  const candidate = structuredClone(messages) as unknown as MutableMessage[];
  let archivedCount = 0;

  for (let index = 0; index < candidate.length; index++) {
    const assistantMessage = candidate[index];
    if (assistantMessage?.role !== "assistant" || !assistantMessage.tool_calls) {
      continue;
    }

    for (const toolCall of assistantMessage.tool_calls) {
      if (toolCall.function.name !== "write_file") continue;

      const args = parseJsonObject(toolCall.function.arguments);
      if (
        !args ||
        typeof args.path !== "string" ||
        typeof args.content !== "string" ||
        args.content.length < MIN_WRITE_ARCHIVE_CHARS ||
        args.content.includes("[File content archived at ")
      ) {
        continue;
      }

      const resultMessage = candidate
        .slice(index + 1)
        .find(
          (message) =>
            message.role === "tool" && message.tool_call_id === toolCall.id,
        );
      const result = parseJsonObject(messageContent(resultMessage?.content));
      if (result?.success !== true) continue;

      try {
        const task = [...candidate.slice(0, index)]
          .reverse()
          .find((message) => message.role === "user")?.content;
        const archiveRecord = {
          tool: "write_file",
          task: messageContent(task).slice(0, 4_000),
          path: args.path,
          content: args.content,
          createdAt: new Date().toISOString(),
        };
        const archivePath = workspace
          ? `.agent-archives/${crypto.randomUUID()}.json`
          : await archiveSuccessfulWrite(archiveRecord);
        if (workspace) await workspace.writeFile(archivePath, JSON.stringify(archiveRecord, null, 2));

        // Keep the assistant tool call and its matching tool result intact.
        // Only replace the large argument value that consumed prompt context.
        toolCall.function.arguments = JSON.stringify({
          ...args,
          content: `[File content archived at ${archivePath}; write succeeded. This is a reference, not file content.]`,
        });
        archivedCount++;
      } catch (error) {
        logger.warning(
          `${agentName}: Could not archive a successful write; preserving its original tool call.`,
        );
        logger.debug(`${agentName}: Write archive error`, error);
      }
    }
  }

  if (archivedCount > 0) {
    messages.splice(0, messages.length, ...(candidate as ChatMessage[]));
    logger.compaction(
      `${agentName}: Archived ${archivedCount} successful write payload(s); tool-call/result pairs were preserved.`,
    );
  }

  return archivedCount;
}

/** Keep the most recent complete tool exchange after the summary. */
function findRecentTailStart(
  messages: ChatMessage[],
  targetTokens: number,
): number {
  let start = messages.length;
  let recentTokens = 0;

  while (start > 0 && recentTokens < targetTokens) {
    start--;
    recentTokens += estimateTokens([messages[start]!], []);
  }

  const firstKeptMessage = messages[start];
  if (firstKeptMessage?.role === "tool" && firstKeptMessage.tool_call_id) {
    const assistantIndex = messages
      .slice(0, start)
      .findLastIndex(
        (message) =>
          message.role === "assistant" &&
          "tool_calls" in message &&
          message.tool_calls?.some(
            (toolCall) => toolCall.id === firstKeptMessage.tool_call_id,
          ),
      );

    if (assistantIndex >= 0) start = assistantIndex;
  }

  return start;
}

function getSystemMessage(messages: ChatMessage[]): ChatMessage | undefined {
  return messages[0]?.role === "system" ? messages[0] : undefined;
}

export async function compactMessages(
  messages: ChatMessage[],
  tools: ChatFunctionTool[],
  agentName: string,
  onProgress?: EmitAgentProgress,
  workspace?: AgentWorkspace,
): Promise<void> {
  const archivedCount = await archiveSuccessfulWrites(messages, agentName, workspace);
  const tokenCount = estimateTokens(messages, tools);

  if (archivedCount > 0) {
    await onProgress?.({
      type: "context.compacted",
      data: { archivedWriteCount: archivedCount, estimatedTokens: tokenCount },
    });
  }

  if (tokenCount < MAX_CONTEXT_TOKENS) {
    if (archivedCount > 0) {
      logger.tokens(
        `${agentName}: Estimated context after write archival: ${tokenCount} tokens`,
      );
    }
    return;
  }

  logger.compaction(
    `${agentName}: Context reached the summarization threshold (${MAX_CONTEXT_TOKENS} estimated tokens).`,
  );
  logger.tokens(`${agentName}: Estimated tokens before summarization: ${tokenCount}`);
  await onProgress?.({
    type: "context.summarization.started",
    data: { estimatedTokens: tokenCount },
  });

  const systemMessage = getSystemMessage(messages);
  const previousSummary = getExistingSummary(messages);
  const conversationMessages = messages
    .slice(systemMessage ? 1 : 0)
    .filter((message) => !isSummaryMessage(message));

  // Preserve recent messages verbatim so the model sees its latest tool results
  // and the exact active request after older history has been summarized.
  const tailStart = findRecentTailStart(
    conversationMessages,
    RECENT_CONTEXT_TOKENS,
  );
  const olderMessages = conversationMessages.slice(0, tailStart);
  const recentMessages = conversationMessages.slice(tailStart);

  if (olderMessages.length === 0) {
    logger.warning(
      `${agentName}: Context is over the threshold, but there is no older history to summarize; preserving the current request and tool exchange.`,
    );
    await onProgress?.({
      type: "context.summarization.skipped",
      data: { reason: "No older messages can be summarized safely." },
    });
    return;
  }

  try {
    const updatedSummary = await summarizeMessages(
      previousSummary,
      olderMessages,
    );


    const rebuiltMessages: ChatMessage[] = [
      ...(systemMessage ? [systemMessage] : []),
      createSummaryMessage(updatedSummary),
      ...recentMessages,
    ];

    messages.splice(0, messages.length, ...rebuiltMessages);

    const finalTokenCount = estimateTokens(messages, tools);
    logger.success(
      `${agentName}: Older conversation summarized; recent messages were preserved.`,
    );
    logger.info(agentName, `Before: ${tokenCount} estimated tokens`);
    logger.info(agentName, `After: ${finalTokenCount} estimated tokens`);
    await onProgress?.({
      type: "context.summarization.completed",
      data: { beforeTokens: tokenCount, afterTokens: finalTokenCount },
    });
  } catch (error) {
    logger.error(
      `${agentName}: Summarization failed. The existing conversation history is preserved.`,
      error,
    );
    await onProgress?.({
      type: "context.summarization.failed",
      data: { message: "Summarization failed; the current history was preserved." },
    });
  }
}
