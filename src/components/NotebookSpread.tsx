import React, { useRef, useState } from 'react';
import { Upload, Plus, Trash2 } from 'lucide-react';
import type {
  CanvasBlock as CanvasBlockType,
  CoverPresetId,
  DiaryEntry,
  MoodId,
  TransitionMode,
} from '../types/diary';
import { buildPageBackgroundCss, getCoverPreset, getFontFamily } from '../data/themes';
import { MOOD_LIST } from '../data/icons';
import { MoodIcon } from './MoodIcon';
import { CanvasBlock } from './CanvasBlock';

interface NotebookSpreadProps {
  entry: DiaryEntry;
  coverPresetId: CoverPresetId;
  pageIndex: number;
  totalPages: number;
  selectedBlockId: string | null;
  transitionMode: TransitionMode;
  navDirection: 'next' | 'prev' | null;
  navKey: number;
  turningLeafBg?: string;
  captureRef?: React.RefObject<HTMLDivElement | null>;
  isExporting?: boolean;
  isLoadingPage?: boolean;
  loadingDateLabel?: string;
  onSelectPage: (index: number) => void;
  onAddPage: () => void;
  onDeletePage: (index: number) => void;
  onSelectBlock: (id: string | null) => void;
  onUpdateEntry: (updater: (prev: DiaryEntry) => DiaryEntry) => void;
  onDropFiles: (files: FileList) => void;
  onOpenCropPhoto: (blockId: string) => void;
}

function formatReadableDate(dateStr: string): { weekday: string; full: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'long' }),
    full: dt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
  };
}

