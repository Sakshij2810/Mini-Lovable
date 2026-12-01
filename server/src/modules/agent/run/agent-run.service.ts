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
import { createAgentWorkspace, startProjectPreview } from "../sandbox/agent-workspace";
import { SandboxNotFoundError } from "e2b";

type ConversationMessage = ChatMessage;

export async function executeAgentRun(input: {
  runId: string;
  conversationId: string;
  userId: string;
  history: ConversationMessage[];
}): Promise<void> {
  const { runId, conversationId, userId, history } = input;
  const emit: EmitAgentProgress = async (event) => {
    await appendAgentEvent(runId, event.type, event.data);
  };
  const messages = createAgentMessages(history);

  try {
    const conversation = await pool.query(
      `SELECT sandbox_id FROM agent_conversations WHERE id = $1 AND user_id = $2`,
      [conversationId, userId],
    );
    const previousSandboxId = conversation.rows[0]?.sandbox_id as string | null | undefined;
    await emit({ type: "sandbox.starting", data: { reused: Boolean(previousSandboxId) } });
    let workspace;
    try {
      workspace = (await createAgentWorkspace(previousSandboxId)).workspace;
    } catch (error) {
      if (!previousSandboxId || !(error instanceof SandboxNotFoundError)) throw error;
      await emit({
        type: "sandbox.recreated",
        data: { message: "The previous sandbox expired. A fresh workspace was created for this request." },
      });
      const fresh = await createAgentWorkspace();
      workspace = fresh.workspace;
      await pool.query(
        `UPDATE agent_conversations SET sandbox_id = NULL, preview_url = NULL, preview_port = NULL WHERE id = $1 AND user_id = $2`,
        [conversationId, userId],
      );
    }
    await pool.query(
      `UPDATE agent_conversations SET sandbox_id = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3`,
      [workspace.sandboxId, conversationId, userId],
    );
    await emit({ type: "sandbox.ready", data: { reused: workspace.sandboxId === previousSandboxId } });
    const workspaceRoot = workspace.root;
    messages[0]!.content = `${main_agent_system_prompt}\n\nThe current project is isolated in an E2B sandbox at ${workspaceRoot}. All bash commands and file writes run inside that sandbox. Keep generated files inside this project directory. The sandbox persists for follow-up prompts in this conversation.`;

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
        workspace,
        onProgress: emit,
      }),
    );
    const usageSummary = await finishTaskUsage(usage);

    let previewUrl: string | undefined;
    let previewPort: number | undefined;
    try {
      await emit({ type: "phase.updated", data: { phase: "preview", message: "Starting the project preview." } });
      const preview = await startProjectPreview(workspace);
      previewUrl = preview.url;
      previewPort = preview.port;
      await pool.query(
        `UPDATE agent_conversations SET preview_url = $1, preview_port = $2, updated_at = NOW() WHERE id = $3 AND user_id = $4`,
        [previewUrl, previewPort, conversationId, userId],
      );
      await emit({ type: "preview.ready", data: { url: previewUrl, port: previewPort } });
    } catch (previewError) {
      const message = previewError instanceof Error ? previewError.message : "Could not start the preview.";
      await emit({ type: "preview.failed", data: { message } });
    }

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
      data: { runId, conversationId, ...(previewUrl ? { previewUrl } : {}) },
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
