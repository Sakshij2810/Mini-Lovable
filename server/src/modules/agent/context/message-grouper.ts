// ============================================================
// CONTEXT MANAGEMENT: BUILD MESSAGE GROUPS
// ============================================================

import type { ChatMessage } from "../core/llm/llm.types";
import type { MessageGroup } from "./context.types";

export function buildMessageGroups(messages: ChatMessage[]): MessageGroup[] {
  const groups: MessageGroup[] = [];

  let index = 0;

  while (index < messages.length) {
    const currentMessage = messages[index];

    if (!currentMessage) {
      index++;
      continue;
    }

    // Assistant message containing tool calls
    if (
      currentMessage.role === "assistant" &&
      "tool_calls" in currentMessage &&
      currentMessage.tool_calls?.length
    ) {
      const groupMessages: ChatMessage[] = [currentMessage];

      const pendingToolCallIds = new Set(
        currentMessage.tool_calls.map((toolCall) => toolCall.id),
      );

      index++;

      // Collect only matching tool results.
      while (index < messages.length && pendingToolCallIds.size > 0) {
        const toolMessage = messages[index];

        if (
          !toolMessage ||
          toolMessage.role !== "tool" ||
          !("tool_call_id" in toolMessage)
        ) {
          break;
        }

        // Never absorb an unrelated or duplicate tool result.
        if (!pendingToolCallIds.has(toolMessage.tool_call_id)) {
          break;
        }

        groupMessages.push(toolMessage);
        pendingToolCallIds.delete(toolMessage.tool_call_id);

        index++;
      }

      groups.push({
        messages: groupMessages,
        complete: pendingToolCallIds.size === 0,
      });

      continue;
    }

    // Standalone tool results are unsafe to remove.
    if (currentMessage.role === "tool") {
      groups.push({
        messages: [currentMessage],
        complete: false,
      });

      index++;
      continue;
    }

    // Normal standalone message.
    groups.push({
      messages: [currentMessage],
      complete: true,
    });

    index++;
  }

  return groups;
}
