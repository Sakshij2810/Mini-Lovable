// ======================================================================================================================================================================
// 3. MAIN AGENT MESSAGES
// ======================================================================================================================================================================

import { main_agent_system_prompt } from "../../prompts/system.prompt";
import { prompt2 } from "../../prompts/task.prompt";
import type { ChatMessage } from "../llm/llm.types";

export const messages: ChatMessage[] = [
  {
    role: "system",
    content: main_agent_system_prompt,
  },
  {
    role: "user",
    content: prompt2.trim(),
  },
];
