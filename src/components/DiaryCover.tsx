import React, { useState } from 'react';
import { Pencil, Check, Sparkles } from 'lucide-react';
import type { CoverPresetId } from '../types/diary';
import { COVER_PRESETS, getCoverPreset } from '../data/themes';

interface DiaryCoverProps {
  coverPresetId: CoverPresetId;
  title: string;
  subtitle: string;
  entryCount: number;
  onChangeCover: (id: CoverPresetId) => void;
  onChangeMeta: (title: string, subtitle: string) => void;
  onOpenDiary: () => void;
}

export const DiaryCover: React.FC<DiaryCoverProps> = ({
  coverPresetId,
  title,
  subtitle,
  entryCount,
  onChangeCover,
  onChangeMeta,
  onOpenDiary,
}) => {
  const [opening, setOpening] = useState(false);
  const [editingText, setEditingText] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftSubtitle, setDraftSubtitle] = useState(subtitle);

  const cover = getCoverPreset(coverPresetId);
  const isDarkCover = cover.id === 'blackpink-edition' || cover.id === 'traveler-leather' || cover.id === 'minimal-slate';

  const handleTapBook = () => {
    if (editingText || opening) return;
    setOpening(true);
    window.setTimeout(() => {
      onOpenDiary();
    }, 680);
  };

  const saveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeMeta(draftTitle.trim() || 'Perfect Diary', draftSubtitle.trim());
    setEditingText(false);
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center p-6 transition-all duration-700 overflow-hidden relative"
      style={{ background: cover.deskBg }}
    >
      {/* Matching subtle ambient motif for the chosen cover */}
      {cover.motif === 'clouds' && <div className="pointer-events-none absolute inset-0 pattern-clouds opacity-65" />}
      {cover.motif === 'botanical' && <div className="pointer-events-none absolute inset-0 pattern-watercolor opacity-55" />}
      {(cover.motif === 'stars' || cover.motif === 'blackpink') && (
        <div className="pointer-events-none absolute inset-0 pattern-stars opacity-50" />
      )}

      <div className="relative z-10 flex flex-col items-center gap-7 max-w-2xl w-full">
        {/* Top subtle hint */}
        <div
          className={`text-xs tracking-[0.22em] uppercase font-medium transition-opacity duration-500 ${
            opening ? 'opacity-0' : 'opacity-80'
          }`}
          style={{ color: cover.textColor }}
        >
          Tap your notebook to open
        </div>

        {/* 3D Physical Hardcover Notebook Stage */}
        <div
          className="relative"
          style={{ perspective: '2000px' }}
        >
          <div
            onClick={handleTapBook}
            className={`relative w-[310px] sm:w-[360px] aspect-[3/4] select-none transition-transform duration-700 ${
              opening ? 'scale-[1.06] translate-x-6' : 'hover:-translate-y-1.5 cursor-pointer'
            }`}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Inside Flyleaf & Stacked Cream Paper Pages (Revealed as cover swings open!) */}
            <div
              className="absolute inset-y-1.5 left-2 -right-3 rounded-r-2xl bg-[#fbf8f2] border border-stone-300/80 shadow-2xl flex flex-col items-center justify-center p-8 text-center"
              style={{
                boxShadow:
                  '3px 0 0 #efeae0, 6px 0 0 #f8f4ec, 9px 0 0 #e7e1d5, 16px 24px 48px rgba(25,18,16,0.22)',
              }}
            >
              <div className="w-full h-full border border-stone-200/80 rounded-xl flex flex-col items-center justify-center gap-2 p-6 pattern-dot">
                <span
                  className="text-2xl text-stone-700"
                  style={{ fontFamily: "'Dancing Script', cursive" }}
                >
                  {title || 'Perfect Diary'}
                </span>
                <span className="text-[11px] uppercase tracking-[0.2em] text-stone-400">
                  {entryCount} {entryCount === 1 ? 'memory saved' : 'memories saved'}
                </span>
              </div>
            </div>

            {/* Bookmark Ribbon peeking out bottom */}
            <div
              className={`absolute -bottom-7 right-12 w-5 h-10 transition-opacity duration-300 ${
                opening ? 'opacity-0' : 'opacity-90'
              }`}
              style={{
                background: cover.spineColor,
                clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
                boxShadow: '0 6px 12px rgba(0,0,0,0.12)',
              }}
            />

            {/* Front Hardcover Leaf (Swings open in 3D!) */}
            <div
              className={`absolute inset-0 rounded-l-md rounded-r-2xl overflow-hidden shadow-[0_24px_55px_rgba(28,20,24,0.24)] border transition-all duration-700 ease-in-out ${
                isDarkCover ? 'border-white/15' : 'border-white/60'
              }`}
              style={{
                background: cover.background,
                transformOrigin: 'left center',
                transform: opening ? 'rotateY(-158deg)' : 'rotateY(0deg)',
                backfaceVisibility: 'hidden',
              }}
            >
              {/* Soft cloth / cloud motif overlay */}
              {cover.motif === 'clouds' && <div className="absolute inset-0 pattern-clouds opacity-90" />}
              {cover.motif === 'stars' && <div className="absolute inset-0 pattern-stars opacity-75" />}
              {cover.motif === 'blackpink' && <div className="absolute inset-0 pattern-stars opacity-45" />}

              {/* Left Bound Book Spine */}
              <div
                className="absolute inset-y-0 left-0 w-7"
                style={{
                  background: `linear-gradient(90deg, ${cover.spineColor} 0%, rgba(0,0,0,0.14) 72%, rgba(255,255,255,0.22) 86%, transparent 100%)`,
                }}
              />
              {/* Spine groove line */}
              <div className="absolute inset-y-0 left-7 w-px bg-black/10" />

              {/* Decorative Inner Border Frame */}
              <div
                className="absolute inset-5 left-11 rounded-xl border flex flex-col items-center justify-between py-9 px-6 text-center"
                style={{ borderColor: `${cover.accentColor}40` }}
              >
                {/* Top Minimal Motif Icon */}
                <div style={{ color: cover.accentColor }} className="opacity-85">
                  <CoverMotifSvg motif={cover.motif} />
                </div>

                {/* Title Plate */}
                <div className="space-y-2 w-full">
                  {editingText ? (
                    <form
                      onSubmit={saveMeta}
                      onClick={(e) => e.stopPropagation()}
                      className="space-y-2"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        maxLength={32}
                        className="w-full text-center bg-white/85 text-stone-800 rounded-xl px-3 py-1.5 text-lg font-semibold outline-none border border-rose-300"
                      />
                      <input
                        type="text"
                        value={draftSubtitle}
                        onChange={(e) => setDraftSubtitle(e.target.value)}
                        maxLength={44}
                        placeholder="Subtitle or year..."
                        className="w-full text-center bg-white/85 text-stone-700 rounded-xl px-3 py-1 text-xs outline-none border border-stone-200"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-stone-900 text-white text-xs font-medium cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Save Title
                      </button>
                    </form>
                  ) : (
                    <>
                      <h1
                        className="text-4xl sm:text-[42px] leading-tight tracking-tight"
                        style={{
                          color: cover.textColor,
                          fontFamily: "'Dancing Script', cursive",
                        }}
                      >
                        {title || 'Perfect Diary'}
                      </h1>
                      {subtitle && (
                        <p
                          className="text-xs tracking-[0.18em] uppercase opacity-75"
                          style={{ color: cover.textColor }}
                        >
                          {subtitle}
                        </p>
                      )}
                    </>
                  )}
                </div>

                {/* Bottom Journal Tag + Edit Title Trigger */}
                <div className="flex items-center justify-center gap-2">
                  <span
                    className="text-[10px] tracking-[0.22em] uppercase opacity-65"
                    style={{ color: cover.textColor }}
                  >
                    {new Date().getFullYear()} · {entryCount} {entryCount === 1 ? 'Page' : 'Pages'}
                  </span>
                  {!editingText && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDraftTitle(title);
                        setDraftSubtitle(subtitle);
                        setEditingText(true);
                      }}
                      title="Edit cover title"
                      className="p-1 rounded-full opacity-55 hover:opacity-100 transition-opacity cursor-pointer"
                      style={{ color: cover.textColor }}
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Cover Style Switcher Strip */}
        <div
          className={`flex flex-col items-center gap-2.5 transition-opacity duration-500 ${
            opening ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div
            className="text-[11px] font-medium inline-flex items-center gap-1.5 opacity-80"
            style={{ color: cover.textColor }}
          >
            <Sparkles className="w-3 h-3" />
            Choose Your Diary Cover
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 bg-white/75 backdrop-blur-md border border-white/80 rounded-2xl px-3 py-2 shadow-sm">
            {COVER_PRESETS.map((c) => {
              const selected = c.id === coverPresetId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChangeCover(c.id)}
                  title={`${c.name} — ${c.tagline}`}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs transition-all cursor-pointer ${
                    selected
                      ? 'border-rose-300 bg-rose-50/70 text-stone-900 font-medium shadow-2xs'
                      : 'border-transparent hover:bg-white/90 text-stone-600'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                    style={{ background: c.background }}
                  />
                  <span>{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const CoverMotifSvg: React.FC<{ motif: string }> = ({ motif }) => {
  switch (motif) {
    case 'clouds':
      return (
        <svg className="w-11 h-11" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M13 33h22a7 7 0 0 0 1.3-13.9A10 10 0 0 0 16.4 16 6.8 6.8 0 0 0 13 33z" fill="currentColor" opacity="0.14" />
          <path d="M36 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z" fill="currentColor" stroke="none" opacity="0.7" />
        </svg>
      );
    case 'ribbon':
      return (
        <svg className="w-10 h-10" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 23c-5-7-13-7.5-13-2.5S19 26 24 23zm0 0c5-7 13-7.5 13-2.5S29 26 24 23z" fill="currentColor" opacity="0.16" />
          <path d="M24 23l-6 14M24 23l6 14" />
        </svg>
      );
    case 'botanical':
      return (
        <svg className="w-10 h-10" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M12 36C12 20 22 10 36 10c0 14-10 26-24 26z" fill="currentColor" opacity="0.12" />
          <path d="M12 36l17-17M20 28h7M24 24v-7" />
        </svg>
      );
    case 'sunset':
      return (
        <svg className="w-10 h-10" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <path d="M14 29a10 10 0 0 1 20 0" fill="currentColor" opacity="0.18" />
          <line x1="9" y1="29" x2="39" y2="29" />
          <line x1="15" y1="34" x2="33" y2="34" opacity="0.6" />
          <path d="M24 11v4M13 16l2.5 2.5M35 16l-2.5 2.5" />
        </svg>
      );
    case 'blackpink':
      return (
        <svg className="w-10 h-10" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M24 9l3.5 11.5L39 24l-11.5 3.5L24 39l-3.5-11.5L9 24l11.5-3.5L24 9z" fill="currentColor" opacity="0.22" />
        </svg>
      );
    case 'stars':
      return (
        <svg className="w-10 h-10" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M31 28A11 11 0 0 1 18 14a11 11 0 1 0 13 14z" fill="currentColor" opacity="0.18" />
          <path d="M33 12l1.2 3.2L37.5 16.5l-3.3 1.2L33 21l-1.2-3.3-3.3-1.2 3.3-1.3L33 12z" fill="currentColor" stroke="none" opacity="0.7" />
        </svg>
      );
    default:
      return (
        <svg className="w-9 h-9" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4">
          <rect x="14" y="14" width="20" height="20" rx="3" transform="rotate(45 24 24)" opacity="0.5" />
        </svg>
      );
  }
};
