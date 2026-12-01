import type { Request, Response } from "express";
import { z } from "zod";
import pool from "../../database/db.js";
import { executeAgentRun } from "../../modules/agent/run/agent-run.service.js";
import { getOwnedRunStatus, listAgentEvents } from "../../modules/agent/run/agent-run.store.js";
import type { ChatMessage } from "../../modules/agent/core/llm/llm.types.js";

const startRunSchema = z.object({
  prompt: z.string().trim().min(1).max(20_000),
  conversationId: z.uuid().optional(),
});

const TERMINAL_STATUSES = new Set(["completed", "failed"]);
const MAX_ACTIVE_RUNS_PER_USER = 1;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function createAgentRun(req: Request, res: Response) {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ success: false, message: "Unauthorised" });

  const parsed = startRunSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Provide a prompt (up to 20,000 characters).", issues: parsed.error.issues });
  }

  const db = await pool.connect();
  let conversationId = "";
  let runId = "";
  let history: ChatMessage[] = [];
  let existingPreviewUrl: string | null = null;

  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))", [userId]);

    const activeRuns = await db.query(
      `SELECT COUNT(*)::int AS count FROM agent_runs WHERE user_id = $1 AND status IN ('queued', 'running')`,
      [userId],
    );
    if (activeRuns.rows[0].count >= MAX_ACTIVE_RUNS_PER_USER) {
      await db.query("ROLLBACK");
      return res.status(409).json({ success: false, message: "You already have an agent run in progress." });
    }

    if (parsed.data.conversationId) {
      const conversation = await db.query(
        `SELECT id, messages, preview_url FROM agent_conversations WHERE id = $1 AND user_id = $2 FOR UPDATE`,
        [parsed.data.conversationId, userId],
      );
      if (conversation.rowCount === 0) {
        await db.query("ROLLBACK");
        return res.status(404).json({ success: false, message: "Conversation not found." });
      }

      const activeRun = await db.query(
        `SELECT id FROM agent_runs WHERE conversation_id = $1 AND status IN ('queued', 'running') LIMIT 1`,
        [parsed.data.conversationId],
      );
      if (activeRun.rowCount) {
        await db.query("ROLLBACK");
        return res.status(409).json({ success: false, message: "This conversation already has an active run." });
      }

      conversationId = conversation.rows[0].id;
      history = Array.isArray(conversation.rows[0].messages)
        ? conversation.rows[0].messages as ChatMessage[]
        : [];
      existingPreviewUrl = conversation.rows[0].preview_url as string | null;
    } else {
      const conversation = await db.query(
        `INSERT INTO agent_conversations (user_id) VALUES ($1) RETURNING id, messages`,
        [userId],
      );
      conversationId = conversation.rows[0].id;
      history = [];
    }

    history.push({ role: "user", content: parsed.data.prompt });
    await db.query(
      `UPDATE agent_conversations SET messages = $1::jsonb, preview_url = NULL, preview_port = NULL, updated_at = NOW() WHERE id = $2`,
      [JSON.stringify(history), conversationId],
    );
    const run = await db.query(
      `INSERT INTO agent_runs (conversation_id, user_id, status)
       VALUES ($1, $2, 'queued') RETURNING id`,
      [conversationId, userId],
    );
    runId = run.rows[0].id as string;
    await db.query(
      `INSERT INTO agent_run_events (run_id, event_type, payload)
       VALUES ($1, 'run.queued', $2::jsonb)`,
      [runId, JSON.stringify({ runId, conversationId })],
    );
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK").catch(() => undefined);
    console.error("Could not create agent run:", error);
    return res.status(500).json({ success: false, message: "Could not start the agent run." });
  } finally {
    db.release();
  }

  const runHistory = structuredClone(history);
  res.status(202).json({ success: true, runId, conversationId, status: "queued", previewUrl: existingPreviewUrl ?? undefined });

  void executeAgentRun({ runId, conversationId, userId, history: runHistory });
}

export async function streamAgentRunEvents(req: Request, res: Response) {
  const userId = req.user?.id;
  const runIdParam = req.params.runId;
  const runId = typeof runIdParam === "string" ? runIdParam : "";
  if (!userId) return res.status(401).json({ success: false, message: "Unauthorised" });
  if (!/^[0-9a-f-]{36}$/i.test(runId)) {
    return res.status(400).json({ success: false, message: "Invalid run ID." });
  }

  const status = await getOwnedRunStatus(runId, userId);
  if (!status) return res.status(404).json({ success: false, message: "Run not found." });

  const lastEventId = req.get("Last-Event-ID") ?? req.query.after;
  let cursor = typeof lastEventId === "string" && /^\d+$/.test(lastEventId) ? lastEventId : "0";
  let clientDisconnected = false;
  res.on("close", () => { clientDisconnected = true; });

  res.status(200).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  res.write("retry: 2000\n: connected\n\n");

  let lastHeartbeat = Date.now();
  try {
    while (!clientDisconnected) {
      const events = await listAgentEvents(runId, cursor);
      for (const event of events) {
        cursor = event.id;
        res.write(`id: ${event.id}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      }

      const currentStatus = await getOwnedRunStatus(runId, userId);
      if (currentStatus && TERMINAL_STATUSES.has(currentStatus) && events.length === 0) break;
      if (Date.now() - lastHeartbeat >= 15_000) {
        res.write(": heartbeat\n\n");
        lastHeartbeat = Date.now();
      }
      await wait(500);
    }
  } catch (error) {
    console.error("Agent event stream failed:", error);
  } finally {
    if (!res.writableEnded) res.end();
  }
}
