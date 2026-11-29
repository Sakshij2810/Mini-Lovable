import type { ChatFunctionTool, ChatMessages } from "../core/llm/llm.types";

// This is not an exact tokenizer. -> Roughly estimates request size, including messages and tool definitions.
export function estimateTokens(
  messages: ChatMessages,
  tools: ChatFunctionTool[],
): number {
  const serializedRequest = JSON.stringify({ messages, tools });

  return Math.ceil(serializedRequest.length / 3);
}
