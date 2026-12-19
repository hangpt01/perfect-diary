import React from 'react';
import type { CoverPresetId, FilmFrameStyle, PhotoCropRect } from '../types/diary';
import { getCoverPreset } from '../data/themes';

interface FilmFrameProps {
  src: string;
  frame: FilmFrameStyle;
  caption?: string;
  showCaption?: boolean;
  filmNumber?: string;
  alt?: string;
  crop?: PhotoCropRect;
  imageFit?: 'contain' | 'cover';
  zoom?: number;
  focusX?: number;
  focusY?: number;
  coverPresetId?: CoverPresetId;
  mini?: boolean; // Compact mode for live sidebar thumbnails
}

function SprocketRow({
  count = 9,
  tone = 'dark',
  mini = false,
}: {
  count?: number;
  tone?: 'dark' | 'strip' | 'light';
  mini?: boolean;
}) {
  const holeClass =
    tone === 'light'
      ? 'bg-stone-300/75 border border-stone-400/30'
      : tone === 'strip'
      ? 'bg-stone-100/95'
      : 'bg-[#f6f3ed]';

  return (
    <div className={`flex items-center justify-between ${mini ? 'px-1 py-0.5 gap-0.5' : 'px-2 py-1 gap-1.5'} select-none`}>
      {Array.from({ length: mini ? Math.min(6, count) : count }).map((_, i) => (
        <span
          key={i}
          className={`${mini ? 'h-1 max-w-[6px]' : 'h-2.5 max-w-[14px]'} flex-1 rounded-[2px] ${holeClass}`}
        />
      ))}
    </div>
  );
}

