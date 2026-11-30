// ======================================================================================================================================================================
// 3. MAIN AGENT MESSAGES
// ======================================================================================================================================================================

import { main_agent_system_prompt } from "../../prompts/system.prompt";
import { prompt2 } from "../../prompts/task.prompt";
import type { ChatMessage } from "../llm/llm.types";

export function createAgentMessages(
  history: ChatMessage[],
  systemPrompt = main_agent_system_prompt,
): ChatMessage[] {
  return [
  {
    role: "system",
    content: systemPrompt,
  },
  ...history,
  ];
}
