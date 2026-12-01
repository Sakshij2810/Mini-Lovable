// ======================================================================================================================================================================
// 6. EXECUTE TOOL CALLS
// ======================================================================================================================================================================

import { MAX_AGENT_DEPTH } from "../../config/constants";
import { logger } from "../../utils/logger";
import type { ToolCall, ToolMessage } from "../llm/llm.types";
import { toolImplementors } from "./implementations/toolImplementation";
import type { SubAgentRunner } from "./tool.types";
import type { EmitAgentProgress } from "../../run/agent-run.types";
import type { AgentWorkspace } from "../../sandbox/agent-workspace";

interface ToolExecutionContext {
  workspaceRoot: string;
  workspace?: AgentWorkspace;
  onProgress?: EmitAgentProgress;
}

export async function executeToolCalls(
  toolCalls: ToolCall[],
  currentDepth: number,
  runSubAgent: SubAgentRunner,
  completedWrites: Set<string>,
  writeCounts: Map<string, number>,
  writeGuardAttempts: Map<string, number>,
  context: ToolExecutionContext,
): Promise<ToolMessage[]> {
  const results: ToolMessage[] = [];
  const writesInThisBatch = new Set<string>();

  // Execute each requested tool.
  for (const toolCall of toolCalls) {
    const functionName = toolCall.function.name;
    const functionArgs = JSON.parse(toolCall.function.arguments); // Convert JSON arguments into a JavaScript object.

    logger.tool(functionName, functionArgs);

    const filePath = typeof functionArgs.path === "string"
      ? functionArgs.path.slice(0, 500)
      : undefined;
    const commandText = typeof functionArgs.command === "string" ? functionArgs.command.toLowerCase() : "";
    const isVerificationCommand = functionName === "bash" &&
      /\b(test|check|lint|build|typecheck)\b/.test(commandText);
    const progressLabel = functionName === "write_file"
      ? "Writing a project file"
      : isVerificationCommand
        ? "Checking the project"
        : functionName === "bash"
          ? "Running a project command"
        : functionName === "delegate_to_sub_agent"
          ? "Delegating work to a sub-agent"
          : "Running a tool";
    await context.onProgress?.({
        type: functionName === "delegate_to_sub_agent"
          ? "subagent.started"
          : isVerificationCommand
            ? "phase.updated"
            : "tool.started",
      data: {
        tool: functionName,
        label: progressLabel,
        ...(isVerificationCommand ? { phase: "verification" } : {}),
        ...(filePath ? { path: filePath } : {}),
      },
    });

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
        functionResponse = await toolImplementors.bash(
          functionArgs.command,
          context.workspace ?? context.workspaceRoot,
        );
        break;
      }

      // ------------------------------------------------------
      // Tool 3: write file
      // ------------------------------------------------------
      case "write_file": {
        const writeSignature = `${functionArgs.path}\0${functionArgs.content}`;
        if (completedWrites.has(writeSignature)) {
          const blocked = !writesInThisBatch.has(writeSignature);
          const guardAttempt = blocked
            ? (writeGuardAttempts.get(functionArgs.path) ?? 0) + 1
            : 0;
          if (blocked) {
            writeGuardAttempts.set(functionArgs.path, guardAttempt);
          }
          functionResponse = {
            success: true,
            file: functionArgs.path,
            alreadyCurrent: true,
            blocked,
            guardAttempt,
            message:
              "This exact file content was already written successfully during this task. No duplicate write was performed. Continue with other requested files; do not retry this write.",
          };
          break;
        }

        const pathWriteCount = writeCounts.get(functionArgs.path) ?? 0;
        if (pathWriteCount >= 2) {
          const guardAttempt =
            (writeGuardAttempts.get(functionArgs.path) ?? 0) + 1;
          writeGuardAttempts.set(functionArgs.path, guardAttempt);
          functionResponse = {
            success: false,
            file: functionArgs.path,
            blocked: true,
            guardAttempt,
            message:
              "Write stopped: this path has already been written twice in this run. Do not retry it. Continue only with other requested files, or finish and report any remaining work.",
          };
          break;
        }

        functionResponse = await toolImplementors.write_file(
          functionArgs.path,
          functionArgs.content,
          context.workspace ?? context.workspaceRoot,
        );
        if (
          functionResponse &&
          typeof functionResponse === "object" &&
          "success" in functionResponse &&
          functionResponse.success === true
        ) {
          completedWrites.add(writeSignature);
          writesInThisBatch.add(writeSignature);
          writeCounts.set(functionArgs.path, pathWriteCount + 1);
        }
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
          context.workspaceRoot,
          context.onProgress,
          context.workspace,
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

    const responseObject =
      functionResponse && typeof functionResponse === "object"
        ? functionResponse as {
            success?: boolean;
            alreadyCurrent?: boolean;
            blocked?: boolean;
            exitCode?: number;
            file?: string;
            created?: boolean;
            bytesWritten?: number;
          }
        : undefined;
    const toolSucceeded = responseObject?.success ??
      (typeof responseObject?.exitCode === "number"
        ? responseObject.exitCode === 0
        : !(typeof functionResponse === "string" && functionResponse.startsWith("INCOMPLETE:")));

    if (functionName === "write_file" && filePath) {
      if (responseObject?.success && !responseObject.alreadyCurrent && !responseObject.blocked) {
        await context.onProgress?.({
          type: responseObject.created ? "file.created" : "file.updated",
          data: {
            path: responseObject.file ?? filePath,
            bytesWritten: responseObject.bytesWritten,
          },
        });
      }
    }
    await context.onProgress?.({
      type: functionName === "delegate_to_sub_agent" ? "subagent.completed" : "tool.completed",
      data: {
        tool: functionName,
        label: progressLabel,
        success: toolSucceeded,
        ...(filePath ? { path: filePath } : {}),
      },
    });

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
