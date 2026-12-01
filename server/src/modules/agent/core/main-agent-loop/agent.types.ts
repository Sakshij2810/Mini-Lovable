import type { ChatFunctionTool, ChatMessage } from "../llm/llm.types";
import type { EmitAgentProgress } from "../../run/agent-run.types";
import type { AgentWorkspace } from "../../sandbox/agent-workspace";

export interface RunAgentOptions {
  messages: ChatMessage[]; // Each agent owns its own conversation history.
  agentTools: ChatFunctionTool[]; // Tools available to this particular agent.
  currentDepth: number; // Current hierarchy level.
  agentName: string; // Name used for logging.
  maxTurns: number; // Maximum iterations allowed.
  workspaceRoot?: string;
  workspace?: AgentWorkspace;
  onProgress?: EmitAgentProgress;
}
