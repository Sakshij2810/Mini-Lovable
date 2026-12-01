import { useState } from "react";
import { FiChevronDown, FiMonitor, FiSmartphone } from "react-icons/fi";
import BrowserChrome from "./BrowserChrome";

interface PreviewPanelProps {
  previewUrl?: string;
  previewError?: string;
  isGenerating?: boolean;
}

const PreviewPanel = ({ previewUrl, previewError, isGenerating }: PreviewPanelProps) => {
  const [reloadKey, setReloadKey] = useState(0);
  return (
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
      <BrowserChrome previewUrl={previewUrl} onRefresh={() => setReloadKey((current) => current + 1)} />
      <div className="min-h-0 flex-1 overflow-hidden bg-[#fbfaf8]">
        {previewUrl ? (
          <iframe
            key={`${previewUrl}-${reloadKey}`}
            src={previewUrl}
            title="Generated project preview"
            className="h-full w-full border-0 bg-white"
            allow="clipboard-read; clipboard-write"
          />
        ) : previewError ? (
          <div className="grid h-full place-items-center overflow-auto bg-[#fbfaf8] p-8 text-center">
            <div className="max-w-lg">
              <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-lg font-semibold text-rose-600">!</div>
              <h2 className="text-lg font-semibold text-[#1b1c22]">Preview could not start</h2>
              <p className="mt-2 text-sm leading-6 text-[#737580]">{previewError}</p>
            </div>
          </div>
        ) : (
          <div className="grid h-full place-items-center bg-[#fbfaf8] p-8 text-center">
            <div>
              {isGenerating && <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-violet-200 border-t-violet-600" />}
              <p className="text-sm font-medium text-[#555762]">{isGenerating ? "Preparing your live preview…" : "Your project preview will appear here"}</p>
              {!isGenerating && <p className="mt-1 text-xs text-[#8b8d96]">Send a prompt to build a project in your sandbox.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  </section>
  );
};

export default PreviewPanel;
