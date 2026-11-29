// ========================================================================================================================================================================================================================
// 9. CONTEXT MANAGEMENT: TOKEN ESTIMATION
// ========================================================================================================================================================================================================================

// ============================================================
// CONTEXT MANAGEMENT: BASIC COMPACTION
// ============================================================

import {
  MAX_CONTEXT_TOKENS,
  MIN_RECENT_GROUPS,
  TARGET_CONTEXT_TOKENS,
} from "../config/constants";
import type { ChatFunctionTool, ChatMessage } from "../core/llm/llm.types";
import { logger } from "../utils/logger";
import { estimateTokens } from "./context-estimator";
import { buildMessageGroups } from "./message-grouper";
import {
  getExistingSummary,
  summarizeMessages,
  updateSystemSummary,
} from "./summarizer";

/*
Replace your entire existing compactMessages() function with this version. It retains your Stage 9 grouping, protection, pruning, and logging logic, but now summarizes the groups selected for removal before deleting them.
*/
export async function compactMessages(
  messages: ChatMessage[],
  tools: ChatFunctionTool[],
  agentName: string,
): Promise<void> {
  const initialTokenCount = estimateTokens(messages, tools);

  // No compaction needed.
  if (initialTokenCount <= MAX_CONTEXT_TOKENS) {
    return;
  }

  logger.compaction(`${agentName}: Context threshold exceeded.`);
  logger.tokens(`${agentName}: Estimated tokens: ${initialTokenCount}`);

  // ----------------------------------------------------------
  // STEP 1: PROTECT IMPORTANT MESSAGES
  // ----------------------------------------------------------

  const protectedMessages = messages.slice(0, 2);
  const conversationMessages = messages.slice(2);

  // ----------------------------------------------------------
  // STEP 2: BUILD COMPLETE MESSAGE GROUPS
  // ----------------------------------------------------------

  const groups = buildMessageGroups(conversationMessages);

  groups.forEach((group, index) => {
    logger.debug(`${agentName}: Group ${index + 1}`, {
      complete: group.complete,
      messageCount: group.messages.length,
      roles: group.messages.map((message) => message.role),
      toolCallIds: group.messages.flatMap((message) =>
        message.role === "assistant" && "tool_calls" in message
          ? (message.tool_calls?.map((toolCall) => toolCall.id) ?? [])
          : [],
      ),
      toolResultIds: group.messages.flatMap((message) =>
        message.role === "tool" && "tool_call_id" in message
          ? [message.tool_call_id]
          : [],
      ),
    });
  });

  logger.info(agentName, `Found ${groups.length} message groups.`);

  // ----------------------------------------------------------
  // STEP 3: IDENTIFY RECENT GROUPS TO PRESERVE
  // ----------------------------------------------------------

  const removableGroupCount = Math.max(0, groups.length - MIN_RECENT_GROUPS);

  const removedGroups = new Set<number>();

  // ----------------------------------------------------------
  // STEP 4: PREPARE CURRENT HISTORY
  // ----------------------------------------------------------

  const getCurrentMessages = (): ChatMessage[] => {
    return [
      ...protectedMessages,
      ...groups
        .filter((_, index) => !removedGroups.has(index))
        .flatMap((group) => group.messages),
    ];
  };

  let currentMessages = getCurrentMessages();

  // ----------------------------------------------------------
  // STEP 5: PRUNE OLDEST COMPLETE GROUPS
  // ----------------------------------------------------------

  for (let index = 0; index < removableGroupCount; index++) {
    const group = groups[index];

    if (!group) {
      continue;
    }

    // Never remove incomplete tool-call groups.
    if (!group.complete) {
      logger.warning(
        `${agentName}: No eligible message groups for summarization. History preserved.`,
      );

      continue;
    }

    // Stop when the target size is reached.
    if (estimateTokens(currentMessages, tools) <= TARGET_CONTEXT_TOKENS) {
      break;
    }

    removedGroups.add(index);
    currentMessages = getCurrentMessages();

    logger.info(agentName, `Selected group ${index + 1} for removal.`);
  }

  if (removedGroups.size === 0) {
    logger.warning(
      `${agentName}: No eligible message groups for summarization. History preserved.`,
    );

    return;
  }

  // ----------------------------------------------------------
  // STEP 6: SUMMARIZE SELECTED GROUPS
  // ----------------------------------------------------------

  if (removedGroups.size > 0) {
    const oldMessages = groups
      .filter((_, index) => removedGroups.has(index))
      .flatMap((group) => group.messages);

    // Retrieve the summary from previous compaction, if available.
    const previousSummary = getExistingSummary(messages);

    try {
      const updatedSummary = await summarizeMessages(
        previousSummary,
        oldMessages,
      );

      // Update only the candidate history.
      // Original history remains untouched until compaction commits.
      updateSystemSummary(currentMessages, updatedSummary);

      logger.tokens(
        `${agentName}: Context after adding summary: ${estimateTokens(currentMessages, tools)} tokens`,
      );
      logger.success(
        `${agentName}: ${removedGroups.size} old group(s) summarized.`,
      );
    } catch (error) {
      // If summarization fails, do not delete the original history.
      logger.error(
        `${agentName}: Summarization failed. Original conversation history preserved.`,
        error,
      );

      return;
    }
  }

  // ----------------------------------------------------------
  // STEP 7: REPLACE ORIGINAL HISTORY
  // ----------------------------------------------------------

  messages.splice(0, messages.length, ...currentMessages);

  // ----------------------------------------------------------
  // STEP 8: REPORT RESULTS
  // ----------------------------------------------------------

  const finalTokenCount = estimateTokens(messages, tools);

  logger.result(`${agentName}: Compaction completed.`);

  logger.info(agentName, `Before: ${initialTokenCount} estimated tokens`);
  logger.info(agentName, `After: ${finalTokenCount} estimated tokens`);

  logger.info(
    agentName,
    `Removed: ${initialTokenCount - finalTokenCount} estimated tokens`,
  );

  logger.info(agentName, `Summarized groups: ${removedGroups.size}`);
  logger.info(
    agentName,
    `Preserved groups: ${groups.length - removedGroups.size}`,
  );

  if (finalTokenCount > TARGET_CONTEXT_TOKENS) {
    logger.warning(
      `${agentName}: Could not reach target context size without removing protected history.`,
    );
  }
}
