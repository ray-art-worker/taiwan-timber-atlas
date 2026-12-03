import React, { useEffect, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Move,
} from 'lucide-react';

export default function ZoomImageViewer({
  src,
  alt,
  label,
  filename,
  canPrev = false,
  canNext = false,
  onPrev,
  onNext,
  externalScale = null,
  onScaleChange,
  compact = false,
  className = '',
}) {
  const containerRef = useRef(null);
  const [internalScale, setInternalScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, posX: 0, posY: 0 });

  const scale = externalScale !== null ? externalScale : internalScale;

  const setScale = (next) => {
    const clamped = Math.min(6, Math.max(1, Number(next.toFixed(2))));
    if (onScaleChange) {
      onScaleChange(clamped);
    } else {
      setInternalScale(clamped);
    }
    if (clamped === 1) {
      setPosition({ x: 0, y: 0 });
    }
  };

  // Reset pan (and internal zoom) when image changes
  useEffect(() => {
    setPosition({ x: 0, y: 0 });
    if (externalScale === null) {
      setInternalScale(1);
    }
  }, [src, externalScale]);

  // Reset pan if synced external scale drops back to 1
  useEffect(() => {
    if (scale <= 1) {
      setPosition({ x: 0, y: 0 });
    }
  }, [scale]);

  // Non-passive wheel listener for smooth zoom without scrolling page
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      const next = Math.min(6, Math.max(1, Number((scale * delta).toFixed(2))));
      if (onScaleChange) {
        onScaleChange(next);
      } else {
        setInternalScale(next);
      }
      if (next <= 1) {
        setPosition({ x: 0, y: 0 });
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [scale, onScaleChange]);

  const handlePointerDown = (e) => {
    if (scale <= 1) return;
    // Only primary mouse button or touch
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      posX: position.x,
      posY: position.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!isDragging || scale <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPosition({
      x: dragStartRef.current.posX + dx,
      y: dragStartRef.current.posY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleDoubleClick = () => {
    if (scale > 1.05) {
      setScale(1);
    } else {
      setScale(2.5);
    }
  };

  const handleReset = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      className={`group relative flex items-center justify-center overflow-hidden bg-[#07080A] select-none ${
        scale > 1
          ? isDragging
            ? 'cursor-grabbing'
            : 'cursor-grab'
          : 'cursor-zoom-in'
      } ${className}`}
    >
      {/* Subtle darkroom corner reticle accents */}
      <div className="pointer-events-none absolute inset-3 border border-white/[0.04]" />

      {/* Timber Photograph */}
      {src ? (
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
            transition: isDragging ? 'none' : 'transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1)',
          }}
          className="max-h-full max-w-full object-contain will-change-transform"
        />
      ) : (
        <div className="text-sm text-[#71717A]">無圖片資料</div>
      )}

      {/* Top Left Label Badge */}
      {(label || filename) && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded-md border border-white/10 bg-[#0B0C0E]/80 px-2.5 py-1 backdrop-blur-md">
          {label && (
            <span className="font-mono text-xs font-medium text-[#F5F5F4]">
              {label}
            </span>
          )}
          {filename && !compact && (
            <span className="hidden font-mono text-[11px] text-[#A8A29E] sm:inline">
              {filename}
            </span>
          )}
        </div>
      )}

      {/* Top Right Zoom Controls */}
      <div
        className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-md border border-white/10 bg-[#0B0C0E]/85 p-1 backdrop-blur-md"
        onPointerDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setScale(scale / 1.35)}
          disabled={scale <= 1}
          title="縮小"
          className="rounded p-1 text-[#A8A29E] transition hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-[11px] text-[#F5F5F4]">
          {Math.round(scale * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setScale(scale * 1.35)}
          disabled={scale >= 6}
          title="放大細看導管"
          className="rounded p-1 text-[#A8A29E] transition hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={scale === 1 && position.x === 0 && position.y === 0}
          title="重置視角"
          className="ml-0.5 rounded border-l border-white/10 p-1 pl-1.5 text-[#A8A29E] transition hover:bg-white/10 hover:text-white disabled:opacity-30"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Side Prev / Next Navigation Buttons */}
      {canPrev && onPrev && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onClick={onPrev}
          title="上一張附圖"
          className="absolute top-1/2 left-3 z-10 -translate-y-1/2 rounded-full border border-white/15 bg-[#0B0C0E]/75 p-2 text-[#F5F5F4] opacity-80 backdrop-blur-md transition hover:border-[#C89B6E]/60 hover:bg-[#14161A] hover:opacity-100"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}
      {canNext && onNext && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onClick={onNext}
          title="下一張附圖"
          className="absolute top-1/2 right-3 z-10 -translate-y-1/2 rounded-full border border-white/15 bg-[#0B0C0E]/75 p-2 text-[#F5F5F4] opacity-80 backdrop-blur-md transition hover:border-[#C89B6E]/60 hover:bg-[#14161A] hover:opacity-100"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      {/* Subtle Bottom Loupe Hint */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/10 bg-[#0B0C0E]/75 px-3 py-1 text-[11px] text-[#A8A29E] opacity-75 backdrop-blur-md transition group-hover:opacity-100">
        <Move className="h-3 w-3 text-[#C89B6E]" />
        <span>
          {scale > 1
            ? '拖曳平移檢視微細構造 · 雙擊還原'
            : '滾輪縮放或雙擊放大 · 細看導管與維管束'}
        </span>
      </div>
    </div>
  );
}
