import { FiChevronDown, FiMonitor, FiSmartphone } from "react-icons/fi";
import BrowserChrome from "./BrowserChrome";
import MemoryLandingPreview from "./MemoryLandingPreview";

const PreviewPanel = () => (
  <section className="flex min-h-[82vh] min-w-0 flex-1 flex-col bg-[#111113] p-2.5 sm:p-3.5 md:min-h-0 lg:p-4">
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-[0_20px_70px_rgba(0,0,0,0.24)]">
      <div className="flex h-[44px] shrink-0 items-center justify-between border-b border-black/[0.06] px-3 sm:px-4">
        <div className="flex items-center gap-2 text-[11px] font-medium text-[#5e606a]">
          <span className="rounded-md bg-[#f2f2f4] px-2.5 py-1.5">Homepage</span>
          <FiChevronDown size={12} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="grid h-7 w-7 place-items-center rounded-[7px] bg-[#f0efff] text-[#6753c7]"><FiMonitor size={14} /></span>
          <span className="grid h-7 w-7 place-items-center rounded-[7px] text-[#7b7d87] transition-colors hover:bg-[#f3f3f5] motion-reduce:transition-none"><FiSmartphone size={14} /></span>
        </div>
      </div>
      <BrowserChrome />
      <div className="min-h-0 flex-1 overflow-auto bg-[#fbfaf8]">
        <MemoryLandingPreview />
      </div>
    </div>
  </section>
);

export default PreviewPanel;
