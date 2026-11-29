// ======================================================================================================================================================================
// 7. SUB-AGENT CREATION
// ======================================================================================================================================================================

import { MAX_AGENT_TURNS } from "../config/constants";
import { runAgent } from "../core/main-agent-loop/agent";
import type { ChatMessage } from "../core/llm/llm.types";
import { logger } from "../utils/logger";
import { subAgentTools } from "./sub-agent.registry";

export async function runSubAgent(
  task: string,
  currentDepth: number,
): Promise<string> {
  logger.agent(`Creating Sub-Agent at Level ${currentDepth}`);
  logger.info("Sub-Agent", `Assigned task: ${task}`);

  // ----------------------------------------------------------
  // STEP 1: CREATE INDEPENDENT CONVERSATION HISTORY
  // ----------------------------------------------------------

  // Every sub-agent gets its own messages. -> It does not share the parent's conversation history.

  const subAgentMessages: ChatMessage[] = [
    {
      role: "system",
      content: `
You are an autonomous sub-agent operating at Level ${currentDepth}.

Your responsibilities:
1. Understand the task assigned by your parent.
2. Use available tools to complete your task.
3. If the task can be broken into independent subtasks, delegate them using delegate_to_sub_agent.
4. If delegation is unnecessary, execute the task yourself using available tools.
5. Never delegate beyond Level 4.
6. Return your findings to your parent.
7. Do not invent results.
      `.trim(),
    },
    {
      role: "user",
      content: task,
    },
  ];

  // ----------------------------------------------------------
  // STEP 2: REUSE runAgent()
  // ----------------------------------------------------------

  const result = await runAgent({
    messages: subAgentMessages,
    agentTools: subAgentTools,
    currentDepth,
    agentName: `Sub-Agent Level ${currentDepth}`,
    maxTurns: MAX_AGENT_TURNS,
  });

  // ----------------------------------------------------------
  // STEP 3: RETURN RESULT TO PARENT
  // ----------------------------------------------------------

  logger.success(
    `Sub-Agent Level ${currentDepth} returned its result to parent.`,
  );

  return result;
}
