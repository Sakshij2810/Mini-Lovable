import { FiChevronLeft, FiChevronRight, FiExternalLink, FiGlobe, FiRefreshCw } from "react-icons/fi";

interface BrowserChromeProps {
  previewUrl?: string;
  onRefresh?: () => void;
}

const BrowserChrome = ({ previewUrl, onRefresh }: BrowserChromeProps) => {
  const host = previewUrl ? new URL(previewUrl).host : "Preview URL appears here";
  return (
  <div className="flex h-[48px] shrink-0 items-center gap-3 border-b border-black/[0.06] bg-white px-3 text-[#737580] sm:px-4">
    <div className="hidden items-center gap-1.5 sm:flex">
      <button type="button" className="grid h-7 w-7 place-items-center rounded-[7px] transition-colors hover:bg-[#f3f3f5] motion-reduce:transition-none" aria-label="Back"><FiChevronLeft size={15} /></button>
      <button type="button" className="grid h-7 w-7 place-items-center rounded-[7px] transition-colors hover:bg-[#f3f3f5] motion-reduce:transition-none" aria-label="Forward"><FiChevronRight size={15} /></button>
      <button type="button" onClick={onRefresh} disabled={!previewUrl} className="grid h-7 w-7 place-items-center rounded-[7px] transition-colors hover:bg-[#f3f3f5] disabled:opacity-40 motion-reduce:transition-none" aria-label="Refresh preview"><FiRefreshCw size={14} /></button>
    </div>
    <div className="flex h-8 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border border-black/[0.07] bg-[#f7f7f8] px-3 text-xs text-[#777984]">
      <FiGlobe size={13} className="shrink-0" />
      <span className="truncate">{host}</span>
      <FiChevronRight size={12} className="hidden rotate-90 sm:block" />
    </div>
    <a href={previewUrl} target="_blank" rel="noreferrer" aria-label="Open preview" className={`grid h-7 w-7 place-items-center rounded-[7px] transition-colors hover:bg-[#f3f3f5] ${previewUrl ? "" : "pointer-events-none opacity-40"}`}><FiExternalLink size={14} /></a>
  </div>
  );
};

export default BrowserChrome;