export const FilmFrame: React.FC<FilmFrameProps> = ({
  src,
  frame,
  caption,
  showCaption,
  filmNumber = '23A',
  alt = 'Diary photo',
  crop,
  imageFit = 'contain',
  zoom = 1,
  focusX = 50,
  focusY = 50,
  coverPresetId = 'pastel-pink',
  mini = false,
}) => {
  const numNext = filmNumber.replace(/\d+/, (d) => String(Number(d) + 1));
  const cover = getCoverPreset(coverPresetId);

  const effectiveFit: 'contain' | 'cover' = mini ? 'cover' : zoom > 1.01 ? 'cover' : imageFit;

  const imgStyle: React.CSSProperties = {
    objectFit: effectiveFit,
    objectPosition: `${focusX}% ${focusY}%`,
    transform: zoom > 1.01 && !mini ? `scale(${zoom})` : undefined,
    transformOrigin: `${focusX}% ${focusY}%`,
  };

  const renderImg = (bgClass = 'bg-transparent') => {
    // Non-destructive interactive crop box rendering (exact match in browser + PDF!)
    if (crop && !mini && crop.width > 0 && crop.height > 0) {
      return (
        <div className={`w-full h-full overflow-hidden relative ${bgClass}`}>
          <img
            src={src}
            alt={alt}
            draggable={false}
            style={{
              position: 'absolute',
              width: `${(100 / crop.width) * 100}%`,
              height: `${(100 / crop.height) * 100}%`,
              left: `${-(crop.x / crop.width) * 100}%`,
              top: `${-(crop.y / crop.height) * 100}%`,
              maxWidth: 'none',
              maxHeight: 'none',
              objectFit: 'fill',
            }}
            className="block"
          />
        </div>
      );
    }

    return (
      <div className={`w-full h-full overflow-hidden relative ${bgClass}`}>
        <img
          src={src}
          alt={alt}
          draggable={false}
          style={imgStyle}
          className="w-full h-full block transition-transform duration-150"
        />
      </div>
    );
  };

  // --- 1. Crisp White Gallery Border (Light Default!) ---
  if (frame === 'white-gallery') {
    return (
      <div
        className={`w-full h-full flex flex-col bg-white ${
          mini ? 'p-1.5 rounded-[3px]' : 'p-3 rounded-[4px]'
        } shadow-md border border-black/8 select-none`}
      >
        <div className="flex-1 min-h-0 overflow-hidden bg-stone-50/70">{renderImg('bg-stone-50/70')}</div>
        {!mini && showCaption && caption && (
          <div className="text-[11px] text-stone-500 text-center pt-1.5 truncate">{caption}</div>
        )}
      </div>
    );
  }

  // --- 2. White 35mm Light Film Border ---
  if (frame === 'film-white-35mm') {
    return (
      <div className="w-full h-full flex flex-col bg-[#fdfcf9] rounded-[4px] shadow-md overflow-hidden border border-stone-300/80 relative select-none">
        <div className="bg-[#faf8f4] pt-0.5">
          {!mini && (
            <div className="flex justify-between items-center px-3 text-[9px] font-mono tracking-widest text-rose-400/90 leading-none mb-0.5">
              <span>{filmNumber}</span>
              <span className="opacity-75 text-stone-400">PASTEL 400</span>
              <span>{numNext}</span>
            </div>
          )}
          <SprocketRow count={9} tone="light" mini={mini} />
        </div>
        <div className={`relative flex-1 min-h-0 ${mini ? 'mx-1 my-0.5' : 'mx-2 my-0.5'} overflow-hidden rounded-[2px] border border-stone-200/80 bg-stone-50`}>
          {renderImg('bg-stone-50')}
        </div>
        <div className="bg-[#faf8f4] pb-0.5">
          <SprocketRow count={9} tone="light" mini={mini} />
          {!mini && showCaption && caption && (
            <div className="text-[10px] font-mono text-stone-500 text-center px-2 pb-1 truncate">
              {caption}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- 3. Match Cover / Theme Dynamic Border ---
  if (frame === 'theme-match-frame') {
    return (
      <div
        className={`w-full h-full flex flex-col ${
          mini ? 'p-1.5 rounded-md' : 'p-3 rounded-xl'
        } shadow-md select-none`}
        style={{
          background: cover.background,
          border: `1px solid ${cover.spineColor}`,
        }}
      >
        <div className="flex-1 min-h-0 overflow-hidden rounded-[4px] bg-white/80 p-0.5">
          <div className="w-full h-full overflow-hidden rounded-[3px] bg-white/60">
            {renderImg('bg-white/50')}
          </div>
        </div>
        {!mini && showCaption && caption && (
          <div
            className="text-xs text-center pt-1.5 truncate opacity-85"
            style={{ color: cover.textColor, fontFamily: "'Dancing Script', cursive", fontSize: '15px' }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 4. Pastel Blush Pink Border ---
  if (frame === 'pastel-pink-frame') {
    return (
      <div
        className={`w-full h-full flex flex-col ${
          mini ? 'p-1.5 rounded-md' : 'p-3 rounded-xl'
        } shadow-md border border-[#f2c4d6] select-none`}
        style={{ background: 'linear-gradient(145deg, #FDE7F0 0%, #FAD6E5 100%)' }}
      >
        <div className="flex-1 min-h-0 overflow-hidden rounded-[5px] bg-white p-[2px]">
          {renderImg('bg-[#fff8fb]')}
        </div>
        {!mini && showCaption && caption && (
          <div
            className="text-center pt-1.5 truncate text-[#6d3d52]"
            style={{ fontFamily: "'Dancing Script', cursive", fontSize: '15px' }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 5. Pastel Sky Blue Border ---
  if (frame === 'pastel-blue-frame') {
    return (
      <div
        className={`w-full h-full flex flex-col ${
          mini ? 'p-1.5 rounded-md' : 'p-3 rounded-xl'
        } shadow-md border border-[#bdddf8] select-none`}
        style={{ background: 'linear-gradient(145deg, #E2F2FF 0%, #CEE7FD 100%)' }}
      >
        <div className="flex-1 min-h-0 overflow-hidden rounded-[5px] bg-white p-[2px]">
          {renderImg('bg-[#f7fbff]')}
        </div>
        {!mini && showCaption && caption && (
          <div
            className="text-center pt-1.5 truncate text-[#2c4d6e]"
            style={{ fontFamily: "'Dancing Script', cursive", fontSize: '15px' }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 5b. Pastel Mint Green Border ---
  if (frame === 'pastel-green-frame') {
    return (
      <div
        className={`w-full h-full flex flex-col ${
          mini ? 'p-1.5 rounded-md' : 'p-3 rounded-xl'
        } shadow-md border border-[#b5e4c3] select-none`}
        style={{ background: 'linear-gradient(145deg, #E2F7E8 0%, #CCEFD7 100%)' }}
      >
        <div className="flex-1 min-h-0 overflow-hidden rounded-[5px] bg-white p-[2px]">
          {renderImg('bg-[#f6fdf8]')}
        </div>
        {!mini && showCaption && caption && (
          <div
            className="text-center pt-1.5 truncate text-[#264b37]"
            style={{ fontFamily: "'Dancing Script', cursive", fontSize: '15px' }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 6. Pastel Lilac Border ---
  if (frame === 'pastel-lilac-frame') {
    return (
      <div
        className={`w-full h-full flex flex-col ${
          mini ? 'p-1.5 rounded-md' : 'p-3 rounded-xl'
        } shadow-md border border-[#dec8f7] select-none`}
        style={{ background: 'linear-gradient(145deg, #F3E8FF 0%, #E9D5FF 100%)' }}
      >
        <div className="flex-1 min-h-0 overflow-hidden rounded-[5px] bg-white p-[2px]">
          {renderImg('bg-[#faf5ff]')}
        </div>
        {!mini && showCaption && caption && (
          <div
            className="text-center pt-1.5 truncate text-[#4b3166]"
            style={{ fontFamily: "'Dancing Script', cursive", fontSize: '15px' }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 7. Classic Cream Polaroid ---
  if (frame === 'polaroid') {
    return (
      <div
        className={`w-full h-full flex flex-col bg-[#fdfcf9] ${
          mini ? 'p-1 pb-2.5' : 'p-2.5 pb-7'
        } rounded-[3px] shadow-md border border-black/10 relative select-none`}
      >
        <div className="flex-1 min-h-0 overflow-hidden bg-stone-100 rounded-[1px]">
          {renderImg('bg-stone-100')}
        </div>
        {!mini && showCaption && (
          <div
            className="absolute bottom-1.5 inset-x-3 text-center text-xs text-stone-600 truncate"
            style={{ fontFamily: "'Dancing Script', cursive", fontSize: '16px' }}
          >
            {caption || 'memory'}
          </div>
        )}
      </div>
    );
  }

  // --- 8. Soft Rounded Matte ---
  if (frame === 'matte') {
    return (
      <div
        className={`w-full h-full flex flex-col bg-white/95 ${
          mini ? 'p-1.5 rounded-lg' : 'p-3 rounded-2xl'
        } shadow-md border border-black/8 select-none`}
      >
        <div className={`flex-1 min-h-0 overflow-hidden ${mini ? 'rounded-md' : 'rounded-xl'} bg-stone-50`}>
          {renderImg('bg-stone-50')}
        </div>
        {!mini && showCaption && caption && (
          <div className="text-[11px] text-stone-500 italic text-center pt-1.5 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 9. Classic Horizontal Black 35mm Sprocket ---
  if (frame === 'film-35mm-horizontal') {
    return (
      <div className="w-full h-full flex flex-col bg-[#12100f] rounded-[3px] shadow-xl overflow-hidden border border-black/80 relative select-none">
        <div className="relative bg-[#12100f] pt-0.5">
          {!mini && (
            <div className="flex justify-between items-center px-3 text-[9px] font-mono tracking-widest text-amber-400/85 leading-none mb-0.5">
              <span>{filmNumber}</span>
              <span className="opacity-70">KODAK PORTRA 400</span>
              <span>{numNext}</span>
            </div>
          )}
          <SprocketRow count={9} tone="dark" mini={mini} />
        </div>

        <div className={`relative flex-1 min-h-0 ${mini ? 'mx-1 my-0.5' : 'mx-1.5 my-0.5'} overflow-hidden rounded-[2px] bg-black`}>
          {renderImg('bg-black')}
          {!mini && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                boxShadow: 'inset 0 0 12px rgba(0,0,0,0.28)',
                background:
                  'linear-gradient(90deg, rgba(239,68,68,0.06) 0%, transparent 6%, transparent 94%, rgba(245,158,11,0.08) 100%)',
              }}
            />
          )}
        </div>

        <div className="bg-[#12100f] pb-0.5">
          <SprocketRow count={9} tone="dark" mini={mini} />
          {!mini && showCaption && caption && (
            <div className="text-[10px] font-mono text-amber-200/85 text-center px-2 pb-1 truncate">
              {caption}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- 10. Continuous Black 35mm Cinema Film Strip ---
  if (frame === 'film-35mm-strip') {
    return (
      <div className="w-full h-full flex flex-col bg-[#222224] shadow-xl overflow-hidden border-y-2 border-[#141416] relative select-none">
        <div className="bg-[#1d1d1f] py-0.5 border-b border-white/10">
          <SprocketRow count={11} tone="strip" mini={mini} />
        </div>
        <div className={`relative flex-1 min-h-0 flex items-stretch bg-[#1f1f21] ${mini ? 'px-1 py-0.5 gap-0.5' : 'px-2 py-1.5 gap-1.5'}`}>
          <div className="w-1 rounded-r-sm bg-white/10 shrink-0" />
          <div className="flex-1 min-w-0 rounded-[4px] overflow-hidden bg-black ring-1 ring-black/60">
            {renderImg('bg-black')}
          </div>
          <div className="w-1 rounded-l-sm bg-white/10 shrink-0" />
        </div>
        <div className="bg-[#1d1d1f] py-0.5 border-t border-white/10">
          <SprocketRow count={11} tone="strip" mini={mini} />
        </div>
        {!mini && showCaption && caption && (
          <div className="bg-[#141416] text-[10px] font-mono text-stone-300 text-center py-0.5 px-2 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 11. Vertical Film Gate ---
  if (frame === 'film-vertical-gate') {
    return (
      <div className={`w-full h-full flex flex-col bg-[#0d0c0b] ${mini ? 'p-1' : 'p-2.5 pt-3'} shadow-xl rounded-[2px] relative select-none`}>
        <div className="relative flex-1 min-h-0 flex items-stretch gap-1">
          <div className={`${mini ? 'w-1.5' : 'w-3.5'} flex flex-col justify-between items-center py-0.5 text-[8px] font-mono text-amber-300/80 shrink-0`}>
            <div className="flex flex-col gap-[2px] w-full px-0.5">
              {Array.from({ length: mini ? 3 : 6 }).map((_, i) => (
                <span key={i} className="h-[1.5px] bg-amber-300/80 block" style={{ width: i % 2 === 0 ? '100%' : '65%' }} />
              ))}
            </div>
            {!mini && <span className="[writing-mode:vertical-rl] tracking-widest opacity-80">{filmNumber}</span>}
            <div className="flex flex-col gap-[2px] w-full px-0.5">
              {Array.from({ length: mini ? 3 : 8 }).map((_, i) => (
                <span key={i} className="h-[1.5px] bg-amber-300/75 block" style={{ width: i % 3 === 0 ? '100%' : '55%' }} />
              ))}
            </div>
          </div>

          <div className={`flex-1 min-w-0 ${mini ? 'rounded-[4px]' : 'rounded-[10px]'} overflow-hidden bg-black relative`}>
            {renderImg('bg-black')}
          </div>

          <div className={`${mini ? 'w-1.5' : 'w-3'} flex flex-col justify-between items-center py-1 text-amber-300/80 shrink-0`}>
            <span className="text-[7px] leading-none">▲</span>
            {!mini && <div className="w-1.5 h-3 border-y border-amber-300/70" />}
            <span className="text-[7px] leading-none">▲</span>
          </div>
        </div>
        {!mini && showCaption && caption && (
          <div className="text-[10px] font-mono text-amber-200/80 text-center pt-1.5 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 12. 120 Medium-Format Border ---
  if (frame === 'film-120-square') {
    return (
      <div className={`w-full h-full flex flex-col bg-[#0e0d0c] ${mini ? 'p-1' : 'p-2'} shadow-lg relative select-none`}>
        <div className="relative flex-1 min-h-0 flex items-stretch">
          <div className="pointer-events-none absolute -left-1 top-1/4 w-0.5 h-3 bg-amber-400/75 rounded-full" />
          {!mini && (
            <div className="pointer-events-none absolute -right-1.5 top-1/3 flex flex-col items-center gap-2 text-[7px] font-mono text-amber-400/80">
              <span>▶</span>
              <span className="[writing-mode:vertical-rl]">120</span>
              <span>▶</span>
            </div>
          )}
          <div className="w-full h-full overflow-hidden bg-black">{renderImg('bg-black')}</div>
        </div>
        {!mini && showCaption && caption && (
          <div className="text-[10px] font-mono text-stone-300 text-center pt-1 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 13. Distressed Darkroom Negative Scan ---
  if (frame === 'film-darkroom-negative') {
    return (
      <div className={`w-full h-full flex flex-col bg-[#151413] ${mini ? 'p-[3px]' : 'p-[5px]'} rounded-[4px] shadow-lg relative select-none`}>
        <div
          className="relative flex-1 min-h-0 overflow-hidden rounded-[3px] bg-black"
          style={{
            boxShadow: 'inset 0 0 0 1.5px rgba(20,18,16,0.9), inset 0 0 14px rgba(0,0,0,0.38)',
          }}
        >
          {renderImg('bg-black')}
          {!mini && <div className="pointer-events-none absolute inset-0 film-grain opacity-35 mix-blend-screen" />}
        </div>
        {!mini && showCaption && caption && (
          <div className="text-[10px] font-mono text-stone-300/90 text-center pt-1 px-1 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 14. Clean Borderless ---
  return (
    <div className="w-full h-full flex flex-col rounded-lg overflow-hidden shadow-md relative select-none">
      {renderImg('bg-transparent')}
      {!mini && showCaption && caption && (
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/65 to-transparent text-white text-xs px-2.5 py-1.5 truncate">
          {caption}
        </div>
      )}
    </div>
  );
};
