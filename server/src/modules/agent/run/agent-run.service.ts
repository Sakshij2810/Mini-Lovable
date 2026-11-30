import { mkdir } from "node:fs/promises";
import path from "node:path";
import pool from "../../../database/db";
import { main_agent_system_prompt } from "../prompts/system.prompt";
import { MAX_AGENT_TURNS } from "../config/constants";
import { tools } from "../core/tools/tool-registry";
import { runAgent } from "../core/main-agent-loop/agent";
import { createAgentMessages } from "../core/main-agent-loop/agent.factory";
import type { ChatMessage } from "../core/llm/llm.types";
import { appendAgentEvent, finalizeAgentRun } from "./agent-run.store";
import type { EmitAgentProgress } from "./agent-run.types";
import { finishTaskUsage, withTaskUsage } from "../context/usage-tracker";

type ConversationMessage = ChatMessage;

export async function executeAgentRun(input: {
  runId: string;
  conversationId: string;
  userId: string;
  history: ConversationMessage[];
}): Promise<void> {
  const { runId, conversationId, userId, history } = input;
  const workspaceRoot = path.resolve(process.cwd(), "outputs", conversationId);
  const emit: EmitAgentProgress = async (event) => {
    await appendAgentEvent(runId, event.type, event.data);
  };

  const messages = createAgentMessages(
    history,
    `${main_agent_system_prompt}\n\nThe current project workspace is ${workspaceRoot}. All file paths and shell commands must stay inside this workspace.`,
  );

  try {
    await mkdir(workspaceRoot, { recursive: true });
    await pool.query(
      `UPDATE agent_runs SET status = 'running', started_at = NOW() WHERE id = $1`,
      [runId],
    );
    await emit({ type: "run.started", data: { runId, conversationId } });
    await emit({ type: "phase.updated", data: { phase: "planning", message: "Planning the requested changes." } });

    const { result: finalMessage, usage } = await withTaskUsage(() =>
      runAgent({
        messages,
        agentTools: tools,
        currentDepth: 1,
        agentName: "Main Agent",
        maxTurns: MAX_AGENT_TURNS,
        workspaceRoot,
        onProgress: emit,
      }),
    );
    const usageSummary = await finishTaskUsage(usage);

    const persistedMessages = messages.filter((message) => message.role !== "system");
    await pool.query(
      `UPDATE agent_conversations
       SET messages = $1::jsonb, updated_at = NOW()
       WHERE id = $2 AND user_id = $3`,
      [JSON.stringify(persistedMessages), conversationId, userId],
    );
    await emit({
      type: "usage.updated",
      data: {
        task: usageSummary.task,
        dailyTrackedTokens: usageSummary.dailyTrackedTokens,
        dailyReferenceRemainingTokens: usageSummary.dailyReferenceRemainingTokens,
      },
    });
    await emit({ type: "assistant.completed", data: { message: finalMessage } });
    await finalizeAgentRun({
      runId,
      status: "completed",
      eventType: "run.completed",
      data: { runId, conversationId },
    });
  } catch (error) {
    const persistedMessages = messages.filter((message) => message.role !== "system");
    await pool.query(
      `UPDATE agent_conversations
       SET messages = $1::jsonb, updated_at = NOW()
       WHERE id = $2 AND user_id = $3`,
      [JSON.stringify(persistedMessages), conversationId, userId],
    ).catch(() => undefined);
    await finalizeAgentRun({
      runId,
      status: "failed",
      eventType: "run.failed",
      data: {
        runId,
        message: "The agent run failed. Check the server logs and try again.",
      },
      errorMessage: error instanceof Error ? error.message.slice(0, 1_000) : "Unknown agent error",
    }).catch((eventError) => console.error("Could not persist run failure event:", eventError));
    console.error("Agent run failed:", error);
  }
}
