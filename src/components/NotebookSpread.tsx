import React, { useRef, useState } from 'react';
import { Upload, Volume2, Trash2 } from 'lucide-react';
import type {
  CanvasBlock as CanvasBlockType,
  DiaryEntry,
  MoodId,
  TransitionMode,
} from '../types/diary';
import { buildPageBackgroundCss, getFontFamily } from '../data/themes';
import { MOOD_LIST } from '../data/icons';
import { MoodIcon } from './MoodIcon';
import { CanvasBlock } from './CanvasBlock';
import { useMediaUrl } from '../hooks/useMediaUrl';

interface NotebookSpreadProps {
  entry: DiaryEntry;
  selectedBlockId: string | null;
  transitionMode: TransitionMode;
  navDirection: 'next' | 'prev' | null;
  navKey: number;
  turningLeafBg?: string;
  captureRef?: React.RefObject<HTMLDivElement | null>;
  isExporting?: boolean;
  onSelectBlock: (id: string | null) => void;
  onUpdateEntry: (updater: (prev: DiaryEntry) => DiaryEntry) => void;
  onDropFiles: (files: FileList) => void;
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
  selectedBlockId,
  transitionMode,
  navDirection,
  navKey,
  turningLeafBg,
  captureRef,
  isExporting,
  onSelectBlock,
  onUpdateEntry,
  onDropFiles,
}) => {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const { weekday, full } = formatReadableDate(entry.date);
  const bgCss = buildPageBackgroundCss(entry.style);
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

  const removeRecording = (id: string) => {
    onUpdateEntry((prev) => ({
      ...prev,
      recordings: prev.recordings.filter((r) => r.id !== id),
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
    <div className="relative w-full max-w-[1160px] mx-auto" style={{ perspective: '2200px' }}>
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
                ? '-4px 0 0 rgba(255,255,255,0.06), 4px 0 0 rgba(255,255,255,0.06), 0 22px 54px rgba(0,0,0,0.38)'
                : '-4px 0 0 rgba(255,255,255,0.75), -5px 0 0 rgba(0,0,0,0.05), 4px 0 0 rgba(255,255,255,0.75), 5px 0 0 rgba(0,0,0,0.05), 0 22px 50px rgba(28,22,26,0.12)'
              : '0 20px 50px rgba(28,22,26,0.12)',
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
            selected={selectedBlockId === block.id}
            canvasRef={canvasRef}
            onSelect={() => onSelectBlock(block.id)}
            onChange={updateBlock}
            onDelete={() => deleteBlock(block.id)}
            onLayerChange={(dir) => changeLayer(block.id, dir)}
          />
        ))}

        {/* Dropzone Overlay */}
        {isDraggingFile && (
          <div className="absolute inset-3 rounded-xl border-2 border-dashed border-pink-400 bg-pink-50/80 backdrop-blur-sm flex flex-col items-center justify-center gap-2 z-50 text-pink-900">
            <Upload className="w-8 h-8" />
            <p className="font-medium text-sm">Drop full-resolution photos anywhere onto today&apos;s spread</p>
          </div>
        )}
      </div>

      {/* Saved Original Voice Recordings Strip (if any) */}
      {entry.recordings.length > 0 && (
        <div
          className={`relative z-30 px-6 py-3 border-t flex flex-wrap items-center gap-3 ${
            isDark ? 'border-white/10 bg-black/20' : 'border-black/8 bg-white/35'
          } backdrop-blur-sm`}
        >
          <span className="text-xs font-medium opacity-70 inline-flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5" />
            Saved Voice Notes:
          </span>
          {entry.recordings.map((rec) => (
            <VoiceClipPill
              key={rec.id}
              date={entry.date}
              filename={rec.filename}
              label={rec.label}
              isDark={isDark}
              onRemove={() => removeRecording(rec.id)}
            />
          ))}
        </div>
      )}
      </div>
    </div>
  );
};

const VoiceClipPill: React.FC<{
  date: string;
  filename: string;
  label: string;
  isDark: boolean;
  onRemove: () => void;
}> = ({ date, filename, label, isDark, onRemove }) => {
  const mediaUrl = useMediaUrl(date, filename);
  return (
    <div
      className={`flex items-center gap-2 rounded-full px-3 py-1 border text-xs ${
        isDark ? 'border-white/15 bg-white/5' : 'border-black/10 bg-white/75'
      }`}
    >
      <span className="opacity-80">{label}</span>
      {mediaUrl ? (
        <audio controls preload="none" src={mediaUrl} className="h-7 w-44" />
      ) : (
        <span className="text-[11px] opacity-60">Loading…</span>
      )}
      <button
        type="button"
        onClick={onRemove}
        title="Remove audio note from page"
        className="opacity-50 hover:opacity-100 hover:text-rose-500 cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
