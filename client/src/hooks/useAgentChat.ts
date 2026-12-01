import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { createAgentRun, subscribeToAgentRun } from "../apis/agent.api";
import type { AgentChatMessage, AgentRunEvent } from "../types/agent";

const activityLabel = (event: AgentRunEvent): string | undefined => {
  const data = event.data;
  switch (event.type) {
    case "phase.updated":
      return typeof data.message === "string"
        ? data.message
        : `Agent phase: ${String(data.phase ?? "working")}`;
    case "tool.started":
      return typeof data.label === "string" ? data.label : "Using a tool";
    case "sandbox.starting":
      return data.reused ? "Reconnecting to this project sandbox" : "Creating an isolated project sandbox";
    case "sandbox.ready":
      return "Project sandbox ready";
    case "sandbox.recreated":
      return typeof data.message === "string" ? data.message : "Created a fresh project sandbox";
    case "preview.ready":
      return "Project preview is ready";
    case "preview.failed":
      return typeof data.message === "string" ? `Preview: ${data.message}` : "Could not start project preview";
    case "file.created":
      return `Created ${String(data.path ?? "a file")}`;
    case "file.updated":
      return `Updated ${String(data.path ?? "a file")}`;
    case "subagent.started":
      return "A sub-agent started working";
    case "subagent.completed":
      return "Sub-agent work finished";
    case "context.compacted":
      return "Conversation context compacted";
    case "context.summarization.started":
      return "Summarizing conversation context";
    case "context.summarization.completed":
      return "Conversation summary updated";
    case "tool.completed":
      return typeof data.label === "string" ? `${data.label} finished` : undefined;
    default:
      return undefined;
  }
};

export function useAgentChat(
  onPreviewUrl?: (url: string | undefined) => void,
  onPreviewError?: (message: string | undefined) => void,
  onPreviewPending?: (pending: boolean) => void,
) {
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [activity, setActivity] = useState<string[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>();
  const conversationIdRef = useRef<string | undefined>(undefined);
  const assistantMessageIdRef = useRef<string | undefined>(undefined);
  const unsubscribeRef = useRef<(() => void) | undefined>(undefined);

  const startRun = useMutation({
    mutationFn: createAgentRun,
  });

  useEffect(() => () => unsubscribeRef.current?.(), []);

  const handleEvent = (event: AgentRunEvent) => {
    setIsReconnecting(false);
    const label = activityLabel(event);
    if (label) setActivity((current) => [...current.slice(-5), label]);
    if (event.type === "preview.ready" && typeof event.data.url === "string") {
      setPreviewUrl(event.data.url);
      onPreviewError?.(undefined);
      onPreviewUrl?.(event.data.url);
    }
    if (event.type === "preview.failed") {
      setPreviewUrl(undefined);
      onPreviewUrl?.(undefined);
      onPreviewError?.(typeof event.data.message === "string" ? event.data.message : "The project preview could not start.");
      onPreviewPending?.(false);
    }
    if (event.type === "preview.ready") onPreviewPending?.(false);

    if (event.type === "assistant.delta" && typeof event.data.text === "string") {
      const messageId = assistantMessageIdRef.current;
      if (!messageId) return;
      setMessages((current) => current.map((message) =>
        message.id === messageId
          ? { ...message, content: message.content + event.data.text }
          : message,
      ));
    }

    if (event.type === "assistant.reset") {
      const messageId = assistantMessageIdRef.current;
      if (messageId) {
        setMessages((current) => current.map((message) =>
          message.id === messageId ? { ...message, content: "" } : message,
        ));
      }
    }

    if (event.type === "assistant.completed" && typeof event.data.message === "string") {
      const messageId = assistantMessageIdRef.current;
      if (messageId) {
        setMessages((current) => current.map((message) =>
          message.id === messageId ? { ...message, content: event.data.message as string } : message,
        ));
      }
    }

    if (event.type === "run.failed") {
      const messageId = assistantMessageIdRef.current;
      const failureMessage = typeof event.data.message === "string"
        ? event.data.message
        : "The agent run failed. Please try again.";
      if (messageId) {
        setMessages((current) => current.map((message) =>
          message.id === messageId ? { ...message, content: failureMessage } : message,
        ));
      }
      onPreviewPending?.(false);
      onPreviewError?.(failureMessage);
      setIsStreaming(false);
      unsubscribeRef.current?.();
    }

    if (event.type === "run.completed") {
      onPreviewPending?.(false);
      setIsStreaming(false);
      unsubscribeRef.current?.();
    }
  };

  const sendPrompt = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || isStreaming || startRun.isPending) return;

    const assistantId = crypto.randomUUID();
    assistantMessageIdRef.current = assistantId;
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", content: prompt },
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setActivity([]);
    setIsStreaming(true);
    setPreviewUrl(undefined);
    onPreviewUrl?.(undefined);
    onPreviewError?.(undefined);
    onPreviewPending?.(true);

    try {
      const run = await startRun.mutateAsync({
        prompt,
        ...(conversationIdRef.current ? { conversationId: conversationIdRef.current } : {}),
      });
      conversationIdRef.current = run.conversationId;
      unsubscribeRef.current?.();
      unsubscribeRef.current = subscribeToAgentRun(
        run.runId,
        handleEvent,
        () => setIsReconnecting(true),
      );
    } catch {
      setIsStreaming(false);
      onPreviewPending?.(false);
      setMessages((current) => current.map((message) =>
        message.id === assistantId
          ? { ...message, content: "Could not start the agent. Check your connection and try again." }
          : message,
      ));
      toast.error("Could not send your prompt");
    }
  };

  return {
    messages,
    activity,
    isStreaming: isStreaming || startRun.isPending,
    isReconnecting,
    previewUrl,
    sendPrompt,
  };
}
