import React, { useEffect, useState } from 'react';
import {
  X,
  ExternalLink,
  Columns2,
  ChevronLeft,
  ChevronRight,
  StickyNote,
  Check,
  Trash2,
  Sparkles,
  FileText,
} from 'lucide-react';
import ZoomImageViewer from './ZoomImageViewer';

export default function SpecimenLightbox({
  wood,
  userNoteEntry,
  onSaveNote,
  onClose,
  onCompareWith,
  onPrevWood,
  onNextWood,
  hasPrevWood,
  hasNextWood,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [noteDraft, setNoteDraft] = useState(userNoteEntry?.text || '');
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setNoteDraft(userNoteEntry?.text || '');
    setJustSaved(false);
    // Only reset lightbox image & draft when switching to a different wood specimen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wood?.id]);

  useEffect(() => {
    if (!wood) return;
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'textarea' || tag === 'input') {
        if (e.key === 'Escape') {
          e.target.blur();
        }
        return;
      }

      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev > 0 ? prev - 1 : wood.images.length - 1));
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev < wood.images.length - 1 ? prev + 1 : 0));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [wood, onClose]);

  if (!wood) return null;

  const activeImage = wood.images[activeIndex] || wood.images[0];
  const specEntries = Object.entries(wood.specs || {});

  const handleNoteChange = (val) => {
    setNoteDraft(val);
    onSaveNote(wood.name, val);
    setJustSaved(true);
    window.clearTimeout(handleNoteChange._t);
    handleNoteChange._t = window.setTimeout(() => setJustSaved(false), 1600);
  };

  const handleClearNote = () => {
    setNoteDraft('');
    onSaveNote(wood.name, '');
    setJustSaved(false);
  };

  const traits = [
    { icon: '🎨', label: '色澤', value: wood.color },
    { icon: '🌀', label: '紋理與構造', value: wood.grain },
    { icon: '👃', label: '氣味特徵', value: wood.scent },
    { icon: '✋', label: '手感與質地', value: wood.texture },
    { icon: '🛡️', label: '物性與耐久', value: wood.properties },
    { icon: '🪵', label: '常見用途', value: wood.uses },
  ].filter((t) => t.value);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-2 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex h-[94vh] w-full max-w-[1440px] flex-col overflow-hidden rounded-xl border border-white/12 bg-[#0B0C0E] shadow-2xl lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* LEFT: Large Darkroom Specimen Viewer + Thumbnail Strip */}
        <div className="flex h-[48vh] flex-col border-b border-white/10 bg-[#07080A] lg:h-full lg:w-[60%] lg:border-r lg:border-b-0">
          <div className="relative min-h-0 flex-1">
            <ZoomImageViewer
              src={activeImage?.url}
              alt={`${wood.name} ${activeImage?.label || ''}`}
              label={`${activeIndex + 1} / ${wood.images.length} · ${activeImage?.label || ''}`}
              filename={activeImage?.filename}
              canPrev={wood.images.length > 1}
              canNext={wood.images.length > 1}
              onPrev={() =>
                setActiveIndex((prev) =>
                  prev > 0 ? prev - 1 : wood.images.length - 1
                )
              }
              onNext={() =>
                setActiveIndex((prev) =>
                  prev < wood.images.length - 1 ? prev + 1 : 0
                )
              }
              className="h-full w-full"
            />
          </div>

          {/* Thumbnail Filmstrip */}
          <div className="border-t border-white/10 bg-[#0E1013] px-3 py-2.5">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {wood.images.map((img, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={img.relativePath}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    title={img.filename}
                    className={`group relative h-14 w-14 shrink-0 overflow-hidden rounded-md border transition sm:h-16 sm:w-16 ${
                      isActive
                        ? 'border-[#C89B6E] ring-1 ring-[#C89B6E]/60'
                        : 'border-white/10 opacity-65 hover:border-white/30 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.label}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute right-0.5 bottom-0.5 rounded bg-black/80 px-1 font-mono text-[10px] text-[#F5F5F4]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: Botanical Dossier & User Field Notes */}
        <div className="flex min-h-0 flex-1 flex-col bg-[#0E1014] lg:w-[40%]">
          {/* Sticky Top Bar */}
          <div className="flex items-start justify-between gap-3 border-b border-white/10 bg-[#14161A]/90 px-5 py-4 backdrop-blur-sm">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium ${
                    wood.category === '針葉樹'
                      ? 'border-[#7EA38C]/35 bg-[#7EA38C]/10 text-[#9CC0A9]'
                      : 'border-[#C89B6E]/35 bg-[#C89B6E]/10 text-[#DFBA92]'
                  }`}
                >
                  {wood.category}
                </span>
                {wood.poreType && (
                  <span className="inline-flex items-center rounded border border-white/12 bg-white/[0.04] px-2 py-0.5 text-[11px] text-[#D6D3D1]">
                    {wood.poreType}
                  </span>
                )}
                {wood.officialId && (
                  <span className="font-mono text-[11px] text-[#71717A]">
                    NO.{String(wood.officialId).padStart(2, '0')}
                  </span>
                )}
              </div>

              <h2 className="font-serif text-2xl font-semibold tracking-wide text-[#F5F5F4]">
                {wood.name}
                {wood.fullName && wood.fullName !== wood.name && (
                  <span className="ml-2 font-sans text-xs font-normal text-[#A8A29E]">
                    {wood.fullName.replace(wood.name, '').trim()}
                  </span>
                )}
              </h2>

              {wood.scientificName && (
                <p className="mt-0.5 font-serif text-sm italic text-[#C89B6E]/90">
                  {wood.scientificName}
                </p>
              )}
              {wood.englishName && (
                <p className="text-xs text-[#A8A29E]">{wood.englishName}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="關閉標本詳情"
              className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-[#A8A29E] transition hover:border-white/25 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {/* Botanical Metadata Grid */}
            <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-white/8 bg-[#14161A] p-3.5 text-xs">
              <div>
                <div className="text-[11px] text-[#71717A]">科名</div>
                <div className="mt-0.5 font-medium text-[#F5F5F4]">
                  {wood.family || '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#71717A]">產地</div>
                <div className="mt-0.5 font-medium text-[#F5F5F4]">
                  {wood.origin || '—'}
                </div>
              </div>
              <div className="col-span-2 border-t border-white/8 pt-2.5">
                <div className="text-[11px] text-[#71717A]">參考名稱／俗名別稱</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {wood.aliases.length > 0 ? (
                    wood.aliases.map((alias) => (
                      <span
                        key={alias}
                        className="rounded border border-white/10 bg-[#0B0C0E] px-2 py-0.5 text-[11px] text-[#D6D3D1]"
                      >
                        {alias}
                      </span>
                    ))
                  ) : (
                    <span className="text-[#71717A]">無另列別稱</span>
                  )}
                </div>
              </div>
              {wood.detailUrls.length > 0 && (
                <div className="col-span-2 border-t border-white/8 pt-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {wood.detailUrls.map((url, idx) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#C89B6E] transition hover:text-[#E5C19B] hover:underline"
                      >
                        <span>
                          國家林產技術平臺原文
                          {wood.detailUrls.length > 1 ? ` #${idx + 1}` : ''}
                        </span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Identification Traits */}
            <section className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#A8A29E] uppercase">
                <Sparkles className="h-3.5 w-3.5 text-[#C89B6E]" />
                <span>辨識重點與物理特性</span>
              </div>

              {traits.length > 0 ? (
                <div className="space-y-2">
                  {traits.map((t) => (
                    <div
                      key={t.label}
                      className="rounded-lg border border-white/8 bg-[#14161A] px-3.5 py-2.5"
                    >
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#DFBA92]">
                        <span>{t.icon}</span>
                        <span>{t.label}</span>
                      </div>
                      <p className="text-[13px] leading-relaxed text-[#E7E5E4]">
                        {t.value}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-white/12 bg-[#14161A]/60 p-3.5 text-xs leading-relaxed text-[#A8A29E]">
                  此樹種尚未建置詳細的色澤、氣味與手感辨識條目。你可以直接在下方「個人辨識筆記」即時補充，或於{' '}
                  <code className="rounded bg-black/50 px-1 py-0.5 font-mono text-[11px] text-[#DFBA92]">
                    src/data/woods-metadata.json
                  </code>{' '}
                  長期維護。
                </div>
              )}
            </section>

            {/* Official Technical Specs & Notes */}
            {(specEntries.length > 0 || wood.notes.length > 0) && (
              <section className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#A8A29E] uppercase">
                  <FileText className="h-3.5 w-3.5 text-[#7EA38C]" />
                  <span>官方物性規格與說明（woods-official-data）</span>
                </div>

                <div className="overflow-hidden rounded-lg border border-white/8 bg-[#14161A]">
                  {specEntries.length > 0 && (
                    <dl className="divide-y divide-white/6 text-xs">
                      {specEntries.map(([k, v]) => (
                        <div
                          key={k}
                          className="grid grid-cols-12 gap-2 px-3.5 py-2"
                        >
                          <dt className="col-span-5 text-[#A8A29E]">{k}</dt>
                          <dd className="col-span-7 font-mono text-[11px] leading-relaxed text-[#E7E5E4]">
                            {String(v)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {wood.notes.length > 0 && (
                    <div className="border-t border-white/8 bg-white/[0.02] px-3.5 py-2.5">
                      <div className="mb-1 text-[11px] text-[#71717A]">
                        官方備註說明
                      </div>
                      <ul className="space-y-1 text-xs leading-relaxed text-[#D6D3D1]">
                        {wood.notes.map((note, idx) => (
                          <li key={idx} className="flex gap-1.5">
                            <span className="text-[#7EA38C]">•</span>
                            <span>{note}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Editable LocalStorage Personal Notes */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium tracking-wider text-[#A8A29E]">
                  <StickyNote className="h-3.5 w-3.5 text-[#C89B6E]" />
                  <span>個人辨識筆記（自動存於本機）</span>
                </div>
                <div className="flex items-center gap-2">
                  {justSaved && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#7EA38C]">
                      <Check className="h-3 w-3" />
                      已儲存
                    </span>
                  )}
                  {noteDraft.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearNote}
                      title="清除筆記"
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[#71717A] transition hover:bg-white/5 hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      清除
                    </button>
                  )}
                </div>
              </div>
              <textarea
                value={noteDraft}
                onChange={(e) => handleNoteChange(e.target.value)}
                rows={4}
                placeholder={`記下你對「${wood.name}」的實木觀察：例如刨削手感、放大鏡下導管特徵、乾燥收縮或辨識口訣…`}
                className="w-full resize-y rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2.5 text-xs leading-relaxed text-[#F5F5F4] placeholder-[#52525B] outline-none transition focus:border-[#C89B6E]/60 focus:ring-1 focus:ring-[#C89B6E]/30"
              />
            </section>
          </div>

          {/* Bottom Action Bar */}
          <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#14161A] px-5 py-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onPrevWood}
                disabled={!hasPrevWood}
                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0B0C0E] px-2.5 py-1.5 text-xs text-[#D6D3D1] transition hover:border-white/25 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                上一種
              </button>
              <button
                type="button"
                onClick={onNextWood}
                disabled={!hasNextWood}
                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0B0C0E] px-2.5 py-1.5 text-xs text-[#D6D3D1] transition hover:border-white/25 hover:text-white disabled:opacity-30"
              >
                下一種
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onCompareWith(wood.name)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C89B6E]/45 bg-[#C89B6E]/15 px-3.5 py-1.5 text-xs font-medium text-[#EBD0B3] transition hover:border-[#C89B6E] hover:bg-[#C89B6E]/25"
            >
              <Columns2 className="h-3.5 w-3.5" />
              加入雙材對照
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
