export interface AgentRunCreated {
  runId: string;
  conversationId: string;
  status: "queued";
  previewUrl?: string;
}

export interface AgentRunEvent {
  id: string;
  type: string;
  data: Record<string, unknown>;
  createdAt: string;
}

export interface AgentChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}
