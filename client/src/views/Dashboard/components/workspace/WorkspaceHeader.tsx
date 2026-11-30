import {
  FiChevronDown,
  FiCode,
  FiExternalLink,
  FiFileText,
  FiLayers,
  FiMonitor,
  FiRefreshCw,
  FiShare2,
  FiZap,
} from "react-icons/fi";

const WorkspaceHeader = () => (
  <header className="flex h-[58px] shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1b1b1e] px-3 text-[#f5f5f6] sm:gap-3 sm:px-4 md:px-5">
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
        <span className="truncate">Evolent AI</span>
        <FiChevronDown className="shrink-0 text-white/45" size={14} />
      </span>
      <span className="hidden h-5 w-px bg-white/10 sm:block" />
      <button
        type="button"
        className="hidden h-[30px] w-[30px] place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white motion-reduce:transition-none sm:grid"
        aria-label="Recent changes"
      >
        <FiRefreshCw size={15} />
      </button>
    </div>

    <div
      className="flex items-center gap-[3px] rounded-full border border-white/10 bg-[#222225] p-[3px]"
      aria-label="Workspace view"
    >
      <span className="flex h-[30px] items-center gap-1.5 rounded-full bg-[#292b38] px-2.5 text-[11px] text-[#aabaff] shadow-[inset_0_0_0_1px_rgba(119,139,255,0.38)] sm:px-3">
        <FiMonitor size={15} /> Preview
      </span>
      <span className="flex h-[30px] items-center gap-1.5 rounded-full px-2 text-[11px] text-white/55 sm:px-3">
        <FiFileText size={15} />
        <span className="hidden sm:inline">Files</span>
      </span>
      <span className="hidden h-[30px] items-center gap-1.5 rounded-full px-3 text-[11px] text-white/55 sm:flex">
        <FiCode size={15} />
        <span className="hidden md:inline">Code</span>
      </span>
      <span className="hidden h-[30px] items-center gap-1.5 rounded-full px-3 text-[11px] text-white/55 lg:flex">
        <FiLayers size={15} />
        Layers
      </span>
    </div>

    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        className="hidden h-8 items-center justify-center gap-1.5 rounded-full border border-white/10 px-3 text-[11px] text-white/85 transition-colors hover:bg-white/[0.06] md:flex"
      >
        <FiShare2 size={14} /> Share
      </button>
      <button
        type="button"
        className="hidden h-8 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 text-[11px] text-white lg:flex"
      >
        <FiZap size={14} /> Upgrade
      </button>
      <button
        type="button"
        className="h-8 rounded-full border border-blue-500 bg-blue-600 px-3.5 text-[11px] font-medium text-white transition-colors hover:bg-blue-500"
      >
        Publish
      </button>
      <button
        type="button"
        className="hidden h-[30px] w-[30px] place-items-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white motion-reduce:transition-none sm:grid"
        aria-label="Open preview in new tab"
      >
        <FiExternalLink size={15} />
      </button>
    </div>
  </header>
);

export default WorkspaceHeader;
