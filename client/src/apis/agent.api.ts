import api from "../utils/axios";
import { env } from "../lib/env";
import { server_base_endpoints } from "../utils/server_base_endpoints";
import type { AgentRunCreated, AgentRunEvent } from "../types/agent";

export async function createAgentRun(input: {
  prompt: string;
  conversationId?: string;
}): Promise<AgentRunCreated> {
  const { data } = await api.post<{
    success: boolean;
    runId: string;
    conversationId: string;
    status: "queued";
    previewUrl?: string;
  }>(server_base_endpoints.agent.createRun, input);

  return {
    runId: data.runId,
    conversationId: data.conversationId,
    status: data.status,
    ...(data.previewUrl ? { previewUrl: data.previewUrl } : {}),
  };
}

export function subscribeToAgentRun(
  runId: string,
  onEvent: (event: AgentRunEvent) => void,
  onConnectionError: () => void,
): () => void {
  const baseUrl = env.BUN_PUBLIC_BACKEND_URL;
  const url = new URL(server_base_endpoints.agent.runEvents(runId), baseUrl);
  const source = new EventSource(url, { withCredentials: true });
  const eventTypes = [
    "run.queued",
    "run.started",
    "run.completed",
    "run.failed",
    "phase.updated",
    "assistant.delta",
    "assistant.reset",
    "assistant.completed",
    "tool.started",
    "tool.completed",
    "file.created",
    "file.updated",
    "subagent.started",
    "subagent.completed",
    "context.compacted",
    "context.summarization.started",
    "context.summarization.completed",
    "context.summarization.skipped",
    "context.summarization.failed",
    "usage.updated",
    "sandbox.starting",
    "sandbox.ready",
    "sandbox.recreated",
    "preview.ready",
    "preview.failed",
  ];

  const listeners = new Map<string, (event: MessageEvent<string>) => void>();
  for (const eventType of eventTypes) {
    const listener = (event: MessageEvent<string>) => {
      try {
        onEvent(JSON.parse(event.data) as AgentRunEvent);
      } catch {
        onConnectionError();
      }
    };
    listeners.set(eventType, listener);
    source.addEventListener(eventType, listener as EventListener);
  }

  source.onerror = onConnectionError;

  return () => {
    source.onerror = null;
    for (const [eventType, listener] of listeners) {
      source.removeEventListener(eventType, listener as EventListener);
    }
    source.close();
  };
}
