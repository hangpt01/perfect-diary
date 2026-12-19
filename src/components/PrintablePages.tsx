import React from 'react';
import type { CoverPresetId, DiaryEntry, DiaryPage } from '../types/diary';
import { buildPageBackgroundCss, getCoverPreset, getFontFamily } from '../data/themes';
import { DECORATIVE_ICONS, getMoodMeta } from '../data/icons';
import { MoodIcon } from './MoodIcon';
import { FilmFrame } from './FilmFrame';

interface PrintableCoverProps {
  coverPresetId: CoverPresetId;
  title: string;
  subtitle: string;
  rangeLabel: string;
  statsLabel: string;
}

export const PrintableCoverSpread: React.FC<PrintableCoverProps> = ({
  coverPresetId,
  title,
  subtitle,
  rangeLabel,
  statsLabel,
}) => {
  const cover = getCoverPreset(coverPresetId);

  return (
    <div
      style={{
        width: '1160px',
        height: '760px',
        background: cover.background,
        color: cover.textColor,
      }}
      className="relative overflow-hidden flex items-center justify-center"
    >
      {cover.motif === 'clouds' && <div className="absolute inset-0 pattern-clouds opacity-90" />}
      {cover.motif === 'stars' && <div className="absolute inset-0 pattern-stars opacity-75" />}
      {cover.motif === 'blackpink' && <div className="absolute inset-0 pattern-stars opacity-45" />}

      {/* Left Book Spine Band */}
      <div
        className="absolute inset-y-0 left-0 w-14"
        style={{
          background: `linear-gradient(90deg, ${cover.spineColor} 0%, rgba(0,0,0,0.16) 72%, rgba(255,255,255,0.22) 86%, transparent 100%)`,
        }}
      />
      <div className="absolute inset-y-0 left-14 w-px bg-black/10" />

      {/* Ornamental Inner Frame */}
      <div
        className="relative z-10 w-[960px] h-[630px] ml-8 rounded-3xl border-2 flex flex-col items-center justify-between py-14 px-12 text-center"
        style={{ borderColor: `${cover.accentColor}48` }}
      >
        <div className="space-y-2">
          <div
            className="text-xs uppercase tracking-[0.32em] opacity-75 font-medium"
            style={{ color: cover.textColor }}
          >
            {rangeLabel}
          </div>
          <div className="w-12 h-px mx-auto opacity-40" style={{ backgroundColor: cover.accentColor }} />
        </div>

        <div className="space-y-4">
          <h1
            className="text-7xl leading-tight"
            style={{ fontFamily: "'Dancing Script', cursive", color: cover.textColor }}
          >
            {title || 'Perfect Diary'}
          </h1>
          {subtitle && (
            <p
              className="text-base uppercase tracking-[0.26em] opacity-75"
              style={{ color: cover.textColor }}
            >
              {subtitle}
            </p>
          )}
        </div>

        <div
          className="text-xs uppercase tracking-[0.24em] opacity-70"
          style={{ color: cover.textColor }}
        >
          {statsLabel}
        </div>
      </div>
    </div>
  );
};

interface PrintableDaySpreadProps {
  entry: DiaryEntry;
  page: DiaryPage;
  pageNumber: number;
  totalPagesForDay: number;
  photoUrls: Record<string, string>;
  coverPresetId: CoverPresetId;
}

function formatReadableDate(dateStr: string): { weekday: string; full: string } {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return {
    weekday: dt.toLocaleDateString('en-US', { weekday: 'long' }),
    full: dt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
  };
}

export const PrintableDaySpread: React.FC<PrintableDaySpreadProps> = ({
  entry,
  page,
  pageNumber,
  totalPagesForDay,
  photoUrls,
  coverPresetId,
}) => {
  const { weekday, full } = formatReadableDate(entry.date);
  const bgCss = buildPageBackgroundCss(page.style);
  const isDark = page.style.isDark;
  const moodMeta = getMoodMeta(entry.mood);

  const patternClass = (() => {
    switch (page.style.pattern) {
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

  return (
    <div
      style={{
        width: '1160px',
        height: '760px',
        background: bgCss,
        color: page.style.defaultTextColor,
      }}
      className="relative overflow-hidden flex flex-col"
    >
      <div className={`pointer-events-none absolute inset-0 ${patternClass}`} />
      <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 notebook-spine z-20" />

      {/* Header */}
      <div
        className={`relative z-30 flex items-center justify-between gap-4 px-8 pt-6 pb-3 border-b ${
          isDark ? 'border-white/10' : 'border-black/8'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="text-[11px] uppercase tracking-[0.18em] opacity-65 font-medium">
            {weekday} · {full}
            {totalPagesForDay > 1 ? ` · Page ${pageNumber} of ${totalPagesForDay}` : ''}
          </div>
          {entry.title && (
            <div
              style={{ fontFamily: getFontFamily(page.style.defaultFontId) }}
              className="text-3xl font-semibold tracking-tight mt-0.5 truncate"
            >
              {entry.title}
            </div>
          )}
        </div>

        {moodMeta && (
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border"
            style={{
              backgroundColor: moodMeta.bgTint,
              color: moodMeta.color,
              borderColor: `${moodMeta.color}33`,
            }}
          >
            <MoodIcon mood={moodMeta.id} className="w-4 h-4" />
            <span>{moodMeta.label}</span>
          </div>
        )}
      </div>

      {/* Static Canvas Blocks */}
      <div className="relative flex-1 w-full overflow-hidden z-10">
        {page.blocks.map((block) => (
          <div
            key={block.id}
            style={{
              position: 'absolute',
              left: `${block.x}%`,
              top: `${block.y}%`,
              width: `${block.width}%`,
              height: `${block.height}%`,
              transform: `rotate(${block.rotation}deg)`,
              zIndex: block.zIndex,
            }}
          >
            {block.type === 'text' && block.content.trim().length > 0 && (
              <div
                className="w-full h-full p-1.5 rounded-md whitespace-pre-wrap break-words leading-relaxed overflow-hidden"
                style={{
                  backgroundColor: block.highlightColor || 'transparent',
                  fontFamily: getFontFamily(block.fontId),
                  fontSize: `${block.fontSize}px`,
                  color: block.color,
                  textAlign: block.align,
                  fontWeight: block.bold ? 700 : 400,
                  fontStyle: block.italic ? 'italic' : 'normal',
                }}
              >
                {block.content}
              </div>
            )}

            {block.type === 'photo' && photoUrls[block.filename] && (
              <FilmFrame
                src={photoUrls[block.filename]}
                frame={block.frame}
                caption={block.caption}
                showCaption={block.showCaption}
                filmNumber={block.filmNumber || '23A'}
                alt={block.caption || 'Diary photo'}
                naturalAspect={block.naturalAspect}
                crop={block.crop}
                borderThickness={block.borderThickness ?? 12}
                imageFit={block.imageFit || 'contain'}
                zoom={block.zoom || 1}
                focusX={block.focusX ?? 50}
                focusY={block.focusY ?? 50}
                coverPresetId={coverPresetId}
                pageStyle={page.style}
              />
            )}

            {block.type === 'icon' && (
              <div
                className="w-full h-full flex items-center justify-center"
                style={{ color: block.color, opacity: block.opacity }}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-full h-full"
                  dangerouslySetInnerHTML={{
                    __html:
                      DECORATIVE_ICONS.find((i) => i.id === block.iconId)?.paths ||
                      DECORATIVE_ICONS[0].paths,
                  }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
