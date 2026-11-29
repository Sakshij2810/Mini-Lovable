// ======================================================================================================================================================================
// 4. STAGE 10: ENTRY POINT
// ======================================================================================================================================================================

import { MAX_AGENT_TURNS } from "./config/constants";
import { runAgent } from "./core/main-agent-loop/agent";
import { messages } from "./core/main-agent-loop/agent.factory";
import { tools } from "./core/tools/tool-registry";
import { logger } from "./utils/logger";

export async function main() {
  logger.startup("\n🚀 Starting Stage 10");
  const startTime = Date.now();

  // Start the root agent.
  // Root agent is Level 1.
  const result = await runAgent({
    messages,
    agentTools: tools,
    currentDepth: 1,
    agentName: "Main Agent",
    maxTurns: MAX_AGENT_TURNS,
  });

  logger.result("Main Agent Final Result:");
  logger.output(result);
  logger.duration((Date.now() - startTime) / 1000);
}
