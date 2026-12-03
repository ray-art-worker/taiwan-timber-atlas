import React, { useMemo, useState } from 'react';
import {
  Search,
  Images,
  StickyNote,
  SlidersHorizontal,
  X,
  Microscope,
} from 'lucide-react';
import { PORE_TYPES, normalizeWoodName } from '../utils/woodData';
import SpecimenLightbox from './SpecimenLightbox';

export default function AtlasView({
  woods,
  userNotes,
  onSaveNote,
  onCompareWith,
}) {
  const [category, setCategory] = useState('全部');
  const [poreFilter, setPoreFilter] = useState('全部');
  const [query, setQuery] = useState('');
  const [selectedWoodId, setSelectedWoodId] = useState(null);

  const filteredWoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qNorm = normalizeWoodName(query).toLowerCase();

    return woods.filter((w) => {
      if (category !== '全部' && w.category !== category) return false;

      if (poreFilter !== '全部') {
        if (poreFilter === '未標註') {
          if (w.poreType) return false;
        } else if (w.poreType !== poreFilter) {
          return false;
        }
      }

      if (!q) return true;

      const userNoteText = userNotes[w.name]?.text || '';
      const haystack = [
        w.name,
        w.fullName,
        w.scientificName,
        w.englishName,
        w.family,
        w.origin,
        w.referenceNames,
        ...w.aliases,
        w.poreType,
        w.color,
        w.grain,
        w.scent,
        w.uses,
        ...w.notes,
        userNoteText,
      ]
        .join(' ')
        .toLowerCase();

      const haystackNorm = normalizeWoodName(haystack);
      return haystack.includes(q) || haystackNorm.includes(qNorm);
    });
  }, [woods, category, poreFilter, query, userNotes]);

  const selectedIndex = useMemo(
    () => filteredWoods.findIndex((w) => w.id === selectedWoodId),
    [filteredWoods, selectedWoodId]
  );

  const selectedWood = selectedIndex >= 0 ? filteredWoods[selectedIndex] : null;

  const poreCounts = useMemo(() => {
    const base =
      category === '全部'
        ? woods
        : woods.filter((w) => w.category === category);
    const counts = { 全部: base.length };
    for (const p of PORE_TYPES) {
      counts[p] =
        p === '未標註'
          ? base.filter((w) => !w.poreType).length
          : base.filter((w) => w.poreType === p).length;
    }
    return counts;
  }, [woods, category]);

  return (
    <div className="space-y-6">
      {/* Filter & Search Toolbar */}
      <div className="rounded-xl border border-white/8 bg-[#14161A]/90 p-4 backdrop-blur-sm">
        <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Segmented Control */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-white/10 bg-[#0B0C0E] p-1">
              {['全部', '針葉樹', '闊葉樹'].map((cat) => {
                const active = category === cat;
                const count =
                  cat === '全部'
                    ? woods.length
                    : woods.filter((w) => w.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-[#1F232A] text-[#F5F5F4] shadow-sm ring-1 ring-white/15'
                        : 'text-[#A8A29E] hover:text-[#F5F5F4]'
                    }`}
                  >
                    <span>{cat}</span>
                    <span className="font-mono text-[10px] text-[#71717A]">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Pore Type Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="ml-1 hidden items-center gap-1 text-[11px] text-[#71717A] sm:inline-flex">
                <Microscope className="h-3.5 w-3.5" />
                導管：
              </span>
              {['全部', ...PORE_TYPES].map((p) => {
                const count = poreCounts[p] ?? 0;
                if (p !== '全部' && count === 0) return null;
                const active = poreFilter === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPoreFilter(p)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                      active
                        ? 'border-[#C89B6E]/60 bg-[#C89B6E]/15 text-[#EBD0B3]'
                        : 'border-white/8 bg-[#0B0C0E]/70 text-[#A8A29E] hover:border-white/20 hover:text-[#F5F5F4]'
                    }`}
                  >
                    {p === '全部' ? '全部構造' : p}
                    <span className="ml-1 font-mono text-[10px] opacity-70">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋中英文名、學名、科名、別稱或氣味…"
              className="w-full rounded-lg border border-white/10 bg-[#0B0C0E] py-2 pr-8 pl-9 text-xs text-[#F5F5F4] placeholder-[#52525B] outline-none transition focus:border-[#C89B6E]/60 focus:ring-1 focus:ring-[#C89B6E]/30"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="清除搜尋"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#71717A] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Result summary strip */}
        <div className="mt-3 flex items-center justify-between border-t border-white/6 pt-2.5 text-[11px] text-[#71717A]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3 w-3 text-[#C89B6E]" />
            <span>
              顯示 <strong className="font-mono text-[#E7E5E4]">{filteredWoods.length}</strong> /{' '}
              <span className="font-mono">{woods.length}</span> 種國產材標本
            </span>
          </div>
          {(category !== '全部' || poreFilter !== '全部' || query) && (
            <button
              type="button"
              onClick={() => {
                setCategory('全部');
                setPoreFilter('全部');
                setQuery('');
              }}
              className="text-[#C89B6E] hover:underline"
            >
              重置全部篩選
            </button>
          )}
        </div>
      </div>

      {/* Specimen Grid */}
      {filteredWoods.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#14161A]/40 py-20 text-center">
          <p className="font-serif text-lg text-[#D6D3D1]">查無符合條件的樹種標本</p>
          <p className="mt-1 text-xs text-[#71717A]">
            試著切換分類、導管構造或縮短關鍵字再搜尋
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredWoods.map((wood) => {
            const hasNote = Boolean(userNotes[wood.name]?.text?.trim());
            return (
              <button
                key={wood.id}
                type="button"
                onClick={() => setSelectedWoodId(wood.id)}
                className="group relative flex flex-col overflow-hidden rounded-xl border border-white/8 bg-[#14161A] text-left transition duration-300 hover:-translate-y-0.5 hover:border-[#C89B6E]/45 hover:shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
              >
                {/* Cover Photograph */}
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#07080A]">
                  <img
                    src={wood.coverImage}
                    alt={wood.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                  />

                  {/* Subtle cinematic bottom scrim */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0B0C0E] via-[#0B0C0E]/55 to-transparent" />

                  {/* Top Left Category Pill */}
                  <span
                    className={`absolute top-2.5 left-2.5 rounded border px-2 py-0.5 text-[10px] font-medium backdrop-blur-md ${
                      wood.category === '針葉樹'
                        ? 'border-[#7EA38C]/40 bg-[#0B0C0E]/75 text-[#9CC0A9]'
                        : 'border-[#C89B6E]/40 bg-[#0B0C0E]/75 text-[#E5C19B]'
                    }`}
                  >
                    {wood.category}
                  </span>

                  {/* Top Right Image Count & Note Indicator */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    {hasNote && (
                      <span
                        title="已撰寫個人筆記"
                        className="inline-flex items-center justify-center rounded border border-[#C89B6E]/40 bg-[#0B0C0E]/80 p-1 text-[#C89B6E] backdrop-blur-md"
                      >
                        <StickyNote className="h-3 w-3" />
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#0B0C0E]/80 px-2 py-0.5 font-mono text-[10px] text-[#E7E5E4] backdrop-blur-md">
                      <Images className="h-3 w-3 text-[#A8A29E]" />
                      {wood.imageCount}
                    </span>
                  </div>

                  {/* Bottom Over-Image Specimen Title */}
                  <div className="absolute inset-x-3 bottom-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-lg font-semibold tracking-wide text-[#F5F5F4] transition group-hover:text-[#F3DEC7]">
                        {wood.name}
                      </h3>
                      {wood.poreType && (
                        <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-[#D6D3D1] backdrop-blur-sm">
                          {wood.poreType}
                        </span>
                      )}
                    </div>
                    {wood.scientificName && (
                      <p className="mt-0.5 truncate font-serif text-[11px] italic text-[#A8A29E]">
                        {wood.scientificName}
                      </p>
                    )}
                  </div>
                </div>

                {/* Compact Footer Meta */}
                <div className="flex items-center justify-between border-t border-white/6 bg-[#14161A] px-3 py-2 text-[11px] text-[#71717A]">
                  <span className="truncate">
                    {wood.family || '國產材標本'}
                    {wood.aliases[0] ? ` · ${wood.aliases[0]}` : ''}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[#A8A29E] opacity-75 transition group-hover:text-[#C89B6E] group-hover:opacity-100">
                    檢視 →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Specimen Detail Lightbox */}
      <SpecimenLightbox
        wood={selectedWood}
        userNoteEntry={selectedWood ? userNotes[selectedWood.name] : null}
        onSaveNote={onSaveNote}
        onClose={() => setSelectedWoodId(null)}
        onCompareWith={(woodName) => {
          setSelectedWoodId(null);
          onCompareWith(woodName);
        }}
        hasPrevWood={selectedIndex > 0}
        hasNextWood={selectedIndex >= 0 && selectedIndex < filteredWoods.length - 1}
        onPrevWood={() => {
          if (selectedIndex > 0) {
            setSelectedWoodId(filteredWoods[selectedIndex - 1].id);
          }
        }}
        onNextWood={() => {
          if (selectedIndex < filteredWoods.length - 1) {
            setSelectedWoodId(filteredWoods[selectedIndex + 1].id);
          }
        }}
      />
    </div>
  );
}
