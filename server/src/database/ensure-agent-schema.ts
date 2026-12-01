import pool from "./db";
import { appendAgentEvent } from "../modules/agent/run/agent-run.store";

/** Idempotent setup for the agent API tables. */
export async function ensureAgentSchema(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS agent_conversations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      messages JSONB NOT NULL DEFAULT '[]'::jsonb,
      sandbox_id TEXT,
      preview_url TEXT,
      preview_port INTEGER,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE agent_conversations ADD COLUMN IF NOT EXISTS sandbox_id TEXT;
    ALTER TABLE agent_conversations ADD COLUMN IF NOT EXISTS preview_url TEXT;
    ALTER TABLE agent_conversations ADD COLUMN IF NOT EXISTS preview_port INTEGER;
    CREATE TABLE IF NOT EXISTS agent_runs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      conversation_id UUID NOT NULL REFERENCES agent_conversations(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed')),
      error_message TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      started_at TIMESTAMPTZ,
      finished_at TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS agent_run_events (
      id BIGSERIAL PRIMARY KEY,
      run_id UUID NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      payload JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS agent_conversations_user_updated_idx
      ON agent_conversations(user_id, updated_at DESC);
    CREATE INDEX IF NOT EXISTS agent_runs_conversation_created_idx
      ON agent_runs(conversation_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS agent_run_events_run_id_id_idx
      ON agent_run_events(run_id, id);
  `);
}

/** Mark runs left active by a prior local server process as interrupted. */
export async function failInterruptedAgentRuns(): Promise<number> {
  const result = await pool.query(
    `UPDATE agent_runs
     SET status = 'failed',
         error_message = 'Server restarted before this run finished.',
         finished_at = NOW()
     WHERE status IN ('queued', 'running')
     RETURNING id`,
  );
  await Promise.all(
    result.rows.map((row) =>
      appendAgentEvent(String(row.id), "run.failed", {
        runId: String(row.id),
        message: "The server restarted before this run finished.",
      }),
    ),
  );
  return result.rowCount ?? 0;
}
