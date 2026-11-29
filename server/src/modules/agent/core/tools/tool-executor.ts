// ======================================================================================================================================================================
// 6. EXECUTE TOOL CALLS
// ======================================================================================================================================================================

import { MAX_AGENT_DEPTH } from "../../config/constants";
import { logger } from "../../utils/logger";
import type { ToolCall, ToolMessage } from "../llm/llm.types";
import { toolImplementors } from "./implementations/toolImplementation";
import type { SubAgentRunner } from "./tool.types";

export async function executeToolCalls(
  toolCalls: ToolCall[],
  currentDepth: number,
  runSubAgent: SubAgentRunner,
): Promise<ToolMessage[]> {
  const results: ToolMessage[] = [];

  // Execute each requested tool.
  for (const toolCall of toolCalls) {
    const functionName = toolCall.function.name;
    const functionArgs = JSON.parse(toolCall.function.arguments); // Convert JSON arguments into a JavaScript object.

    logger.tool(functionName, functionArgs);

    let functionResponse: unknown;

    // --------------------------------------------------------
    // STEP 1: ROUTE TOOL CALL
    // --------------------------------------------------------

    switch (functionName) {
      // ------------------------------------------------------
      // Tool 1: Get Weather
      // ------------------------------------------------------

      case "get_weather": {
        functionResponse = await toolImplementors.get_weather(
          functionArgs.city,
        );
        break;
      }

      // ------------------------------------------------------
      // Tool 2: Bash
      // ------------------------------------------------------

      case "bash": {
        functionResponse = await toolImplementors.bash(functionArgs.command);
        break;
      }

      // ------------------------------------------------------
      // Tool 3: write file
      // ------------------------------------------------------
      case "write_file": {
        functionResponse = await toolImplementors.write_file(
          functionArgs.path,
          functionArgs.content,
        );
        break;
      }

      // ------------------------------------------------------
      // Tool 4: Delegate to Sub-Agent
      // ------------------------------------------------------

      case "delegate_to_sub_agent": {
        // Prevent delegation beyond Level 4.
        if (currentDepth >= MAX_AGENT_DEPTH) {
          functionResponse =
            "Maximum agent depth reached. Cannot delegate further.";

          break;
        }

        // Create and execute the child agent.
        functionResponse = await runSubAgent(
          functionArgs.task,
          currentDepth + 1,
        );

        break;
      }

      // ------------------------------------------------------
      // Unknown Tool
      // ------------------------------------------------------

      default: {
        throw new Error(`Unknown tool call: ${functionName}`);
      }
    }

    // --------------------------------------------------------
    // STEP 2: FORMAT TOOL RESPONSE
    // --------------------------------------------------------

    // Every tool result must reference its original tool call ID.
    results.push({
      role: "tool",
      content: JSON.stringify(functionResponse),
      tool_call_id: toolCall.id,
    });
  }

  return results;
}
