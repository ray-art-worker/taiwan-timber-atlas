import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RotateCw,
  Shuffle,
  CheckCircle2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Type,
  RotateCcw,
  Keyboard,
} from 'lucide-react';

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function FlashcardsView({
  woods,
  progress,
  onSetCardStatus,
  onResetProgress,
  userNotes,
}) {
  const [quizMode, setQuizMode] = useState('image-to-name'); // 'image-to-name' | 'name-to-traits'
  const [photoPoolMode, setPhotoPoolMode] = useState('cover'); // 'cover' | 'random'
  const [categoryFilter, setCategoryFilter] = useState('全部');
  const [statusFilter, setStatusFilter] = useState('全部'); // '全部' | 'review' | 'mastered'
  const [deckOrder, setDeckOrder] = useState(() => woods.map((w) => w.id));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [randomSeed, setRandomSeed] = useState(1);
  const [backPreviewIdx, setBackPreviewIdx] = useState(0);

  // Sync deckOrder if woods list changes
  useEffect(() => {
    setDeckOrder((prev) => {
      const existing = new Set(prev);
      const allIds = woods.map((w) => w.id);
      const kept = prev.filter((id) => allIds.includes(id));
      const added = allIds.filter((id) => !existing.has(id));
      return [...kept, ...added];
    });
  }, [woods]);

  const woodById = useMemo(
    () => new Map(woods.map((w) => [w.id, w])),
    [woods]
  );

  const deck = useMemo(() => {
    return deckOrder
      .map((id) => woodById.get(id))
      .filter(Boolean)
      .filter((w) => {
        if (categoryFilter !== '全部' && w.category !== categoryFilter) {
          return false;
        }
        const st = progress[w.name] || 'review';
        if (statusFilter === 'mastered' && st !== 'mastered') return false;
        if (statusFilter === 'review' && st === 'mastered') return false;
        return true;
      });
  }, [deckOrder, woodById, categoryFilter, statusFilter, progress]);

  // Keep currentIndex in bounds
  useEffect(() => {
    if (deck.length === 0) {
      setCurrentIndex(0);
    } else if (currentIndex >= deck.length) {
      setCurrentIndex(deck.length - 1);
    }
  }, [deck.length, currentIndex]);

  const currentWood = deck[currentIndex] || null;

  // Deterministic-per-draw photo selection for "random all attached photos" mode
  const quizPhotoIndex = useMemo(() => {
    if (!currentWood || currentWood.images.length <= 1) return 0;
    if (photoPoolMode === 'cover') return 0;
    const hash =
      currentWood.name
        .split('')
        .reduce((acc, ch) => acc + ch.charCodeAt(0), 0) +
      randomSeed * 31 +
      currentIndex * 17;
    return Math.abs(hash) % currentWood.images.length;
  }, [currentWood, photoPoolMode, randomSeed, currentIndex]);

  // Reset card-local preview state on card switch
  useEffect(() => {
    setBackPreviewIdx(quizPhotoIndex);
    setShowHint(false);
  }, [currentWood?.id, quizPhotoIndex]);

  const goNext = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % deck.length);
  }, [deck.length]);

  const goPrev = useCallback(() => {
    if (deck.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : deck.length - 1));
  }, [deck.length]);

  const handleShuffle = () => {
    setIsFlipped(false);
    setDeckOrder((prev) => shuffleArray(prev));
    setRandomSeed((s) => s + 1);
    setCurrentIndex(0);
  };

  // Keyboard shortcuts: Space to flip, Left/Right to switch, 1=review, 2=mastered
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (currentWood) setIsFlipped((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === '1' && currentWood) {
        onSetCardStatus(currentWood.name, 'review');
      } else if (e.key === '2' && currentWood) {
        onSetCardStatus(currentWood.name, 'mastered');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentWood, goNext, goPrev, onSetCardStatus]);

  const masteredCount = useMemo(
    () => woods.filter((w) => progress[w.name] === 'mastered').length,
    [woods, progress]
  );
  const masteryPct =
    woods.length > 0 ? Math.round((masteredCount / woods.length) * 100) : 0;

  const currentStatus = currentWood
    ? progress[currentWood.name] || 'review'
    : 'review';
  const frontImage = currentWood
    ? currentWood.images[quizPhotoIndex] || currentWood.images[0]
    : null;
  const backImage = currentWood
    ? currentWood.images[backPreviewIdx] || currentWood.images[0]
    : null;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Mode & Filter Control Panel */}
      <div className="rounded-xl border border-white/8 bg-[#14161A]/90 p-4 space-y-3.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Mode Switcher */}
          <div className="inline-flex rounded-lg border border-white/10 bg-[#0B0C0E] p-1">
            <button
              type="button"
              onClick={() => {
                setQuizMode('image-to-name');
                setIsFlipped(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                quizMode === 'image-to-name'
                  ? 'bg-[#C89B6E]/20 text-[#F3DEC7] ring-1 ring-[#C89B6E]/50'
                  : 'text-[#A8A29E] hover:text-white'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              看圖猜樹種
            </button>
            <button
              type="button"
              onClick={() => {
                setQuizMode('name-to-traits');
                setIsFlipped(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition ${
                quizMode === 'name-to-traits'
                  ? 'bg-[#C89B6E]/20 text-[#F3DEC7] ring-1 ring-[#C89B6E]/50'
                  : 'text-[#A8A29E] hover:text-white'
              }`}
            >
              <Type className="h-3.5 w-3.5" />
              看樹種答特性
            </button>
          </div>

          {/* Photo Pool Toggle (for Visual ID mode) */}
          {quizMode === 'image-to-name' && (
            <div className="inline-flex rounded-lg border border-white/10 bg-[#0B0C0E] p-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setPhotoPoolMode('cover');
                  setIsFlipped(false);
                }}
                className={`rounded-md px-2.5 py-1 transition ${
                  photoPoolMode === 'cover'
                    ? 'bg-[#1F232A] text-[#F5F5F4]'
                    : 'text-[#A8A29E] hover:text-white'
                }`}
              >
                僅考第 1 張外觀照
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhotoPoolMode('random');
                  setRandomSeed((s) => s + 1);
                  setIsFlipped(false);
                }}
                className={`rounded-md px-2.5 py-1 transition ${
                  photoPoolMode === 'random'
                    ? 'bg-[#1F232A] text-[#F5F5F4]'
                    : 'text-[#A8A29E] hover:text-white'
                }`}
              >
                隨機抽考所有附圖
              </button>
            </div>
          )}
        </div>

        {/* Filters + Mastery Progress Bar */}
        <div className="flex flex-col gap-3 border-t border-white/6 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {/* Category filter */}
            <div className="inline-flex rounded-md border border-white/10 bg-[#0B0C0E] p-0.5 text-[11px]">
              {['全部', '針葉樹', '闊葉樹'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    setCurrentIndex(0);
                    setIsFlipped(false);
                  }}
                  className={`rounded px-2.5 py-1 transition ${
                    categoryFilter === cat
                      ? 'bg-white/10 text-white'
                      : 'text-[#A8A29E] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Study Status filter */}
            <div className="inline-flex rounded-md border border-white/10 bg-[#0B0C0E] p-0.5 text-[11px]">
              {[
                { key: '全部', label: '全部題目' },
                { key: 'review', label: '待複習' },
                { key: 'mastered', label: '已熟記' },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st.key);
                    setCurrentIndex(0);
                    setIsFlipped(false);
                  }}
                  className={`rounded px-2.5 py-1 transition ${
                    statusFilter === st.key
                      ? 'bg-[#C89B6E]/20 text-[#F3DEC7]'
                      : 'text-[#A8A29E] hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0B0C0E] px-2.5 py-1.5 text-[11px] text-[#D6D3D1] transition hover:border-[#C89B6E]/50 hover:text-white"
            >
              <Shuffle className="h-3 w-3 text-[#C89B6E]" />
              洗牌
            </button>
          </div>

          {/* Mastery meter */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#A8A29E]">熟記進度</span>
              <span className="font-mono font-medium text-[#9CC0A9]">
                {masteredCount} / {woods.length} ({masteryPct}%)
              </span>
            </div>
            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#7EA38C] transition-all duration-300"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
            {masteredCount > 0 && (
              <button
                type="button"
                onClick={onResetProgress}
                title="重置全部熟記進度"
                className="rounded p-1 text-[#71717A] transition hover:bg-white/5 hover:text-red-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main 3D Flashcard Stage */}
      {!currentWood ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-[#14161A]/50 py-24 text-center">
          <p className="font-serif text-xl text-[#F5F5F4]">
            {statusFilter === 'review'
              ? '太棒了！目前篩選範圍內的樹種皆已熟記'
              : '目前篩選條件下尚無卡片'}
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('全部');
              setStatusFilter('全部');
            }}
            className="mt-4 rounded-lg border border-[#C89B6E]/50 bg-[#C89B6E]/15 px-4 py-2 text-xs text-[#F3DEC7] transition hover:bg-[#C89B6E]/25"
          >
            顯示全部題目
          </button>
        </div>
      ) : (
        <>
          {/* Progress header above card */}
          <div className="flex items-center justify-between px-1 text-xs text-[#A8A29E]">
            <span className="font-mono">
              CARD <strong className="text-[#F5F5F4]">{currentIndex + 1}</strong> / {deck.length}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] ${
                currentStatus === 'mastered'
                  ? 'border-[#7EA38C]/40 bg-[#7EA38C]/10 text-[#9CC0A9]'
                  : 'border-white/10 bg-white/[0.03] text-[#A8A29E]'
              }`}
            >
              {currentStatus === 'mastered' ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  已熟記
                </>
              ) : (
                <>
                  <Bookmark className="h-3 w-3" />
                  待複習
                </>
              )}
            </span>
          </div>

          {/* 3D Flip Container */}
          <div className="perspective-1600 relative h-[540px] w-full sm:h-[560px]">
            <div
              className={`transform-style-3d relative h-full w-full transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* ================= FRONT FACE ================= */}
              <div
                onClick={() => setIsFlipped(true)}
                className="backface-hidden absolute inset-0 flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#14161A] shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
              >
                {quizMode === 'image-to-name' ? (
                  <>
                    {/* Full-bleed specimen photograph */}
                    <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#07080A] p-4">
                      {frontImage && (
                        <img
                          src={frontImage.url}
                          alt="猜猜看這是哪一種臺灣國產材"
                          className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
                        />
                      )}

                      {/* Top Left Mode Pill */}
                      <div className="absolute top-4 left-4 flex items-center gap-2">
                        <span className="rounded-md border border-white/12 bg-[#0B0C0E]/80 px-2.5 py-1 font-mono text-[11px] text-[#E7E5E4] backdrop-blur-md">
                          附圖 #{quizPhotoIndex + 1} / {currentWood.imageCount}
                        </span>
                        {photoPoolMode === 'random' && (
                          <span className="rounded-md border border-[#C89B6E]/35 bg-[#C89B6E]/10 px-2 py-1 text-[10px] text-[#DFBA92] backdrop-blur-md">
                            全附圖隨機抽考
                          </span>
                        )}
                      </div>

                      {/* Optional Hint Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowHint((h) => !h);
                        }}
                        className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-md border border-white/12 bg-[#0B0C0E]/80 px-2.5 py-1 text-[11px] text-[#A8A29E] backdrop-blur-md transition hover:border-white/25 hover:text-white"
                      >
                        {showHint ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                        <span>{showHint ? '隱藏提示' : '分類提示'}</span>
                      </button>

                      {showHint && (
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-[#C89B6E]/40 bg-[#0B0C0E]/90 px-4 py-1.5 text-xs text-[#F3DEC7] backdrop-blur-md">
                          提示：{currentWood.category}
                          {currentWood.family ? ` · ${currentWood.family}` : ''}
                          {currentWood.poreType ? ` · ${currentWood.poreType}` : ''}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-white/8 bg-[#14161A] px-5 py-3.5 text-xs text-[#A8A29E]">
                      <span>觀察木理、色澤、年輪與導管構造，這是哪一種國產材？</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#C89B6E]">
                        <RotateCw className="h-3.5 w-3.5" />
                        點擊或按 Space 翻看解答
                      </span>
                    </div>
                  </>
                ) : (
                  /* Name -> Traits Front Face */
                  <div className="relative flex h-full flex-col items-center justify-center bg-gradient-to-b from-[#14161A] to-[#0D0F12] px-8 text-center">
                    <div className="mb-4 flex items-center gap-2">
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-medium ${
                          currentWood.category === '針葉樹'
                            ? 'border-[#7EA38C]/40 bg-[#7EA38C]/10 text-[#9CC0A9]'
                            : 'border-[#C89B6E]/40 bg-[#C89B6E]/10 text-[#DFBA92]'
                        }`}
                      >
                        {currentWood.category}
                      </span>
                      {currentWood.family && (
                        <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-0.5 text-xs text-[#D6D3D1]">
                          {currentWood.family}
                        </span>
                      )}
                      {currentWood.poreType && (
                        <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-0.5 text-xs text-[#D6D3D1]">
                          {currentWood.poreType}
                        </span>
                      )}
                    </div>

                    <h2 className="font-serif text-4xl font-semibold tracking-wider text-[#F5F5F4] sm:text-5xl">
                      {currentWood.name}
                    </h2>

                    {currentWood.scientificName && (
                      <p className="mt-3 font-serif text-base italic text-[#C89B6E]/90">
                        {currentWood.scientificName}
                      </p>
                    )}

                    {currentWood.englishName && (
                      <p className="mt-1 text-xs text-[#A8A29E]">
                        {currentWood.englishName}
                      </p>
                    )}

                    <div className="mt-10 grid max-w-md grid-cols-2 gap-2.5 text-xs text-[#71717A] sm:grid-cols-4">
                      <div className="rounded-lg border border-white/8 bg-[#0B0C0E]/70 px-3 py-2">
                        🎨 色澤
                      </div>
                      <div className="rounded-lg border border-white/8 bg-[#0B0C0E]/70 px-3 py-2">
                        🌀 紋理
                      </div>
                      <div className="rounded-lg border border-white/8 bg-[#0B0C0E]/70 px-3 py-2">
                        👃 氣味
                      </div>
                      <div className="rounded-lg border border-white/8 bg-[#0B0C0E]/70 px-3 py-2">
                        🛡️ 特性
                      </div>
                    </div>

                    <p className="mt-8 inline-flex items-center gap-1.5 text-xs text-[#C89B6E]">
                      <RotateCw className="h-3.5 w-3.5" />
                      在心中回想上述辨識重點，點擊卡片或按 Space 核對答案
                    </p>
                  </div>
                )}
              </div>

              {/* ================= BACK FACE ================= */}
              <div
                onClick={() => setIsFlipped(false)}
                className="backface-hidden rotate-y-180 absolute inset-0 flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#C89B6E]/35 bg-[#121418] shadow-[0_24px_64px_rgba(0,0,0,0.7)]"
              >
                {/* Back Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#181B20] px-5 py-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-2xl font-semibold text-[#F5F5F4]">
                        {currentWood.name}
                      </h3>
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                          currentWood.category === '針葉樹'
                            ? 'border-[#7EA38C]/35 bg-[#7EA38C]/10 text-[#9CC0A9]'
                            : 'border-[#C89B6E]/35 bg-[#C89B6E]/10 text-[#DFBA92]'
                        }`}
                      >
                        {currentWood.category}
                      </span>
                      {currentWood.poreType && (
                        <span className="rounded border border-white/10 bg-[#0B0C0E] px-2 py-0.5 text-[11px] text-[#D6D3D1]">
                          {currentWood.poreType}
                        </span>
                      )}
                      {currentWood.family && (
                        <span className="text-xs text-[#A8A29E]">
                          {currentWood.family}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-serif text-xs italic text-[#C89B6E]/90">
                      {currentWood.scientificName}
                      {currentWood.englishName ? ` · ${currentWood.englishName}` : ''}
                    </p>
                  </div>

                  <span className="text-[11px] text-[#71717A]">
                    點擊空白處或 Space 翻回正面
                  </span>
                </div>

                {/* Back Body: Two columns (Traits + Real Photo Preview & Thumbnails) */}
                <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12 md:overflow-hidden">
                  {/* Left: Icon-led Traits & Official Facts */}
                  <div className="space-y-3 overflow-y-auto p-5 md:col-span-7 md:border-r md:border-white/8">
                    {/* Official Metadata Row */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-white/8 bg-[#0B0C0E]/70 px-3 py-2 text-xs text-[#A8A29E]">
                      {currentWood.origin && (
                        <span>
                          產地：<strong className="text-[#E7E5E4]">{currentWood.origin}</strong>
                        </span>
                      )}
                      {currentWood.aliases.length > 0 && (
                        <span>
                          別稱：
                          <strong className="text-[#E7E5E4]">
                            {currentWood.aliases.slice(0, 5).join('、')}
                          </strong>
                        </span>
                      )}
                    </div>

                    {/* 4 Core Iconized Traits */}
                    <div className="space-y-2 text-xs">
                      <div className="rounded-lg border border-white/8 bg-[#181B20]/70 px-3 py-2">
                        <span className="font-medium text-[#DFBA92]">🎨 色澤：</span>
                        <span className="leading-relaxed text-[#E7E5E4]">
                          {currentWood.color || '尚未建置（可於圖鑑詳情筆記欄補充）'}
                        </span>
                      </div>
                      <div className="rounded-lg border border-white/8 bg-[#181B20]/70 px-3 py-2">
                        <span className="font-medium text-[#DFBA92]">🌀 紋理：</span>
                        <span className="leading-relaxed text-[#E7E5E4]">
                          {currentWood.grain || '尚未建置'}
                        </span>
                      </div>
                      <div className="rounded-lg border border-white/8 bg-[#181B20]/70 px-3 py-2">
                        <span className="font-medium text-[#DFBA92]">👃 氣味：</span>
                        <span className="leading-relaxed text-[#E7E5E4]">
                          {currentWood.scent || '尚未建置'}
                        </span>
                      </div>
                      <div className="rounded-lg border border-white/8 bg-[#181B20]/70 px-3 py-2">
                        <span className="font-medium text-[#DFBA92]">🛡️ 特性與用途：</span>
                        <span className="leading-relaxed text-[#E7E5E4]">
                          {[currentWood.texture, currentWood.properties, currentWood.uses]
                            .filter(Boolean)
                            .join(' ') || '尚未建置'}
                        </span>
                      </div>
                    </div>

                    {/* Official Notes / Specs & User Personal Note */}
                    {(currentWood.notes.length > 0 ||
                      Object.keys(currentWood.specs || {}).length > 0) && (
                      <div className="space-y-1.5 rounded-lg border border-white/8 bg-[#0B0C0E]/60 px-3 py-2 text-[11px] text-[#A8A29E]">
                        {currentWood.notes.length > 0 && (
                          <div>
                            <span className="text-[#7EA38C]">官方說明：</span>
                            {currentWood.notes.join('；')}
                          </div>
                        )}
                        {Object.entries(currentWood.specs || {}).map(([k, v]) => (
                          <div key={k} className="leading-relaxed">
                            <span className="text-[#71717A]">{k}：</span>
                            <span className="font-mono text-[10px] text-[#D6D3D1]">
                              {String(v)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {userNotes[currentWood.name]?.text?.trim() && (
                      <div className="rounded-lg border border-[#C89B6E]/30 bg-[#C89B6E]/8 px-3 py-2 text-xs text-[#F3DEC7]">
                        <span className="font-medium">📝 個人筆記：</span>
                        {userNotes[currentWood.name].text}
                      </div>
                    )}
                  </div>

                  {/* Right: Photo Comparison + Full Attached Thumbnails */}
                  <div
                    className="flex min-h-0 flex-col bg-[#08090B] p-4 md:col-span-5 md:h-full"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg border border-white/8 bg-[#050608] p-2">
                      {backImage && (
                        <img
                          src={backImage.url}
                          alt={`${currentWood.name} ${backImage.label}`}
                          className="h-full w-full object-contain"
                        />
                      )}
                      <span className="absolute bottom-2 left-2 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] text-[#E7E5E4]">
                        {backImage?.label}
                      </span>
                    </div>

                    <div className="mt-2.5 shrink-0">
                      <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#71717A]">
                        <span>完整附圖縮圖（點擊預覽）</span>
                        <span className="font-mono">{currentWood.imageCount} 張</span>
                      </div>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {currentWood.images.map((img, idx) => (
                          <button
                            key={img.relativePath}
                            type="button"
                            onClick={() => setBackPreviewIdx(idx)}
                            className={`relative h-12 w-12 shrink-0 overflow-hidden rounded border transition ${
                              idx === backPreviewIdx
                                ? 'border-[#C89B6E] ring-1 ring-[#C89B6E]/60'
                                : 'border-white/10 opacity-60 hover:opacity-100'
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
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Deck Navigation & Mastery Controls */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#14161A] px-4 py-3 sm:flex-row">
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0C0E] px-4 py-2 text-xs text-[#D6D3D1] transition hover:border-white/25 hover:text-white sm:w-auto"
            >
              <ChevronLeft className="h-4 w-4" />
              上一題
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onSetCardStatus(currentWood.name, 'review')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs transition ${
                  currentStatus !== 'mastered'
                    ? 'border-[#C89B6E]/60 bg-[#C89B6E]/15 text-[#F3DEC7]'
                    : 'border-white/10 bg-[#0B0C0E] text-[#A8A29E] hover:border-white/25 hover:text-white'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                標記待複習
              </button>

              <button
                type="button"
                onClick={() => setIsFlipped((f) => !f)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/15"
              >
                <RotateCw className="h-3.5 w-3.5" />
                {isFlipped ? '翻回正面' : '翻看答案'}
              </button>

              <button
                type="button"
                onClick={() => onSetCardStatus(currentWood.name, 'mastered')}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs transition ${
                  currentStatus === 'mastered'
                    ? 'border-[#7EA38C]/60 bg-[#7EA38C]/20 text-[#B8D8C3]'
                    : 'border-white/10 bg-[#0B0C0E] text-[#A8A29E] hover:border-[#7EA38C]/40 hover:text-[#B8D8C3]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                標記已熟記
              </button>
            </div>

            <button
              type="button"
              onClick={goNext}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0C0E] px-4 py-2 text-xs text-[#D6D3D1] transition hover:border-white/25 hover:text-white sm:w-auto"
            >
              下一題
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Discreet Keyboard Shortcut Legend */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] text-[#71717A]">
            <span className="inline-flex items-center gap-1">
              <Keyboard className="h-3.5 w-3.5 text-[#A8A29E]" />
              快捷鍵：
            </span>
            <span>
              <kbd className="rounded border border-white/15 bg-[#14161A] px-1.5 py-0.5 font-mono text-[10px] text-[#D6D3D1]">
                Space
              </kbd>{' '}
              翻面
            </span>
            <span>
              <kbd className="rounded border border-white/15 bg-[#14161A] px-1.5 py-0.5 font-mono text-[10px] text-[#D6D3D1]">
                ←
              </kbd>{' '}
              <kbd className="rounded border border-white/15 bg-[#14161A] px-1.5 py-0.5 font-mono text-[10px] text-[#D6D3D1]">
                →
              </kbd>{' '}
              切換題目
            </span>
            <span>
              <kbd className="rounded border border-white/15 bg-[#14161A] px-1.5 py-0.5 font-mono text-[10px] text-[#D6D3D1]">
                1
              </kbd>{' '}
              待複習
            </span>
            <span>
              <kbd className="rounded border border-white/15 bg-[#14161A] px-1.5 py-0.5 font-mono text-[10px] text-[#D6D3D1]">
                2
              </kbd>{' '}
              已熟記
            </span>
          </div>
        </>
      )}
    </div>
  );
}
