// ======================================================================================================================================================================
// 4. STAGE 10: ENTRY POINT
// ======================================================================================================================================================================

import { MAX_AGENT_TURNS } from "./config/constants";
import { runAgent } from "./core/main-agent-loop/agent";
import { messages } from "./core/main-agent-loop/agent.factory";
import { tools } from "./core/tools/tool-registry";
import { beginTaskUsage, finishTaskUsage } from "./context/usage-tracker";
import { logger } from "./utils/logger";

export async function main() {
  logger.startup("\n🚀 Starting Stage 10");
  const startTime = Date.now();
  beginTaskUsage();

  try {
    // Start the root agent. Root agent is Level 1.
    const result = await runAgent({
      messages,
      agentTools: tools,
      currentDepth: 1,
      agentName: "Main Agent",
      maxTurns: MAX_AGENT_TURNS,
    });

    logger.result("Main Agent Final Result:");
    logger.output(result);
  } finally {
    const usage = await finishTaskUsage();
    logger.duration((Date.now() - startTime) / 1000);
    logger.tokens("Groq usage for this task and this server today", usage);
    logger.warning(
      "Daily usage is tracked only for this server. Other apps using the same Groq organization are not included; the 200K figure is the Free Plan reference unless GROQ_DAILY_TOKEN_LIMIT is configured.",
    );
  }
}
