// ============================================================
// CONTEXT MANAGEMENT: MESSAGE GROUPS
// ============================================================

import type { ChatMessage } from "../core/llm/llm.types";

export interface MessageGroup {
  messages: ChatMessage[];
  complete: boolean;
}
