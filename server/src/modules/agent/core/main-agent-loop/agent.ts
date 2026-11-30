// ======================================================================================================================================================================
// 5. REUSABLE RUN AGENT FUNCTION
// ======================================================================================================================================================================

import { MODEL } from "../../config/models";
import { estimateTokens } from "../../context/context-estimator";
import { compactMessages } from "../../context/context-manager";
import { runSubAgent } from "../../sub-agent/sub-agent";
import { logger } from "../../utils/logger";
import { client } from "../llm/groq.client";
import type { ToolCall } from "../llm/llm.types";
import { executeToolCalls } from "../tools/tool-executor";
import type { RunAgentOptions } from "./agent.types";

export async function runAgent({
  messages,
  agentTools,
  currentDepth,
  agentName,
  maxTurns,
}: RunAgentOptions): Promise<string> {
  logger.agent(`${agentName} started at Level ${currentDepth}`);

  let turnCounter = 0;

  // ----------------------------------------------------------
  // STEP 1: AGENT LOOP
  // ----------------------------------------------------------

  while (turnCounter < maxTurns) {
    logger.turn(agentName, turnCounter + 1, maxTurns);

    // --------------------------------------------------------
    // CONTEXT MANAGEMENT: CHECK AND COMPACT HISTORY
    // --------------------------------------------------------

    await compactMessages(messages, agentTools, agentName); // This is necessary because summarization is asynchronous: the agent must wait for the summary before sending its next request to Groq.

    const estimatedPromptTokens = estimateTokens(messages, agentTools);

    logger.tokens(
      `${agentName}: Estimated prompt tokens: ${estimatedPromptTokens}`,
    );
    // --------------------------------------------------------
    // STEP 2: CALL LLM WITH STREAMING AND TOOLS
    // --------------------------------------------------------

    const request = {
      model: MODEL,
      messages,
      tools: agentTools,
      tool_choice: "auto" as const,
      max_completion_tokens: 2048,
      reasoning_effort: "low" as const,
      stream: true as const,
      stream_options: {
        include_usage: true,
      },
    };
    const stream = await client.chat.completions.create(request);

    let collectedContent = ""; // Accumulate streamed text.
    let finishReason = ""; // Store the final finish reason.

    // --------------------------------------------------------
    // STEP 3: RECONSTRUCT STREAMED TOOL CALLS
    // --------------------------------------------------------

    // A tool call may arrive in multiple chunks. -> Use its index to reconstruct the complete tool call.
    const toolCallsByIndex = new Map<
      number,
      {
        id: string;
        type: "function";
        function: {
          name: string;
          arguments: string;
        };
      }
    >();

    // --------------------------------------------------------
    // STEP 4: PROCESS STREAM CHUNKS
    // --------------------------------------------------------

    let actualUsage: {
      prompt_tokens: number;
      completion_tokens: number;
      total_tokens: number;
    } | null = null;

    for await (const chunk of stream) {
      const usage = (
        chunk as typeof chunk & {
          usage?: {
            prompt_tokens: number;
            completion_tokens: number;
            total_tokens: number;
          } | null;
        }
      ).usage;

      if (usage) {
        actualUsage = usage;
      }

      const choice = chunk.choices[0];

      // 4.1 Accumulate assistant text.
      if (choice?.delta.content) {
        collectedContent += choice.delta.content;
      }

      // 4.2 Accumulate tool call fragments.
      if (choice?.delta.tool_calls) {
        for (const delta of choice.delta.tool_calls) {
          const existing = toolCallsByIndex.get(delta.index) ?? {
            id: "",
            type: "function" as const,
            function: {
              name: "",
              arguments: "",
            },
          };

          // Tool call ID.
          if (delta.id) {
            existing.id = delta.id;
          }

          // Function name fragments.
          if (delta.function?.name) {
            existing.function.name += delta.function.name;
          }

          // Function argument fragments.
          if (delta.function?.arguments) {
            existing.function.arguments += delta.function.arguments;
          }

          toolCallsByIndex.set(delta.index, existing);
        }
      }

      // 4.3 Capture finish reason.
      if (choice?.finish_reason) {
        finishReason = choice.finish_reason;
      }
    }

    if (actualUsage) {
      const difference = estimatedPromptTokens - actualUsage.prompt_tokens;

      const errorPercentage =
        actualUsage.prompt_tokens > 0
          ? (Math.abs(difference) / actualUsage.prompt_tokens) * 100
          : 0;

      logger.tokens(`${agentName}: Token calibration`, {
        estimated: estimatedPromptTokens,
        actual: actualUsage.prompt_tokens,
        difference,
        errorPercentage: `${errorPercentage.toFixed(2)}%`,
      });
    } else {
      logger.warning(`${agentName}: Groq did not return usage metadata.`);
    }

    logger.info(agentName, `Finish reason: ${finishReason}`);

    logger.debug(
      `${agentName}: Collected tool calls`,
      Array.from(toolCallsByIndex.values()).map((toolCall) => ({
        name: toolCall.function.name,
        argumentLength: toolCall.function.arguments.length,
        argumentsPreview: toolCall.function.arguments.slice(0, 200),
      })),
    );

    // --------------------------------------------------------
    // STEP 5: CONVERT STREAMED TOOL CALLS
    // --------------------------------------------------------

    const collectedToolCalls: ToolCall[] = Array.from(
      toolCallsByIndex.values(),
    ).map((toolCall) => {
      if (!toolCall.id || !toolCall.function.name) {
        throw new Error("Incomplete streamed tool call");
      }

      const toolName = toolCall.function.name.trim();

      // Validate against registered tools.
      const isValidTool = agentTools.some(
        (tool) =>
          tool.type === "function" && toolCall.function.name === toolName,
      );

      if (!isValidTool) {
        throw new Error(
          `Invalid tool name generated by model: ${JSON.stringify(toolName)}`,
        );
      }

      return {
        ...toolCall,
        function: {
          ...toolCall.function,
          name: toolName,
        },
      };
    });

    // --------------------------------------------------------
    // STEP 6: SAVE ASSISTANT RESPONSE TO HISTORY
    // --------------------------------------------------------

    // Save the assistant's response before executing tools. -> This preserves the tool-call/result message relationship.

    messages.push({
      role: "assistant",
      content: collectedContent,
      ...(collectedToolCalls.length > 0
        ? { tool_calls: collectedToolCalls }
        : {}),
    });

    // --------------------------------------------------------
    // STEP 7: DECIDE WHAT TO DO NEXT
    // --------------------------------------------------------

    // CASE 1: LLM requested tool execution.
    if (collectedToolCalls.length > 0 && finishReason === "tool_calls") {
      logger.info(
        agentName,
        `Executing ${collectedToolCalls.length} tool call(s)`,
      );

      // Execute tools and collect their responses.
      const toolResults = await executeToolCalls(
        collectedToolCalls,
        currentDepth,
        runSubAgent,
      );

      messages.push(...toolResults); // Append tool results to this agent's own history.
      // Archive successful file writes before the next model request can add more history.
      await compactMessages(messages, agentTools, agentName);
      turnCounter++; // Move to the next LLM iteration.
      continue;
    }

    // CASE 2: LLM completed its response.
    if (collectedToolCalls.length === 0 && finishReason === "stop") {
      logger.success(`${agentName} finished:`);
      logger.output(collectedContent);

      return collectedContent;
    }

    // CASE 3: Unexpected finish reason.
    logger.warning(
      `${agentName} stopped unexpectedly. Finish reason: ${finishReason}`,
    );

    return `Agent stopped unexpectedly: ${finishReason}`;
  }

  // ----------------------------------------------------------
  // STEP 8: MAXIMUM TURNS EXHAUSTED
  // ----------------------------------------------------------

  logger.warning(`${agentName} exhausted its maximum turns.`);

  return `${agentName} exhausted its maximum turns.`;
}
