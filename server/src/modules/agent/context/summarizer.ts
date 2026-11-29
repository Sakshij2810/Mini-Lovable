// ============================================================
// STAGE 10 - summarization
// ============================================================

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

/* getExistingSummary: 
Why do we need this? Imagine compaction happens three times. We don't want the third summary to forget what the first two summaries contained.
*/
export function getExistingSummary(messages: ChatMessage[]): string {
  const systemMessage = messages[0];

  if (
    !systemMessage ||
    systemMessage.role !== "system" ||
    typeof systemMessage.content !== "string"
  ) {
    return "";
  }

  const startIndex = systemMessage.content.indexOf(SUMMARY_START);

  if (startIndex === -1) {
    return "";
  }

  const contentStart = startIndex + SUMMARY_START.length;

  const endIndex = systemMessage.content.indexOf(SUMMARY_END, contentStart);

  if (endIndex === -1) {
    return "";
  }

  return systemMessage.content.slice(contentStart, endIndex).trim();
}

/* updateSystemSummary:
Important design decision: We store the summary inside the original system prompt rather than adding another conversation message. 
This keeps your original system and user messages at indexes 0 and 1, so your Stage 9 protection logic continues working.
*/

export function updateSystemSummary(
  messages: ChatMessage[],
  summary: string,
): void {
  const systemMessage = messages[0];

  if (
    !systemMessage ||
    systemMessage.role !== "system" ||
    typeof systemMessage.content !== "string"
  ) {
    throw new Error("Unable to update conversation summary.");
  }

  const existingStart = systemMessage.content.indexOf(SUMMARY_START);

  let baseSystemPrompt = systemMessage.content;

  if (existingStart !== -1) {
    const contentStart = existingStart + SUMMARY_START.length;
    const existingEnd = systemMessage.content.indexOf(
      SUMMARY_END,
      contentStart,
    );

    if (existingEnd === -1) {
      throw new Error("Existing conversation summary is malformed.");
    }

    baseSystemPrompt =
      systemMessage.content.slice(0, existingStart) +
      systemMessage.content.slice(existingEnd + SUMMARY_END.length);
  }

  messages[0] = {
    ...systemMessage,
    content: `${baseSystemPrompt}${SUMMARY_START}${summary}${SUMMARY_END}`,
  };
}

/* summarizeMessages: 
this function makes a separate LLM request. It does not use runAgent() and does not execute tools. That keeps summarization independent from the agent loop.

*/
export async function summarizeMessages(
  previousSummary: string,
  oldMessages: ChatMessage[],
): Promise<string> {
  logger.compaction("Generating conversation summary...");

  const response = await client.chat.completions.create({
    model: MODEL,

    messages: [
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
${JSON.stringify(oldMessages)}

Create the updated conversation summary.
        `.trim(),
      },
    ],

    max_completion_tokens: MAX_SUMMARY_TOKENS,
    reasoning_effort: "low",
  });

  const usage = response.usage;

  logger.tokens("Summarization token usage", {
    estimatedInputTokens: estimateTokens(
      [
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
${JSON.stringify(oldMessages)}

Create the updated conversation summary.
        `.trim(),
        },
      ],
      [],
    ),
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
