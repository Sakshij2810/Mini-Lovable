import {
  FiArrowUp,
  FiChevronDown,
  FiClock,
  FiImage,
  FiPaperclip,
  FiPlus,
  FiZap,
} from "react-icons/fi";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useAgentChat } from "../../../../hooks/useAgentChat";

interface ConversationPanelProps {
  userName: string;
  onPreviewUrl?: (url: string | undefined) => void;
  onPreviewError?: (message: string | undefined) => void;
  onPreviewPending?: (pending: boolean) => void;
}

const ConversationPanel = ({ userName, onPreviewUrl, onPreviewError, onPreviewPending }: ConversationPanelProps) => {
  const [prompt, setPrompt] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { messages, activity, isStreaming, isReconnecting, sendPrompt } = useAgentChat(onPreviewUrl, onPreviewError, onPreviewPending);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({
      top: scrollContainerRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, activity]);

  const submitPrompt = async (event?: FormEvent) => {
    event?.preventDefault();
    const value = prompt;
    if (!value.trim() || isStreaming) return;
    setPrompt("");
    await sendPrompt(value);
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitPrompt();
    }
  };

  return (
  <section className="flex h-[72vh] min-h-[560px] w-full shrink-0 flex-col border-b border-white/[0.07] bg-[#1a1a1c] md:h-auto md:min-h-0 md:w-[340px] md:border-b-0 md:border-r lg:w-[390px] xl:w-[420px]">
    <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-white/[0.07] px-4">
      <div className="flex items-center gap-2 text-[13px] font-medium text-white/80">
        <FiZap className="text-violet-300" size={15} />
        <span>Build chat</span>
        <FiChevronDown size={13} className="text-white/35" />
      </div>
      <button
        type="button"
        aria-label="Conversation history"
        className="grid h-[30px] w-[30px] place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white motion-reduce:transition-none"
      >
        <FiClock size={15} />
      </button>
    </div>

    <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-5">
      <div className="mb-6 flex items-center gap-2 text-[11px] font-medium text-white/40">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Workspace
        ready
      </div>

      {messages.length === 0 ? (
        <div className="mb-6 flex gap-3">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-950/30">
            <FiZap size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-2 text-xs font-semibold text-white/85">Mini Lovable</div>
            <p className="text-[13px] leading-6 text-white/60">
              Hi {userName}. Describe what you want to build and I’ll work on it with you.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {messages.map((message) => message.role === "user" ? (
            <div key={message.id} className="rounded-2xl rounded-tr-md border border-white/[0.08] bg-[#242426] px-4 py-3.5 text-[13px] leading-6 text-white/80">
              <span className="mb-1 block text-[10px] font-medium text-white/35">{userName}</span>
              <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
          ) : (
            <div key={message.id} className="flex gap-3">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-950/30">
                <FiZap size={14} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-2 text-xs font-semibold text-white/85">Mini Lovable</div>
                <p className="whitespace-pre-wrap text-[13px] leading-6 text-white/65">
                  {message.content || (isStreaming ? "Working on your request…" : "")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {(activity.length > 0 || isReconnecting) && (
        <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-[11px] text-white/50">
          <div className="mb-2 flex items-center gap-2 text-white/70">
            <span className={`h-1.5 w-1.5 rounded-full ${isReconnecting ? "bg-amber-400" : "bg-emerald-400"}`} />
            {isReconnecting ? "Reconnecting to agent…" : isStreaming ? "Working on your request" : "Recent activity"}
          </div>
          {activity.slice(-4).map((item, index) => <p key={`${item}-${index}`} className="truncate py-0.5">{item}</p>)}
        </div>
      )}

      <div className="mb-3 text-[11px] font-medium text-white/35">
        Try asking
      </div>
      <div className="flex flex-wrap gap-2 pb-4">
        {[
          "Design the gallery",
          "Add a search experience",
          "Explore the dashboard",
        ].map((suggestion) => (
          <button
            type="button"
            key={suggestion}
            disabled={isStreaming}
            onClick={() => setPrompt(suggestion)}
            className="rounded-full border border-white/[0.09] bg-white/[0.03] px-[9px] py-1.5 text-[10px] text-white/55 transition-colors hover:border-white/20 hover:bg-white/[0.07] disabled:opacity-40 motion-reduce:transition-none">
            {suggestion}
          </button>
        ))}
      </div>
    </div>

    <div className="shrink-0 bg-gradient-to-b from-transparent to-[#1a1a1c] p-3 md:p-4">
      <form onSubmit={(event) => void submitPrompt(event)} className="rounded-2xl border border-white/[0.12] bg-[#222225] p-3 shadow-2xl shadow-black/20">
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={handleComposerKeyDown}
          disabled={isStreaming}
          maxLength={20_000}
          rows={3}
          placeholder="Tell Mini Lovable what to build next…"
          aria-label="Message Mini Lovable"
          className="min-h-[68px] w-full resize-none bg-transparent px-1 pt-1 text-[13px] leading-5 text-white/85 outline-none placeholder:text-white/35 disabled:opacity-60"
        />
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="grid h-[30px] w-[30px] place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white motion-reduce:transition-none"
              aria-label="Add attachment"
            >
              <FiPlus size={16} />
            </button>
            <button
              type="button"
              className="hidden h-[30px] w-[30px] place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white motion-reduce:transition-none sm:grid"
              aria-label="Attach image"
            >
              <FiImage size={15} />
            </button>
            <button
              type="button"
              className="hidden h-[30px] w-[30px] place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white motion-reduce:transition-none sm:grid"
              aria-label="Attach file"
            >
              <FiPaperclip size={14} />
            </button>
            <span className="ml-1 rounded-md bg-white/[0.06] px-2 py-1 text-[10px] text-white/45">
              Build <FiChevronDown className="ml-1 inline" size={10} />
            </span>
          </div>
          <button
            type="submit"
            disabled={!prompt.trim() || isStreaming}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-500 text-white transition hover:bg-violet-400 disabled:bg-white/10 disabled:text-white/40"
            aria-label="Send prompt"
          >
            {isStreaming ? <span className="h-3 w-3 animate-spin rounded-full border border-white/30 border-t-white" /> : <FiArrowUp size={15} />}
          </button>
        </div>
      </form>
      <p className="mt-2 text-center text-[10px] text-white/25">
        Evolent can make mistakes. Review generated changes.
      </p>
    </div>
  </section>
  );
};

export default ConversationPanel;
