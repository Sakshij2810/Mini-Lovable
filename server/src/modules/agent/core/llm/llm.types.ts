import type Groq from "groq-sdk";

export type ChatMessage = Groq.Chat.ChatCompletionMessageParam;
export type ToolMessage = Groq.Chat.ChatCompletionToolMessageParam;
export type ToolCall = Groq.Chat.ChatCompletionMessageToolCall;
export type ChatFunctionTool = Groq.Chat.ChatCompletionTool;
export type ChatMessages = ChatMessage[];