export const NotebookSpread: React.FC<NotebookSpreadProps> = ({
  entry,
  coverPresetId,
  pageIndex,
  totalPages,
  selectedBlockId,
  transitionMode,
  navDirection,
  navKey,
  turningLeafBg,
  captureRef,
  isExporting,
  isLoadingPage,
  loadingDateLabel,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onSelectBlock,
  onUpdateEntry,
  onDropFiles,
  onOpenCropPhoto,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const { weekday, full } = formatReadableDate(entry.date);
  const bgCss = buildPageBackgroundCss(entry.style);
  const cover = getCoverPreset(coverPresetId);
  const isDark = entry.style.isDark;

  const patternClass = (() => {
    switch (entry.style.pattern) {
      case 'dot':
        return isDark ? 'pattern-dot-dark' : 'pattern-dot';
      case 'grid':
        return isDark ? 'pattern-grid-dark' : 'pattern-grid';
      case 'lined':
        return isDark ? 'pattern-lined-dark' : 'pattern-lined';
      case 'watercolor':
        return 'pattern-watercolor';
      case 'clouds':
        return 'pattern-clouds';
      case 'stars':
        return 'pattern-stars';
      default:
        return '';
    }
  })();

  const animClass =
    transitionMode === 'scrl-slide'
      ? navDirection === 'next'
        ? 'anim-scrl-next'
        : navDirection === 'prev'
        ? 'anim-scrl-prev'
        : ''
      : navDirection
      ? 'anim-spread-reveal'
      : '';

  const updateBlock = (updated: CanvasBlockType) => {
    onUpdateEntry((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === updated.id ? updated : b)),
    }));
  };

  const deleteBlock = (id: string) => {
    onUpdateEntry((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== id),
    }));
    if (selectedBlockId === id) onSelectBlock(null);
  };

  const changeLayer = (id: string, dir: 'front' | 'back') => {
    onUpdateEntry((prev) => {
      const zValues = prev.blocks.map((b) => b.zIndex);
      const maxZ = Math.max(1, ...zValues);
      const minZ = Math.min(1, ...zValues);
      return {
        ...prev,
        blocks: prev.blocks.map((b) =>
          b.id === id ? { ...b, zIndex: dir === 'front' ? maxZ + 1 : Math.max(1, minZ - 1) } : b
        ),
      };
    });
  };

  const setMood = (mood: MoodId) => {
    onUpdateEntry((prev) => ({
      ...prev,
      mood: prev.mood === mood ? null : mood,
    }));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files?.length) {
      onDropFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      className="relative w-full max-w-[1180px] mx-auto p-2 sm:p-2.5 rounded-[22px] shadow-[0_24px_56px_rgba(24,18,22,0.18)] transition-all duration-500"
      style={{
        perspective: '2200px',
        background: cover.background,
        border: `1px solid ${cover.spineColor}`,
      }}
    >
      <div
        ref={captureRef}
        key={navKey}
        data-exporting={isExporting ? 'true' : undefined}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative w-full rounded-2xl overflow-hidden border transition-all duration-500 ${
          isDark ? 'border-white/15' : 'border-black/8'
        } ${animClass}`}
        style={{
          background: bgCss,
          color: entry.style.defaultTextColor,
          boxShadow:
            transitionMode === 'page-turn'
              ? isDark
                ? '-3px 0 0 rgba(255,255,255,0.08), 3px 0 0 rgba(255,255,255,0.08), 0 8px 24px rgba(0,0,0,0.3)'
                : '-3px 0 0 rgba(255,255,255,0.85), -4px 0 0 rgba(0,0,0,0.06), 3px 0 0 rgba(255,255,255,0.85), 4px 0 0 rgba(0,0,0,0.06), 0 8px 22px rgba(28,22,26,0.1)'
              : '0 8px 22px rgba(28,22,26,0.1)',
        }}
      >
        {/* Realistic 3D Turning Page Leaf Overlay (Page Turn mode) */}
        {transitionMode === 'page-turn' && navDirection && (
          <div
            key={`leaf-${navKey}`}
            className={navDirection === 'next' ? 'turning-leaf-next' : 'turning-leaf-prev'}
            style={{
              background: turningLeafBg || bgCss,
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  navDirection === 'next'
                    ? 'linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.28) 28%, rgba(0,0,0,0.06) 100%)'
                    : 'linear-gradient(270deg, rgba(0,0,0,0.14) 0%, rgba(255,255,255,0.28) 28%, rgba(0,0,0,0.06) 100%)',
              }}
            />
          </div>
        )}
      {/* Subtle Paper Pattern Layer */}
      <div className={`pointer-events-none absolute inset-0 ${patternClass}`} />

      {/* Center Notebook Binding Crease (visible in physical page-turn mode) */}
      {transitionMode === 'page-turn' && (
        <div className="pointer-events-none hidden md:block absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 notebook-spine z-20" />
      )}

      {/* Top Spread Header: Date, Editable Title & 4 Simple Mood Icons */}
      <div
        className={`relative z-30 flex flex-wrap items-center justify-between gap-3 px-6 sm:px-8 pt-5 pb-3 border-b ${
          isDark ? 'border-white/10' : 'border-black/8'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-[0.18em] opacity-65 font-medium">
            {weekday} · {full}
            {totalPages > 1 ? ` · Page ${pageIndex + 1} of ${totalPages}` : ''}
          </div>
          <input
            type="text"
            value={entry.title}
            onChange={(e) => onUpdateEntry((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Give today's page a little title..."
            style={{ fontFamily: getFontFamily(entry.style.defaultFontId) }}
            className="w-full bg-transparent border-0 outline-none text-2xl sm:text-3xl font-semibold tracking-tight placeholder:opacity-35 mt-0.5"
          />
        </div>

        {/* 4-Level Simple Mood Picker */}
        <div
          className={`flex items-center gap-1 rounded-full px-2 py-1 border ${
            isDark ? 'border-white/15 bg-black/20' : 'border-black/10 bg-white/45'
          } backdrop-blur-sm`}
        >
          {MOOD_LIST.map((m) => {
            const active = entry.mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMood(m.id)}
                title={m.label}
                className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-all cursor-pointer ${
                  active ? 'scale-105 font-medium shadow-sm' : 'opacity-55 hover:opacity-95'
                }`}
                style={{
                  backgroundColor: active ? m.bgTint : 'transparent',
                  color: active ? m.color : 'inherit',
                }}
              >
                <MoodIcon mood={m.id} className="w-4 h-4" />
                {active && <span className="hidden sm:inline">{m.label}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* SCRL-Inspired Freeform Interactive Canvas */}
      <div
        ref={canvasRef}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onSelectBlock(null);
        }}
        className="relative w-full aspect-[16/10] min-h-[420px] sm:min-h-[560px] lg:min-h-[600px] overflow-hidden z-10"
      >
        {entry.blocks.map((block) => (
          <CanvasBlock
            key={block.id}
            block={block}
            date={entry.date}
            coverPresetId={coverPresetId}
            pageStyle={entry.style}
            selected={selectedBlockId === block.id}
            canvasRef={canvasRef}
            onSelect={() => onSelectBlock(block.id)}
            onChange={updateBlock}
            onDelete={() => deleteBlock(block.id)}
            onLayerChange={(dir) => changeLayer(block.id, dir)}
            onOpenCrop={block.type === 'photo' ? () => onOpenCropPhoto(block.id) : undefined}
          />
        ))}

        {/* Dropzone Overlay */}
        {isDraggingFile && (
          <div className="absolute inset-3 rounded-xl border-2 border-dashed border-rose-300 bg-rose-50/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2 z-50 text-stone-800">
            <Upload className="w-8 h-8" />
            <p className="font-medium text-sm">Drop full-resolution photos anywhere onto today&apos;s spread</p>
          </div>
        )}

        {/* Friendly Cloud Loading Indicator (when fetching an uncached date after reload) */}
        {isLoadingPage && (
          <div className="absolute inset-0 z-50 bg-white/45 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="bg-white/95 border border-stone-200/90 shadow-lg rounded-2xl px-5 py-3 flex items-center gap-3 text-xs text-stone-700">
              <span className="w-4 h-4 rounded-full border-2 border-rose-300 border-t-stone-700 animate-spin shrink-0" />
              <span className="font-medium">
                Loading {loadingDateLabel || entry.date} from Google Drive…
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Multi-Page Bar for Same Date (Page 1, Page 2, + Add Page) */}
      <div
        className={`relative z-30 px-5 sm:px-7 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${
          isDark ? 'border-white/10 bg-black/15' : 'border-black/6 bg-white/30'
        } backdrop-blur-xs`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {Array.from({ length: totalPages }).map((_, idx) => {
            const active = idx === pageIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectPage(idx)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-white/20 text-white shadow-2xs'
                      : 'bg-stone-800 text-white shadow-2xs'
                    : isDark
                    ? 'bg-white/6 text-white/70 hover:bg-white/15'
                    : 'bg-white/65 text-stone-600 hover:bg-white'
                }`}
              >
                Page {idx + 1}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onAddPage}
            title="Add another spread page for this same date"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border border-dashed transition-colors cursor-pointer ${
              isDark
                ? 'border-white/25 text-white/80 hover:bg-white/10'
                : 'border-stone-400/60 text-stone-600 hover:bg-white/80 hover:border-rose-300'
            }`}
          >
            <Plus className="w-3 h-3" />
            Add Page
          </button>
        </div>

        {totalPages > 1 && (
          <button
            type="button"
            onClick={() => onDeletePage(pageIndex)}
            title="Remove this extra page"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] opacity-65 hover:opacity-100 hover:text-rose-500 transition-opacity cursor-pointer`}
          >
            <Trash2 className="w-3 h-3" />
            <span>Remove Page {pageIndex + 1}</span>
          </button>
        )}
      </div>
      </div>
    </div>
  );
};
