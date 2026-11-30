import pool from "../../../database/db";
import type { StoredAgentEvent } from "./agent-run.types";

export async function appendAgentEvent(
  runId: string,
  type: string,
  data: Record<string, unknown> = {},
): Promise<StoredAgentEvent> {
  const result = await pool.query(
    `INSERT INTO agent_run_events (run_id, event_type, payload)
     VALUES ($1, $2, $3::jsonb)
     RETURNING id, event_type, payload, created_at`,
    [runId, type, JSON.stringify(data)],
  );
  const row = result.rows[0];
  return {
    id: String(row.id),
    type: row.event_type,
    data: row.payload,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function listAgentEvents(
  runId: string,
  afterId: string,
  limit = 100,
): Promise<StoredAgentEvent[]> {
  const result = await pool.query(
    `SELECT id, event_type, payload, created_at
     FROM agent_run_events
     WHERE run_id = $1 AND id > $2::bigint
     ORDER BY id ASC
     LIMIT $3`,
    [runId, afterId, limit],
  );
  return result.rows.map((row) => ({
    id: String(row.id),
    type: row.event_type,
    data: row.payload,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function getOwnedRunStatus(runId: string, userId: string) {
  const result = await pool.query(
    `SELECT status FROM agent_runs WHERE id = $1 AND user_id = $2`,
    [runId, userId],
  );
  return result.rows[0]?.status as string | undefined;
}

export async function finalizeAgentRun(input: {
  runId: string;
  status: "completed" | "failed";
  eventType: "run.completed" | "run.failed";
  data: Record<string, unknown>;
  errorMessage?: string;
}): Promise<void> {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query(
      `UPDATE agent_runs
       SET status = $2, error_message = $3, finished_at = NOW()
       WHERE id = $1`,
      [input.runId, input.status, input.errorMessage ?? null],
    );
    await db.query(
      `INSERT INTO agent_run_events (run_id, event_type, payload)
       VALUES ($1, $2, $3::jsonb)`,
      [input.runId, input.eventType, JSON.stringify(input.data)],
    );
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    db.release();
  }
}
