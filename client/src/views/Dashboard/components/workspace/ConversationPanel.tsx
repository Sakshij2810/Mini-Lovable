import {
  FiArrowUp,
  FiChevronDown,
  FiClock,
  FiFileText,
  FiImage,
  FiPaperclip,
  FiPlus,
  FiZap,
} from "react-icons/fi";

interface ConversationPanelProps {
  userName: string;
}

const ConversationPanel = ({ userName }: ConversationPanelProps) => (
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

    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 md:px-5">
      <div className="mb-6 flex items-center gap-2 text-[11px] font-medium text-white/40">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Workspace
        ready
      </div>

      <div className="mb-5 rounded-2xl rounded-tr-md border border-white/[0.08] bg-[#242426] px-4 py-3.5 text-[13px] leading-6 text-white/80">
        <span className="mb-1 block text-[10px] font-medium text-white/35">
          {userName}
        </span>
        Help me build a beautiful space to organize photos, documents, and the
        memories that matter.
      </div>

      <div className="mb-6 flex gap-3">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500 to-indigo-500 text-white shadow-lg shadow-violet-950/30">
          <FiZap size={14} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-white/85">
            Evolent <span className="font-normal text-white/35">just now</span>
          </div>
          <p className="text-[13px] leading-6 text-white/60">
            I’ve set up your workspace. Describe the experience you want and
            we’ll shape it together.
          </p>
          <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.035] p-3.5">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">
              <FiFileText /> Starting point
            </div>
            <p className="text-xs leading-5 text-white/60">
              A calm, modern memory library with a clear path to search and
              rediscover personal moments.
            </p>
          </div>
        </div>
      </div>

      <div className="mb-3 text-[11px] font-medium text-white/35">
        Try asking
      </div>
      <div className="flex flex-wrap gap-2 pb-4">
        {[
          "Design the gallery",
          "Add a search experience",
          "Explore the dashboard",
        ].map((suggestion) => (
          <span
            key={suggestion}
            className="rounded-full border border-white/[0.09] bg-white/[0.03] px-[9px] py-1.5 text-[10px] text-white/55 transition-colors hover:border-white/20 hover:bg-white/[0.07] motion-reduce:transition-none"
          >
            {suggestion}
          </span>
        ))}
      </div>
    </div>

    <div className="shrink-0 bg-gradient-to-b from-transparent to-[#1a1a1c] p-3 md:p-4">
      <div className="rounded-2xl border border-white/[0.12] bg-[#222225] p-3 shadow-2xl shadow-black/20">
        <div
          className="min-h-[68px] px-1 pt-1 text-[13px] leading-5 text-white/35"
          role="textbox"
          aria-readonly="true"
          aria-label="Prompt composer preview"
        >
          Tell Evolent what to build next...
        </div>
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
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/40"
            aria-label="Send prompt preview"
          >
            <FiArrowUp size={15} />
          </button>
        </div>
      </div>
      <p className="mt-2 text-center text-[10px] text-white/25">
        Evolent can make mistakes. Review generated changes.
      </p>
    </div>
  </section>
);

export default ConversationPanel;
