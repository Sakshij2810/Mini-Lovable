// ======================================================================================================================================================================
// 5. REUSABLE RUN AGENT FUNCTION
// ======================================================================================================================================================================

import { APIError } from "groq-sdk";
import { MODEL } from "../../config/models";
import { estimateTokens } from "../../context/context-estimator";
import { compactMessages } from "../../context/context-manager";
import { recordGroqUsage } from "../../context/usage-tracker";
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
  workspaceRoot = process.cwd(),
  workspace,
  onProgress,
}: RunAgentOptions): Promise<string> {
  logger.agent(`${agentName} started at Level ${currentDepth}`);

  let turnCounter = 0;
  const completedWriteSignatures = new Set<string>();
  const writeCounts = new Map<string, number>();
  const writeGuardAttempts = new Map<string, number>();

  // ----------------------------------------------------------
  // STEP 1: AGENT LOOP
  // ----------------------------------------------------------

  while (turnCounter < maxTurns) {
    logger.turn(agentName, turnCounter + 1, maxTurns);
    await onProgress?.({
      type: "phase.updated",
      data: { phase: "implementation", agent: agentName, turn: turnCounter + 1 },
    });

    // --------------------------------------------------------
    // CONTEXT MANAGEMENT: CHECK AND COMPACT HISTORY
    // --------------------------------------------------------

    await compactMessages(messages, agentTools, agentName, onProgress, workspace); // Wait for the summary before sending the next request.

    const estimatedPromptTokens = estimateTokens(messages, agentTools);

    logger.tokens(
      `${agentName}: Estimated prompt tokens: ${estimatedPromptTokens}`,
    );

    // --------------------------------------------------------
    // STEP 2: PREPARE LLM REQUEST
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
    let requestMessages = messages;

    // --------------------------------------------------------
    // STEP 3: COLLECT STREAM, RETRYING A FAILED TOOL CALL ONCE
    // --------------------------------------------------------

    let collectedContent = "";
    let finishReason = "";
    let pendingTextDelta = "";
    let lastTextEventAt = Date.now();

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

    let actualUsage: {
      prompt_tokens: number;
      completion_tokens: number;
      total_tokens: number;
    } | null = null;

    for (let attempt = 1; attempt <= 2; attempt++) {
      // Clear partial stream data before a retry.
      collectedContent = "";
      finishReason = "";
      pendingTextDelta = "";
      lastTextEventAt = Date.now();
      toolCallsByIndex.clear();
      actualUsage = null;

      try {
        // console.log(
        //   `\n--- ${agentName} | turn ${turnCounter + 1} | attempt ${attempt} ---\n` +
        //     JSON.stringify(requestMessages, null, 2),
        // );

        const stream = await client.chat.completions.create({
          ...request,
          messages: requestMessages,
          temperature: attempt === 1 ? 0.2 : 0,
        });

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

          //  4.1 Accumulate streamed assistant text.
          if (choice?.delta.content) {
            collectedContent += choice.delta.content;
            pendingTextDelta += choice.delta.content;
            if (pendingTextDelta.length >= 80 || Date.now() - lastTextEventAt >= 120) {
              await onProgress?.({
                type: "assistant.delta",
                data: { text: pendingTextDelta },
              });
              pendingTextDelta = "";
              lastTextEventAt = Date.now();
            }
          }

          // 4.2  Accumulate streamed tool-call fragments.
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

        if (pendingTextDelta) {
          await onProgress?.({
            type: "assistant.delta",
            data: { text: pendingTextDelta },
          });
          pendingTextDelta = "";
        }

        // The stream completed successfully. Continue with this response.
        break;
      } catch (error) {
        if (!(error instanceof APIError)) {
          throw error;
        }

        const errorBody = error.error as
          | {
              code?: string;
              message?: string;
              failed_generation?: string | null;
            }
          | undefined;

        const requestId = error.headers?.get("x-request-id") ?? "unavailable";

        logger.error(`${agentName}: Groq request failed`, {
          status: error.status,
          code: errorBody?.code,
          message: errorBody?.message ?? error.message,
          requestId,
          failedGeneration: errorBody?.failed_generation,
        });

        // Retry Groq's malformed tool-call error once with an explicit
        // reminder to use only the declared function names.
        if (errorBody?.code === "tool_use_failed" && attempt === 1) {
          await onProgress?.({ type: "assistant.reset", data: {} });
          const toolNames = agentTools
            .flatMap((tool) =>
              tool.type === "function" && tool.function
                ? [tool.function.name]
                : [],
            )
            .join(", ");

          requestMessages = [
            ...messages,
            {
              role: "user",
              content: `The previous response was rejected because its tool call was malformed. Retry the task using only these exact tool names: ${toolNames}. Do not add channel text or metadata to a tool name. If no tool call is needed, answer normally.`,
            },
          ];
          logger.warning(
            `${agentName}: Retrying one rejected malformed tool call with exact tool-name guidance.`,
          );
          continue;
        }

        if (errorBody?.code === "tool_use_failed") {
          return `INCOMPLETE: Groq rejected a generated tool call. Request ID: ${requestId}`;
        }

        throw error;
      }
    }

    // --------------------------------------------------------
    // STEP 4: LOG TOKEN USAGE AND STREAM RESULT
    // --------------------------------------------------------

    if (actualUsage) {
      recordGroqUsage(actualUsage);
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
    // STEP 5: CONVERT AND VALIDATE TOOL CALLS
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

      const toolResults = await executeToolCalls(
        collectedToolCalls,
        currentDepth,
        runSubAgent,
        completedWriteSignatures,
        writeCounts,
        writeGuardAttempts,
        { workspaceRoot: workspace?.root ?? workspaceRoot, workspace, onProgress },
      );

      messages.push(...toolResults); // Append tool results to this agent's own history.

      const repeatedWriteGuard = toolResults.find((result) => {
        try {
          const parsed: unknown = JSON.parse(String(result.content));
          return (
            typeof parsed === "object" &&
            parsed !== null &&
            "blocked" in parsed &&
            parsed.blocked === true
          );
        } catch {
          return false;
        }
      });

      if (repeatedWriteGuard) {
        const guardResult = JSON.parse(String(repeatedWriteGuard.content)) as {
          file?: string;
          guardAttempt?: number;
        };
        if ((guardResult.guardAttempt ?? 1) < 2) {
          logger.warning(
            `${agentName}: Prevented a repeated write to ${guardResult.file ?? "a file"}; continuing with other requested work.`,
          );
        } else {
          logger.warning(
            `${agentName}: Stopped after repeated attempts to rewrite ${guardResult.file ?? "a file"}.`,
          );
          return `INCOMPLETE: The agent repeatedly tried to rewrite ${guardResult.file ?? "a file"} after the write limit. It was stopped to protect the output. Review the remaining requested files and resume with those items.`;
        }
      }

      if (repeatedWriteGuard && turnCounter + 1 >= maxTurns) {
        logger.warning(
          `${agentName}: Reached the turn limit after a repeated file write.`,
        );
        return `INCOMPLETE: The agent reached its turn limit while repeating a file write. Review the requested files and resume with the missing work.`;
      }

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
