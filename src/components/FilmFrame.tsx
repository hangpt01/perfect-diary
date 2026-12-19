import React from 'react';
import type { FilmFrameStyle } from '../types/diary';

interface FilmFrameProps {
  src: string;
  frame: FilmFrameStyle;
  caption?: string;
  showCaption?: boolean;
  filmNumber?: string;
  alt?: string;
}

function SprocketRow({ count = 9, inverted = false }: { count?: number; inverted?: boolean }) {
  return (
    <div className="flex items-center justify-between px-2 py-1 gap-1.5 select-none">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`h-2.5 flex-1 max-w-[14px] rounded-[2px] ${
            inverted ? 'bg-stone-100/95' : 'bg-[#f6f3ed]'
          } shadow-inner`}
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
}) => {
  const numNext = filmNumber.replace(/\d+/, (d) => String(Number(d) + 1));

  // 1. Classic Horizontal 35mm Sprocket Frame (top & bottom white sprockets + amber edge numbers + subtle light leak)
  if (frame === 'film-35mm-horizontal') {
    return (
      <div className="w-full h-full flex flex-col bg-[#12100f] rounded-[3px] shadow-xl overflow-hidden border border-black/80 relative select-none">
        {/* Top rebate with amber frame numbers & sprocket holes */}
        <div className="relative bg-[#12100f] pt-0.5">
          <div className="flex justify-between items-center px-3 text-[9px] font-mono tracking-widest text-amber-400/85 leading-none mb-0.5">
            <span>{filmNumber}</span>
            <span className="opacity-70">KODAK PORTRA 400</span>
            <span>{numNext}</span>
          </div>
          <SprocketRow count={9} />
        </div>

        {/* Image Aperture with subtle warm analog edge leak */}
        <div className="relative flex-1 min-h-0 mx-1.5 my-0.5 overflow-hidden rounded-[2px] bg-black">
          <img
            src={src}
            alt={alt}
            draggable={false}
            className="w-full h-full object-cover block"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow: 'inset 0 0 12px rgba(0,0,0,0.28)',
              background:
                'linear-gradient(90deg, rgba(239,68,68,0.06) 0%, transparent 6%, transparent 94%, rgba(245,158,11,0.08) 100%)',
            }}
          />
        </div>

        {/* Bottom rebate */}
        <div className="bg-[#12100f] pb-0.5">
          <SprocketRow count={9} />
          {showCaption && caption && (
            <div className="text-[10px] font-mono text-amber-200/85 text-center px-2 pb-1 truncate">
              {caption}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. Continuous 35mm Cinema Film Strip (matches Magnific horizontal strip reference)
  if (frame === 'film-35mm-strip') {
    return (
      <div className="w-full h-full flex flex-col bg-[#222224] shadow-xl overflow-hidden border-y-2 border-[#141416] relative select-none">
        <div className="bg-[#1d1d1f] py-0.5 border-b border-white/10">
          <SprocketRow count={11} inverted />
        </div>
        <div className="relative flex-1 min-h-0 flex items-stretch bg-[#1f1f21] px-2 py-1.5 gap-1.5">
          {/* Subtle peeking left & right film frame dividers */}
          <div className="w-1.5 rounded-r-sm bg-white/10 shrink-0" />
          <div className="flex-1 min-w-0 rounded-[6px] overflow-hidden bg-black ring-1 ring-black/60">
            <img src={src} alt={alt} draggable={false} className="w-full h-full object-cover block" />
          </div>
          <div className="w-1.5 rounded-l-sm bg-white/10 shrink-0" />
        </div>
        <div className="bg-[#1d1d1f] py-0.5 border-t border-white/10">
          <SprocketRow count={11} inverted />
        </div>
        {showCaption && caption && (
          <div className="bg-[#141416] text-[10px] font-mono text-stone-300 text-center py-0.5 px-2 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // 3. Vertical Film Gate (matches Rawpixel portrait black film gate with amber side barcode & triangle marks)
  if (frame === 'film-vertical-gate') {
    return (
      <div className="w-full h-full flex flex-col bg-[#0d0c0b] p-2.5 pt-3 shadow-xl rounded-[2px] relative select-none">
        <div className="relative flex-1 min-h-0 flex items-stretch gap-1.5">
          {/* Left optical edge markings */}
          <div className="w-3.5 flex flex-col justify-between items-center py-1 text-[8px] font-mono text-amber-300/80 shrink-0">
            <div className="flex flex-col gap-[2px] w-full px-0.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className="h-[2px] bg-amber-300/80 block" style={{ width: i % 2 === 0 ? '100%' : '65%' }} />
              ))}
            </div>
            <span className="[writing-mode:vertical-rl] tracking-widest opacity-80">{filmNumber}</span>
            <div className="flex flex-col gap-[2px] w-full px-0.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <span key={i} className="h-[1.5px] bg-amber-300/75 block" style={{ width: i % 3 === 0 ? '100%' : '55%' }} />
              ))}
            </div>
          </div>

          {/* Rounded Gate Aperture */}
          <div className="flex-1 min-w-0 rounded-[10px] overflow-hidden bg-black relative">
            <img src={src} alt={alt} draggable={false} className="w-full h-full object-cover block" />
          </div>

          {/* Right triangle & notch markings */}
          <div className="w-3 flex flex-col justify-between items-center py-2 text-amber-300/80 shrink-0">
            <span className="text-[9px] leading-none">▲</span>
            <div className="w-1.5 h-3 border-y border-amber-300/70" />
            <span className="text-[9px] leading-none">▲</span>
          </div>
        </div>
        {showCaption && caption && (
          <div className="text-[10px] font-mono text-amber-200/80 text-center pt-1.5 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // 4. 120 Medium-Format Square Negative Border (matches Adobe Stock top-right thin black frame with amber side marks)
  if (frame === 'film-120-square') {
    return (
      <div className="w-full h-full flex flex-col bg-[#0e0d0c] p-2 shadow-lg relative select-none">
        <div className="relative flex-1 min-h-0 flex items-stretch">
          {/* Thin amber edge register ticks */}
          <div className="pointer-events-none absolute -left-1.5 top-1/4 w-1 h-4 bg-amber-400/75 rounded-full" />
          <div className="pointer-events-none absolute -right-1.5 top-1/3 flex flex-col items-center gap-2 text-[7px] font-mono text-amber-400/80">
            <span>▶</span>
            <span className="[writing-mode:vertical-rl]">120</span>
            <span>▶</span>
          </div>
          <div className="w-full h-full overflow-hidden bg-black">
            <img src={src} alt={alt} draggable={false} className="w-full h-full object-cover block" />
          </div>
        </div>
        {showCaption && caption && (
          <div className="text-[10px] font-mono text-stone-300 text-center pt-1 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // 5. Distressed Darkroom Negative Scan (matches Adobe Stock bottom-right thin rough darkroom frame)
  if (frame === 'film-darkroom-negative') {
    return (
      <div className="w-full h-full flex flex-col bg-[#151413] p-[5px] rounded-[4px] shadow-lg relative select-none">
        <div
          className="relative flex-1 min-h-0 overflow-hidden rounded-[3px] bg-black"
          style={{
            boxShadow: 'inset 0 0 0 1.5px rgba(20,18,16,0.9), inset 0 0 14px rgba(0,0,0,0.38)',
          }}
        >
          <img src={src} alt={alt} draggable={false} className="w-full h-full object-cover block" />
          <div className="pointer-events-none absolute inset-0 film-grain opacity-35 mix-blend-screen" />
        </div>
        {showCaption && caption && (
          <div className="text-[10px] font-mono text-stone-300/90 text-center pt-1 px-1 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // 6. Classic Polaroid
  if (frame === 'polaroid') {
    return (
      <div className="w-full h-full flex flex-col bg-[#fdfcf9] p-2.5 pb-7 rounded-[3px] shadow-lg border border-black/10 relative select-none">
        <div className="flex-1 min-h-0 overflow-hidden bg-stone-200 rounded-[1px]">
          <img src={src} alt={alt} draggable={false} className="w-full h-full object-cover block" />
        </div>
        {showCaption && (
          <div
            className="absolute bottom-1.5 inset-x-3 text-center text-xs text-stone-600 truncate"
            style={{ fontFamily: "'Caveat', cursive", fontSize: '15px' }}
          >
            {caption || 'memory'}
          </div>
        )}
      </div>
    );
  }

  // 7. Soft Matte Gallery Frame
  if (frame === 'matte') {
    return (
      <div className="w-full h-full flex flex-col bg-white/95 p-3 rounded-2xl shadow-md border border-black/8 select-none">
        <div className="flex-1 min-h-0 overflow-hidden rounded-xl bg-stone-100">
          <img src={src} alt={alt} draggable={false} className="w-full h-full object-cover block" />
        </div>
        {showCaption && caption && (
          <div className="text-[11px] text-stone-500 italic text-center pt-1.5 truncate">
            {caption}
          </div>
        )}
      </div>
    );
  }

  // 8. Clean Borderless
  return (
    <div className="w-full h-full flex flex-col rounded-lg overflow-hidden shadow-md relative select-none">
      <img src={src} alt={alt} draggable={false} className="w-full h-full object-cover block" />
      {showCaption && caption && (
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/65 to-transparent text-white text-xs px-2.5 py-1.5 truncate">
          {caption}
        </div>
      )}
    </div>
  );
};
