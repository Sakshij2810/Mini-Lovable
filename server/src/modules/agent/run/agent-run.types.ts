export interface AgentProgressEvent {
  type: string;
  data: Record<string, unknown>;
}

export type EmitAgentProgress = (event: AgentProgressEvent) => Promise<void>;

export interface StoredAgentEvent {
  id: string;
  type: string;
  data: Record<string, unknown>;
  createdAt: string;
}
