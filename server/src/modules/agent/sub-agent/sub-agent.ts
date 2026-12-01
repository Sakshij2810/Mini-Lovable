// ======================================================================================================================================================================
// 7. SUB-AGENT CREATION
// ======================================================================================================================================================================

import { MAX_AGENT_TURNS } from "../config/constants";
import { runAgent } from "../core/main-agent-loop/agent";
import type { ChatMessage } from "../core/llm/llm.types";
import { logger } from "../utils/logger";
import { subAgentTools } from "./sub-agent.registry";
import { sub_agent_system_prompt } from "../prompts/system.prompt";
import type { EmitAgentProgress } from "../run/agent-run.types";
import type { AgentWorkspace } from "../sandbox/agent-workspace";

export async function runSubAgent(
  task: string,
  currentDepth: number,
  workspaceRoot = process.cwd(),
  onProgress?: EmitAgentProgress,
  workspace?: AgentWorkspace,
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
      content: `${sub_agent_system_prompt}\n\nThe current project workspace is ${workspaceRoot}. Keep all file paths and shell commands inside this workspace.`,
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
    workspaceRoot,
    workspace,
    onProgress,
  });

  // ----------------------------------------------------------
  // STEP 3: RETURN RESULT TO PARENT
  // ----------------------------------------------------------

  logger.success(
    `Sub-Agent Level ${currentDepth} returned its result to parent.`,
  );

  return result;
}
