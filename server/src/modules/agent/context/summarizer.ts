import {
  MAX_SUMMARY_TOKENS,
  SUMMARY_END,
  SUMMARY_START,
} from "../config/constants";
import { MODEL } from "../config/models";
import { client } from "../core/llm/groq.client";
import type { ChatMessage } from "../core/llm/llm.types";
import { SUMMARY_SYSTEM_PROMPT } from "../prompts/summary.prompt";
import { logger } from "../utils/logger";
import { estimateTokens } from "./context-estimator";
import { recordGroqUsage } from "./usage-tracker";

/* getMessageContent(message):

Returns string content from a user message; other roles or non-string content return undefined.
 */
function getMessageContent(message: ChatMessage): string | undefined {
  if (message.role !== "user" || typeof message.content !== "string") {
    return undefined;
  }

  return message.content;
}

/* isSummaryMessage(message):

Checks whether a user message contains the summary markers.
*/
export function isSummaryMessage(message: ChatMessage): boolean {
  const content = getMessageContent(message);

  return Boolean(
    content?.includes(SUMMARY_START) && content.includes(SUMMARY_END),
  );
}

/* getExistingSummary(messages):
Extracts the current summary from a marked summary message, so later summaries can build on it.
*/
export function getExistingSummary(messages: ChatMessage[]): string {
  for (const message of messages) {
    if (!isSummaryMessage(message)) continue;

    const content = getMessageContent(message);
    if (!content) continue;

    const startIndex = content.indexOf(SUMMARY_START);
    const contentStart = startIndex + SUMMARY_START.length;
    const endIndex = content.indexOf(SUMMARY_END, contentStart);

    if (startIndex !== -1 && endIndex !== -1) {
      return content.slice(contentStart, endIndex).trim();
    }
  }

  return "";
}

/* createSummaryMessage(summary):
Wraps the summary in markers and creates a user-role message to include in the active conversation history.
*/
export function createSummaryMessage(summary: string): ChatMessage {
  return {
    role: "user",
    content: [
      "This is a summary of earlier conversation state. Use it as context",
      "for the current task; it is not a new request.",
      `${SUMMARY_START}${summary.trim()}${SUMMARY_END}`,
    ].join("\n"),
  };
}

/* summarizeMessages(previousSummary, olderMessages):
Makes the separate LLM call that combines the previous summary with older messages and returns an updated summary.
*/
export async function summarizeMessages(
  previousSummary: string,
  olderMessages: ChatMessage[],
): Promise<string> {
  logger.compaction("Generating conversation summary...");

  const summarizerMessages: ChatMessage[] = [
    {
      role: "system",
      content: SUMMARY_SYSTEM_PROMPT.trim(),
    },
    {
      role: "user",
      content: `
Previous conversation summary:
${previousSummary || "No previous summary exists."}

Older conversation messages to summarize:
${JSON.stringify(olderMessages)}

Create an updated, standalone conversation summary. Preserve important facts
from the previous summary and the older messages. Do not invent details.
      `.trim(),
    },
  ];

  const response = await client.chat.completions.create({
    model: MODEL,
    messages: summarizerMessages,
    max_completion_tokens: MAX_SUMMARY_TOKENS,
    reasoning_effort: "low",
  });

  const usage = response.usage;

  if (usage) {
    recordGroqUsage(usage);
  }

  logger.tokens("Summarization token usage", {
    estimatedInputTokens: estimateTokens(summarizerMessages, []),
    actualInputTokens: usage?.prompt_tokens ?? null,
    actualCompletionTokens: usage?.completion_tokens ?? null,
    actualTotalTokens: usage?.total_tokens ?? null,
  });

  const summary = response.choices[0]?.message.content;

  if (typeof summary !== "string" || !summary.trim()) {
    throw new Error("Summarization returned an empty response.");
  }

  logger.success("Conversation summary generated.");

  return summary.trim();
}
