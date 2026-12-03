import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Link2,
  Unlink2,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { COMPARE_PRESETS } from '../utils/woodData';
import ZoomImageViewer from './ZoomImageViewer';

function WoodSelect({ value, onChange, woods, label }) {
  const conifers = woods.filter((w) => w.category === '針葉樹');
  const broadleaves = woods.filter((w) => w.category === '闊葉樹');

  return (
    <div className="flex flex-1 flex-col gap-1">
      <span className="font-mono text-[10px] tracking-widest text-[#71717A] uppercase">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-white/12 bg-[#0B0C0E] px-3 py-2 font-serif text-sm font-medium text-[#F5F5F4] outline-none transition focus:border-[#C89B6E]/60"
      >
        <optgroup label="── 針葉樹 ──" className="bg-[#14161A] font-sans">
          {conifers.map((w) => (
            <option key={w.id} value={w.name} className="bg-[#14161A]">
              {w.name}（{w.family || w.category} · {w.imageCount}圖）
            </option>
          ))}
        </optgroup>
        <optgroup label="── 闊葉樹 ──" className="bg-[#14161A] font-sans">
          {broadleaves.map((w) => (
            <option key={w.id} value={w.name} className="bg-[#14161A]">
              {w.name}（{w.family || w.category} · {w.imageCount}圖）
            </option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}

function CompareSpecimenPane({
  sideLabel,
  wood,
  woods,
  onSelectWood,
  imageIndex,
  onSelectImageIndex,
  syncZoom,
  sharedScale,
  onSharedScaleChange,
}) {
  if (!wood) return null;
  const activeImage = wood.images[imageIndex] || wood.images[0];

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#14161A]">
      {/* Selector & Quick Header */}
      <div className="flex items-end justify-between gap-3 border-b border-white/8 bg-[#181B20] px-4 py-3">
        <WoodSelect
          label={sideLabel}
          value={wood.name}
          onChange={onSelectWood}
          woods={woods}
        />
        <div className="hidden text-right sm:block">
          <div className="flex items-center justify-end gap-1.5">
            <span
              className={`rounded border px-2 py-0.5 text-[10px] font-medium ${
                wood.category === '針葉樹'
                  ? 'border-[#7EA38C]/35 bg-[#7EA38C]/10 text-[#9CC0A9]'
                  : 'border-[#C89B6E]/35 bg-[#C89B6E]/10 text-[#DFBA92]'
              }`}
            >
              {wood.category}
            </span>
            {wood.poreType && (
              <span className="rounded border border-white/10 bg-[#0B0C0E] px-2 py-0.5 text-[10px] text-[#D6D3D1]">
                {wood.poreType}
              </span>
            )}
          </div>
          {wood.scientificName && (
            <p className="mt-1 font-serif text-[11px] italic text-[#A8A29E]">
              {wood.scientificName}
            </p>
          )}
        </div>
      </div>

      {/* Independent Zoom Viewer */}
      <div className="h-[340px] w-full bg-[#07080A] sm:h-[420px]">
        <ZoomImageViewer
          src={activeImage?.url}
          alt={`${wood.name} ${activeImage?.label || ''}`}
          label={`${wood.name} · ${imageIndex + 1}/${wood.images.length}`}
          filename={activeImage?.filename}
          canPrev={wood.images.length > 1}
          canNext={wood.images.length > 1}
          onPrev={() =>
            onSelectImageIndex((prev) =>
              prev > 0 ? prev - 1 : wood.images.length - 1
            )
          }
          onNext={() =>
            onSelectImageIndex((prev) =>
              prev < wood.images.length - 1 ? prev + 1 : 0
            )
          }
          externalScale={syncZoom ? sharedScale : null}
          onScaleChange={syncZoom ? onSharedScaleChange : undefined}
          compact
          className="h-full w-full"
        />
      </div>

      {/* Independent Thumbnail Strip */}
      <div className="border-t border-white/8 bg-[#0E1013] px-3 py-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#71717A]">
          <span>
            獨立切換附圖（共 <span className="font-mono text-[#D6D3D1]">{wood.images.length}</span> 張）
          </span>
          <span className="truncate font-mono text-[10px] text-[#A8A29E]">
            {activeImage?.filename}
          </span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {wood.images.map((img, idx) => {
            const active = idx === imageIndex;
            return (
              <button
                key={img.relativePath}
                type="button"
                onClick={() => onSelectImageIndex(idx)}
                title={img.filename}
                className={`relative h-13 w-13 shrink-0 overflow-hidden rounded border transition ${
                  active
                    ? 'border-[#C89B6E] ring-1 ring-[#C89B6E]/60'
                    : 'border-white/10 opacity-60 hover:border-white/30 hover:opacity-100'
                }`}
              >
                <img
                  src={img.url}
                  alt={img.label}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute right-0.5 bottom-0.5 rounded bg-black/80 px-1 font-mono text-[9px] text-white">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function CompareView({
  woods,
  userNotes,
  initialLeftName,
}) {
  const defaultLeft = useMemo(
    () =>
      woods.find((w) => w.name === initialLeftName)?.name ||
      woods.find((w) => w.name === '紅檜')?.name ||
      woods[0]?.name ||
      '',
    [woods, initialLeftName]
  );

  const defaultRight = useMemo(() => {
    if (defaultLeft === '紅檜' && woods.some((w) => w.name === '臺灣扁柏')) {
      return '臺灣扁柏';
    }
    if (defaultLeft === '臺灣扁柏' && woods.some((w) => w.name === '紅檜')) {
      return '紅檜';
    }
    return woods.find((w) => w.name !== defaultLeft)?.name || defaultLeft;
  }, [woods, defaultLeft]);

  const [leftName, setLeftName] = useState(defaultLeft);
  const [rightName, setRightName] = useState(defaultRight);
  const [leftImgIdx, setLeftImgIdx] = useState(0);
  const [rightImgIdx, setRightImgIdx] = useState(0);
  const [syncZoom, setSyncZoom] = useState(false);
  const [sharedScale, setSharedScale] = useState(1);

  useEffect(() => {
    if (initialLeftName && woods.some((w) => w.name === initialLeftName)) {
      setLeftName(initialLeftName);
      setLeftImgIdx(0);
      if (initialLeftName === rightName) {
        const alt = woods.find((w) => w.name !== initialLeftName)?.name;
        if (alt) {
          setRightName(alt);
          setRightImgIdx(0);
        }
      }
    }
  }, [initialLeftName, woods]);

  const leftWood = useMemo(
    () => woods.find((w) => w.name === leftName) || woods[0],
    [woods, leftName]
  );
  const rightWood = useMemo(
    () => woods.find((w) => w.name === rightName) || woods[1] || woods[0],
    [woods, rightName]
  );

  const availablePresets = useMemo(
    () =>
      COMPARE_PRESETS.filter(
        (p) =>
          woods.some((w) => w.name === p.left) &&
          woods.some((w) => w.name === p.right)
      ),
    [woods]
  );

  const handleSelectLeft = (name) => {
    setLeftName(name);
    setLeftImgIdx(0);
  };

  const handleSelectRight = (name) => {
    setRightName(name);
    setRightImgIdx(0);
  };

  const handleSwap = () => {
    setLeftName(rightName);
    setRightName(leftName);
    setLeftImgIdx(rightImgIdx);
    setRightImgIdx(leftImgIdx);
  };

  const applyPreset = (preset) => {
    setLeftName(preset.left);
    setRightName(preset.right);
    setLeftImgIdx(0);
    setRightImgIdx(0);
    setSharedScale(1);
  };

  // Build unified comparison rows including official specs & notes
  const comparisonRows = useMemo(() => {
    if (!leftWood || !rightWood) return [];

    const officialSpecKeys = Array.from(
      new Set([
        ...Object.keys(leftWood.specs || {}),
        ...Object.keys(rightWood.specs || {}),
      ])
    );

    const rows = [
      { label: '樹種分類', left: leftWood.category, right: rightWood.category },
      {
        label: '導管構造',
        left: leftWood.poreType || '未標註',
        right: rightWood.poreType || '未標註',
      },
      { label: '科名', left: leftWood.family || '—', right: rightWood.family || '—' },
      {
        label: '學名',
        left: leftWood.scientificName || '—',
        right: rightWood.scientificName || '—',
        italic: true,
      },
      {
        label: '英文名',
        left: leftWood.englishName || '—',
        right: rightWood.englishName || '—',
      },
      {
        label: '參考名稱／別稱',
        left: leftWood.aliases.join('、') || '—',
        right: rightWood.aliases.join('、') || '—',
      },
      { label: '產地', left: leftWood.origin || '—', right: rightWood.origin || '—' },
      { label: '🎨 色澤', left: leftWood.color || '—', right: rightWood.color || '—' },
      {
        label: '🌀 紋理與構造',
        left: leftWood.grain || '—',
        right: rightWood.grain || '—',
      },
      { label: '👃 氣味', left: leftWood.scent || '—', right: rightWood.scent || '—' },
      {
        label: '✋ 手感與質地',
        left: leftWood.texture || '—',
        right: rightWood.texture || '—',
      },
      {
        label: '🛡️ 物性與耐久',
        left: leftWood.properties || '—',
        right: rightWood.properties || '—',
      },
      { label: '🪵 主要用途', left: leftWood.uses || '—', right: rightWood.uses || '—' },
      ...officialSpecKeys.map((key) => ({
        label: `官方物性 · ${key}`,
        left: leftWood.specs?.[key] || '—',
        right: rightWood.specs?.[key] || '—',
        mono: true,
      })),
      {
        label: '官方說明（notes）',
        left: leftWood.notes?.join('；') || '—',
        right: rightWood.notes?.join('；') || '—',
      },
      {
        label: '個人辨識筆記',
        left: userNotes[leftWood.name]?.text?.trim() || '—',
        right: userNotes[rightWood.name]?.text?.trim() || '—',
      },
    ];

    return rows;
  }, [leftWood, rightWood, userNotes]);

  return (
    <div className="space-y-6">
      {/* Presets & Workbench Controls */}
      <div className="rounded-xl border border-white/8 bg-[#14161A]/90 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#A8A29E]">
              <Sparkles className="h-3.5 w-3.5 text-[#C89B6E]" />
              <span>常見易混淆樹種快速對照</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {availablePresets.map((preset) => {
                const isActive =
                  leftName === preset.left && rightName === preset.right;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    title={preset.hint}
                    className={`rounded-full border px-3 py-1 text-xs transition ${
                      isActive
                        ? 'border-[#C89B6E]/70 bg-[#C89B6E]/15 text-[#F3DEC7]'
                        : 'border-white/10 bg-[#0B0C0E] text-[#D6D3D1] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Workbench Action Buttons */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSyncZoom((prev) => {
                  const next = !prev;
                  if (next) setSharedScale(1);
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition ${
                syncZoom
                  ? 'border-[#C89B6E]/60 bg-[#C89B6E]/15 text-[#F3DEC7]'
                  : 'border-white/10 bg-[#0B0C0E] text-[#A8A29E] hover:border-white/25 hover:text-white'
              }`}
            >
              {syncZoom ? (
                <Link2 className="h-3.5 w-3.5" />
              ) : (
                <Unlink2 className="h-3.5 w-3.5" />
              )}
              <span>{syncZoom ? '同步縮放：開' : '同步縮放：關'}</span>
            </button>

            <button
              type="button"
              onClick={handleSwap}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0C0E] px-3 py-2 text-xs text-[#D6D3D1] transition hover:border-[#C89B6E]/50 hover:text-white"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#C89B6E]" />
              <span>左右互換</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dual Side-by-Side Photo Comparators */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CompareSpecimenPane
          sideLabel="SPECIMEN A · 左側標本"
          wood={leftWood}
          woods={woods}
          onSelectWood={handleSelectLeft}
          imageIndex={leftImgIdx}
          onSelectImageIndex={setLeftImgIdx}
          syncZoom={syncZoom}
          sharedScale={sharedScale}
          onSharedScaleChange={setSharedScale}
        />

        <CompareSpecimenPane
          sideLabel="SPECIMEN B · 右側標本"
          wood={rightWood}
          woods={woods}
          onSelectWood={handleSelectRight}
          imageIndex={rightImgIdx}
          onSelectImageIndex={setRightImgIdx}
          syncZoom={syncZoom}
          sharedScale={sharedScale}
          onSharedScaleChange={setSharedScale}
        />
      </div>

      {/* Side-by-Side Structured Comparison Table */}
      {leftWood && rightWood && (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#14161A]">
          <div className="grid grid-cols-12 border-b border-white/10 bg-[#181B20] px-4 py-3 text-xs font-medium">
            <div className="col-span-3 text-[#71717A] sm:col-span-2">對照項目</div>
            <div className="col-span-4 flex items-center gap-2 font-serif text-sm text-[#F5F5F4] sm:col-span-5">
              <span>{leftWood.name}</span>
              {leftWood.detailUrl && (
                <a
                  href={leftWood.detailUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="查看官方來源"
                  className="text-[#71717A] hover:text-[#C89B6E]"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <div className="col-span-5 flex items-center gap-2 font-serif text-sm text-[#F5F5F4]">
              <span>{rightWood.name}</span>
              {rightWood.detailUrl && (
                <a
                  href={rightWood.detailUrl}
                  target="_blank"
                  rel="noreferrer"
                  title="查看官方來源"
                  className="text-[#71717A] hover:text-[#C89B6E]"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="divide-y divide-white/6">
            {comparisonRows.map((row) => {
              const differs =
                row.left !== row.right &&
                row.left !== '—' &&
                row.right !== '—';
              return (
                <div
                  key={row.label}
                  className={`grid grid-cols-12 gap-3 px-4 py-3 text-xs transition hover:bg-white/[0.02] ${
                    differs ? 'bg-[#C89B6E]/[0.025]' : ''
                  }`}
                >
                  <div className="col-span-3 flex flex-col justify-start gap-1 text-[#A8A29E] sm:col-span-2">
                    <span className="font-medium">{row.label}</span>
                    {differs && (
                      <span className="w-fit rounded bg-[#C89B6E]/15 px-1.5 py-0.5 text-[9px] text-[#DFBA92]">
                        差異項
                      </span>
                    )}
                  </div>
                  <div
                    className={`col-span-4 leading-relaxed text-[#E7E5E4] sm:col-span-5 ${
                      row.italic ? 'font-serif italic text-[#DFBA92]' : ''
                    } ${row.mono ? 'font-mono text-[11px]' : ''}`}
                  >
                    {row.left}
                  </div>
                  <div
                    className={`col-span-5 leading-relaxed text-[#E7E5E4] ${
                      row.italic ? 'font-serif italic text-[#DFBA92]' : ''
                    } ${row.mono ? 'font-mono text-[11px]' : ''}`}
                  >
                    {row.right}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
