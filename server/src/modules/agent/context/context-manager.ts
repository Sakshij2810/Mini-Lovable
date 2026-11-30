import { MAX_CONTEXT_TOKENS } from "../config/constants";
import type { ChatFunctionTool, ChatMessage } from "../core/llm/llm.types";
import { logger } from "../utils/logger";
import { estimateTokens } from "./context-estimator";
import {
  archiveToolResult,
  isAlreadyArchived,
  isBashWriteCommand,
} from "./tool-output-archive";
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

function asRecord(value: unknown): Record<string, unknown> | undefined {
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

function messageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (content === undefined || content === null) return "";
  return JSON.stringify(content);
}

function findTask(messages: MutableMessage[], beforeIndex: number): string {
  for (let index = beforeIndex - 1; index >= 0; index--) {
    const message = messages[index];

    if (message?.role === "user" && !isSummaryMessage(message as ChatMessage)) {
      return messageText(message.content).slice(0, 4_000);
    }
  }

  return "Task context unavailable; inspect the surrounding conversation.";
}

async function archiveSuccessfulWriteCalls(
  messages: ChatMessage[],
  agentName: string,
): Promise<number> {
  const candidate = structuredClone(messages) as unknown as MutableMessage[];
  let archivedCount = 0;

  for (let index = 0; index < candidate.length; index++) {
    const assistantMessage = candidate[index];

    if (
      assistantMessage?.role !== "assistant" ||
      !assistantMessage.tool_calls
    ) {
      continue;
    }

    for (const toolCall of assistantMessage.tool_calls) {
      const toolName = toolCall.function.name;

      if (toolName !== "write_file" && toolName !== "bash") continue;
      if (isAlreadyArchived(toolCall.function.arguments)) continue;

      const args = asRecord(toolCall.function.arguments);
      if (!args) continue;

      const resultMessage = candidate
        .slice(index + 1)
        .find(
          (message) =>
            message.role === "tool" && message.tool_call_id === toolCall.id,
        );

      if (!resultMessage) continue;

      const result = asRecord(messageText(resultMessage.content));
      if (!result) continue;

      let archiveRecord:
        | {
            tool: "write_file";
            targetPath: string;
            content: string;
            exitCode: number;
            stdout: string;
          }
        | {
            tool: "bash";
            command: string;
            exitCode: number;
            stdout: string;
            stderr: string;
          }
        | undefined;

      if (toolName === "write_file" && result.success === true) {
        archiveRecord = {
          tool: "write_file",
          targetPath: String(args.path ?? "unknown path"),
          content: String(args.content ?? ""),
          exitCode: 0,
          stdout: messageText(result.message),
        };
      } else if (
        toolName === "bash" &&
        typeof args.command === "string" &&
        isBashWriteCommand(args.command) &&
        Number(result.exitCode) === 0
      ) {
        archiveRecord = {
          tool: "bash",
          command: args.command,
          exitCode: 0,
          stdout: String(result.stdout ?? ""),
          stderr: String(result.stderr ?? ""),
        };
      }

      if (!archiveRecord) continue;

      try {
        const archived = await archiveToolResult({
          ...archiveRecord,
          task: findTask(candidate, index),
          createdAt: new Date().toISOString(),
        });

        const archiveReference = `[Full write details archived at ${archived.archivePath}]`;

        toolCall.function.arguments =
          archiveRecord.tool === "write_file"
            ? JSON.stringify({
                path: archiveRecord.targetPath,
                content: archiveReference,
              })
            : JSON.stringify({ command: archiveReference });

        resultMessage.content = JSON.stringify({
          success: true,
          summary: archived.summary,
          archivePath: archived.archivePath,
        });

        archivedCount++;
      } catch (error) {
        logger.warning(
          `${agentName}: Could not archive a write result; its full history is being preserved.`,
        );
        logger.debug(`${agentName}: Write archive error`, error);
      }
    }
  }

  if (archivedCount > 0) {
    messages.splice(0, messages.length, ...(candidate as ChatMessage[]));

    logger.compaction(
      `${agentName}: Archived and compacted ${archivedCount} successful write result(s) without an LLM call.`,
    );
  }

  return archivedCount;
}

function getSystemMessage(messages: ChatMessage[]): ChatMessage | undefined {
  return messages[0]?.role === "system" ? messages[0] : undefined;
}

export async function compactMessages(
  messages: ChatMessage[],
  tools: ChatFunctionTool[],
  agentName: string,
): Promise<void> {
  const archivedCount = await archiveSuccessfulWriteCalls(messages, agentName);
  const tokenCount = estimateTokens(messages, tools);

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
  logger.tokens(
    `${agentName}: Estimated tokens before summarization: ${tokenCount}`,
  );

  const systemMessage = getSystemMessage(messages);
  const previousSummary = getExistingSummary(messages);

  // Summarize every conversation message except the system instructions and
  // the existing summary, which is passed separately to the summarizer.
  const conversationMessages = messages
    .slice(systemMessage ? 1 : 0)
    .filter((message) => !isSummaryMessage(message));

  try {
    const updatedSummary = await summarizeMessages(
      previousSummary,
      conversationMessages,
    );

    // Replace the active conversation history with the system instructions
    // and the updated summary.
    const rebuiltMessages: ChatMessage[] = [
      ...(systemMessage ? [systemMessage] : []),
      createSummaryMessage(updatedSummary),
    ];

    messages.splice(0, messages.length, ...rebuiltMessages);

    const finalTokenCount = estimateTokens(messages, tools);

    logger.success(
      `${agentName}: Conversation history summarized and compacted.`,
    );
    logger.info(agentName, `Before: ${tokenCount} estimated tokens`);
    logger.info(agentName, `After: ${finalTokenCount} estimated tokens`);
  } catch (error) {
    logger.error(
      `${agentName}: Summarization failed. The existing conversation history is preserved.`,
      error,
    );
  }
}
