import { FiArrowRight, FiBookmark, FiImage, FiSearch, FiZap } from "react-icons/fi";

const MemoryLandingPreview = () => (
  <div className="min-h-full bg-[#fbfaf8] text-[#17191e] transition-opacity duration-300 motion-reduce:transition-none">
    <nav className="flex h-[58px] items-center justify-between border-b border-black/[0.06] bg-white/90 px-5 sm:px-8 lg:px-12">
      <div className="flex items-center gap-2.5 font-semibold tracking-tight">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#28233a] text-white"><FiZap size={14} /></span>
        <span>memora</span>
      </div>
      <div className="hidden items-center gap-7 text-xs font-medium text-[#72737b] sm:flex">
        <span>Discover</span><span>Your library</span><span>About</span>
      </div>
      <span className="rounded-lg bg-[#28233a] px-3.5 py-2 text-[11px] font-semibold text-white">Get started <FiArrowRight className="ml-1 inline" size={12} /></span>
    </nav>

    <main className="mx-auto max-w-5xl px-5 pb-12 pt-8 sm:px-8 sm:pt-12 lg:px-12 lg:pt-16">
      <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
        <div className="relative z-10">
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#ded9eb] bg-white px-2.5 py-1 text-[10px] font-medium text-[#665985] shadow-sm">
            <FiZap size={11} /> A home for your memories
          </div>
          <h1 className="max-w-xl text-3xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-4xl lg:text-[48px]">
            Find the moments<br className="hidden sm:block" /> you thought you lost.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-[#73747d] sm:text-[15px]">
            Your photos, notes, and stories—gathered in one thoughtful place, ready to rediscover whenever you need them.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="rounded-lg bg-[#514275] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#514275]/20">Explore your library <FiArrowRight className="ml-2 inline" size={13} /></span>
            <span className="px-2 py-2 text-xs font-medium text-[#6f6c77]">See how it works</span>
          </div>
          <div className="mt-7 flex items-center gap-4 text-[10px] text-[#85858b]">
            <span className="flex items-center gap-1.5"><FiBookmark size={12} /> Private by design</span>
            <span className="h-3 w-px bg-black/10" />
            <span className="flex items-center gap-1.5"><FiSearch size={12} /> Search naturally</span>
          </div>
        </div>

        <div className="relative mx-auto h-[250px] w-full max-w-[430px] overflow-hidden rounded-[24px] border border-white shadow-[0_24px_70px_rgba(51,42,71,0.18)] transition-transform duration-500 hover:scale-[1.01] motion-reduce:transform-none motion-reduce:transition-none sm:h-[300px]">
          <div className="absolute -right-10 -top-12 h-48 w-48 rounded-full bg-[#f5d7bf]/70 blur-3xl" />
          <div className="absolute -bottom-12 -left-8 h-48 w-48 rounded-full bg-[#c9c2e5]/80 blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-br from-[#f8eee6] via-[#e7e3ee] to-[#c9d3d1]" />
          <div className="absolute inset-x-7 top-7 h-36 rounded-[18px] border border-white/70 bg-white/55 shadow-[0_18px_35px_rgba(75,65,82,0.1)] backdrop-blur-sm sm:inset-x-10 sm:top-9 sm:h-44">
            <div className="flex items-center justify-between px-4 pt-3">
              <span className="text-[10px] font-semibold text-[#494653]">A Sunday in the garden</span>
              <span className="rounded-full bg-white/80 px-2 py-1 text-[8px] text-[#797583]">12 memories</span>
            </div>
            <div className="absolute inset-x-4 bottom-4 top-10 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-gradient-to-br from-[#b1b9a2] via-[#d8c6a7] to-[#ead8c5]" />
              <div className="rounded-xl bg-gradient-to-br from-[#e5c6ac] via-[#c79b81] to-[#8c9b89]" />
              <div className="rounded-xl bg-gradient-to-br from-[#bec5d0] via-[#e3d1bf] to-[#a6ad91]" />
            </div>
          </div>
          <div className="absolute bottom-6 left-6 flex items-center gap-2 rounded-xl border border-white/70 bg-white/75 px-3 py-2 text-[10px] font-medium text-[#514e5b] shadow-lg backdrop-blur-md sm:bottom-7 sm:left-8">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#eee9f6] text-[#665985]"><FiImage size={12} /></span>
            Memories, connected
          </div>
          <div className="absolute bottom-8 right-7 flex h-9 w-9 items-center justify-center rounded-full bg-[#514275] text-white shadow-lg sm:right-9"><FiZap size={15} /></div>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-3 border-t border-[#e9e6e1] pt-5 sm:grid-cols-3">
        {[
          ["01", "Bring it together", "Photos, files, and stories in one library."],
          ["02", "Find it naturally", "Search moments by people, places, or ideas."],
          ["03", "See the connections", "Rediscover the details around each memory."],
        ].map(([number, title, copy]) => (
          <div key={number} className="flex gap-3 rounded-xl p-2.5">
            <span className="pt-0.5 text-[10px] font-semibold text-[#948ca3]">{number}</span>
            <div><h2 className="text-[11px] font-semibold">{title}</h2><p className="mt-1 text-[10px] leading-4 text-[#83838a]">{copy}</p></div>
          </div>
        ))}
      </div>
    </main>
  </div>
);

export default MemoryLandingPreview;
