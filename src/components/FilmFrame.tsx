import React, { useLayoutEffect, useRef, useState } from 'react';
import type { CoverPresetId, FilmFrameStyle, PageStyle, PhotoCropRect } from '../types/diary';
import { getCoverPreset } from '../data/themes';

interface FilmFrameProps {
  src: string;
  frame: FilmFrameStyle;
  caption?: string;
  showCaption?: boolean;
  filmNumber?: string;
  alt?: string;
  naturalAspect?: number;
  crop?: PhotoCropRect;
  borderThickness?: number; // 4..28 px (default 12)
  imageFit?: 'contain' | 'cover';
  zoom?: number;
  focusX?: number;
  focusY?: number;
  coverPresetId?: CoverPresetId;
  pageStyle?: PageStyle;
  mini?: boolean; // Compact mode for live sidebar thumbnails
}

/**
 * Pixel overhead (horizontal chrome, vertical chrome) added by each frame around the photo aperture.
 * Dynamically scales with `borderThickness` so changing thickness NEVER stretches or distorts the image!
 */
function getFrameChrome(
  frame: FilmFrameStyle,
  showCaption: boolean,
  thickness: number
): { x: number; y: number } {
  const capH = showCaption ? 22 : 0;
  const pad2 = thickness * 2;
  switch (frame) {
    case 'white-gallery':
    case 'matte':
      return { x: pad2, y: pad2 + capH };
    case 'page-match-frame':
    case 'pastel-pink-frame':
    case 'pastel-blue-frame':
    case 'pastel-green-frame':
    case 'pastel-lilac-frame':
    case 'theme-match-frame':
      return { x: pad2 + 4, y: pad2 + 4 + capH };
    case 'polaroid':
      return { x: pad2, y: thickness + Math.max(26, thickness * 2.2) };
    case 'film-white-35mm':
    case 'film-35mm-horizontal':
      return { x: 18, y: 58 + capH };
    case 'film-35mm-strip':
      return { x: 28, y: 50 + capH };
    case 'film-vertical-gate':
      return { x: 52, y: 24 + capH };
    case 'film-120-square':
      return { x: Math.max(8, thickness * 1.5), y: Math.max(8, thickness * 1.5) + capH };
    case 'film-darkroom-negative':
      return { x: Math.max(6, thickness), y: Math.max(6, thickness) + capH };
    case 'clean':
    default:
      return { x: 0, y: 0 };
  }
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
    <div
      className={`flex items-center justify-between ${
        mini ? 'px-1 py-0.5 gap-0.5' : 'px-2 py-1 gap-1.5'
      } select-none`}
    >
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
  showCaption = false,
  filmNumber = '23A',
  alt = 'Diary photo',
  naturalAspect,
  crop,
  borderThickness = 12,
  imageFit = 'contain',
  zoom = 1,
  focusX = 50,
  focusY = 50,
  coverPresetId = 'pastel-pink',
  pageStyle,
  mini = false,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number } | null>(null);
  const [detectedAspect, setDetectedAspect] = useState<number | null>(null);
  const thickness = Math.max(4, Math.min(28, borderThickness));

  useLayoutEffect(() => {
    if (mini) return;
    const el = outerRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize((prev) =>
          prev && Math.abs(prev.w - rect.width) < 0.5 && Math.abs(prev.h - rect.height) < 0.5
            ? prev
            : { w: rect.width, h: rect.height }
        );
      }
    };

    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [mini]);

  const numNext = filmNumber.replace(/\d+/, (d) => String(Number(d) + 1));
  const cover = getCoverPreset(coverPresetId);

  const baseAspect = detectedAspect || naturalAspect || 1.33;
  const targetPhotoAspect =
    crop && crop.width > 0 && crop.height > 0
      ? baseAspect * (crop.width / crop.height)
      : baseAspect;

  // Should the frame tightly hug the exact photo/crop ratio?
  // Always hug when cropped OR in Full Photo (no-crop) mode! Only fill the arbitrary box when user explicitly chose "Fill Frame" without a custom crop.
  const shouldHugPhotoRatio = !mini && (Boolean(crop) || (imageFit !== 'cover' && zoom <= 1.01));

  // Compute exact pixel dimensions for the photo aperture so the border adjusts around the photo—NEVER stretching the photo!
  let apertureStyle: React.CSSProperties | undefined;
  let frameSizeStyle: React.CSSProperties | undefined;

  if (shouldHugPhotoRatio && boxSize) {
    const chrome = getFrameChrome(
      frame,
      Boolean(showCaption && (caption || frame === 'polaroid')),
      thickness
    );
    const maxApW = Math.max(24, boxSize.w - chrome.x);
    const maxApH = Math.max(24, boxSize.h - chrome.y);

    let apW = maxApW;
    let apH = apW / targetPhotoAspect;
    if (apH > maxApH) {
      apH = maxApH;
      apW = apH * targetPhotoAspect;
    }

    apertureStyle = {
      width: `${Math.round(apW)}px`,
      height: `${Math.round(apH)}px`,
      flex: 'none',
    };
    frameSizeStyle = {
      width: `${Math.round(apW + chrome.x)}px`,
      maxWidth: '100%',
      maxHeight: '100%',
    };
  }

  const effectiveFit: 'contain' | 'cover' = mini ? 'cover' : zoom > 1.01 ? 'cover' : imageFit;

  const imgStyle: React.CSSProperties = {
    objectFit: shouldHugPhotoRatio ? 'cover' : effectiveFit,
    objectPosition: `${focusX}% ${focusY}%`,
    transform: zoom > 1.01 && !mini ? `scale(${zoom})` : undefined,
    transformOrigin: `${focusX}% ${focusY}%`,
  };

  const handleImgLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      const ratio = img.naturalWidth / img.naturalHeight;
      setDetectedAspect((prev) => (prev && Math.abs(prev - ratio) < 0.002 ? prev : ratio));
    }
  };

  const renderImg = (bgClass = 'bg-transparent') => {
    if (crop && !mini && crop.width > 0 && crop.height > 0) {
      return (
        <div className={`w-full h-full overflow-hidden relative ${bgClass}`}>
          <img
            src={src}
            alt={alt}
            draggable={false}
            onLoad={handleImgLoad}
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
          onLoad={handleImgLoad}
          style={imgStyle}
          className="w-full h-full block transition-transform duration-150"
        />
      </div>
    );
  };

  const wrapFrame = (content: React.ReactNode) => {
    if (mini) return <div className="w-full h-full">{content}</div>;
    return (
      <div ref={outerRef} className="w-full h-full flex items-center justify-center">
        {content}
      </div>
    );
  };

  const cardBaseSize = shouldHugPhotoRatio ? '' : 'w-full h-full';
  const apFlexClass = shouldHugPhotoRatio ? '' : 'flex-1 min-h-0';

  // Harmonized tonal colors derived from the active page theme (similar family, softly lifted off the page!)
  const pageFrom =
    pageStyle?.backgroundType === 'gradient'
      ? pageStyle.gradientFrom
      : pageStyle?.solidColor || '#F7E8F0';
  const pageTo =
    pageStyle?.backgroundType === 'gradient'
      ? pageStyle.gradientTo
      : pageStyle?.solidColor || '#FDF6F9';
  const pageIsDark = Boolean(pageStyle?.isDark);
  const pageMatchBg = pageIsDark
    ? `linear-gradient(145deg, color-mix(in srgb, ${pageFrom} 72%, #ffffff 28%) 0%, color-mix(in srgb, ${pageTo} 68%, #ffffff 32%) 100%)`
    : `linear-gradient(145deg, color-mix(in srgb, ${pageFrom} 38%, #ffffff 62%) 0%, color-mix(in srgb, ${pageTo} 32%, #ffffff 68%) 100%)`;
  const pageMatchEdge = pageIsDark
    ? 'rgba(255, 255, 255, 0.22)'
    : `color-mix(in srgb, ${pageFrom} 68%, #8f848c 32%)`;

  const softShadow = '0 10px 26px rgba(32, 24, 30, 0.09), 0 2px 6px rgba(32, 24, 30, 0.05)';
  const padPx = mini ? 5 : thickness;

  // --- 1. Crisp White Gallery Border ---
  if (frame === 'white-gallery') {
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          padding: `${padPx}px`,
          boxShadow: softShadow,
        }}
        className={`${cardBaseSize} flex flex-col bg-white/98 ${
          mini ? 'rounded-[4px]' : 'rounded-[6px]'
        } border border-black/5 select-none`}
      >
        <div style={apertureStyle} className={`${apFlexClass} overflow-hidden bg-stone-50/70 rounded-[2px]`}>
          {renderImg('bg-stone-50/70')}
        </div>
        {!mini && showCaption && caption && (
          <div className="text-[11px] text-stone-500 text-center pt-1.5 truncate">{caption}</div>
        )}
      </div>
    );
  }

  // --- 1b. Harmonized "Match Page" Tonal Border (similar family, smoothly lifted off page!) ---
  if (frame === 'page-match-frame') {
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          padding: `${padPx}px`,
          background: pageMatchBg,
          border: `1px solid ${pageMatchEdge}`,
          boxShadow: pageIsDark
            ? '0 12px 28px rgba(0, 0, 0, 0.32)'
            : softShadow,
        }}
        className={`${cardBaseSize} flex flex-col ${
          mini ? 'rounded-md' : 'rounded-xl'
        } select-none`}
      >
        <div
          className={`${apFlexClass} overflow-hidden rounded-[6px] p-[2px]`}
          style={{ background: pageIsDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.88)' }}
        >
          <div style={apertureStyle} className="w-full h-full overflow-hidden rounded-[4px]">
            {renderImg(pageIsDark ? 'bg-black/20' : 'bg-white/60')}
          </div>
        </div>
        {!mini && showCaption && caption && (
          <div
            className="text-center pt-1.5 truncate opacity-85"
            style={{
              color: pageStyle?.defaultTextColor || '#3D2F27',
              fontFamily: "'Dancing Script', cursive",
              fontSize: '15px',
            }}
          >
            {caption}
          </div>
        )}
      </div>
    );
  }

  // --- 2. White 35mm Light Film Border ---
  if (frame === 'film-white-35mm') {
    return wrapFrame(
      <div
        style={frameSizeStyle}
        className={`${cardBaseSize} flex flex-col bg-[#fdfcf9] rounded-[4px] shadow-md overflow-hidden border border-stone-300/80 relative select-none`}
      >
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
        <div
          style={apertureStyle}
          className={`relative ${apFlexClass} ${
            mini ? 'mx-1 my-0.5' : 'mx-2 my-0.5'
          } overflow-hidden rounded-[2px] border border-stone-200/80 bg-stone-50`}
        >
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
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          padding: `${padPx}px`,
          background: cover.background,
          border: `1px solid ${cover.spineColor}`,
          boxShadow: softShadow,
        }}
        className={`${cardBaseSize} flex flex-col ${
          mini ? 'rounded-md' : 'rounded-xl'
        } select-none`}
      >
        <div className={`${apFlexClass} overflow-hidden rounded-[5px] bg-white/85 p-[2px]`}>
          <div style={apertureStyle} className="w-full h-full overflow-hidden rounded-[3px] bg-white/60">
            {renderImg('bg-white/50')}
          </div>
        </div>
        {!mini && showCaption && caption && (
          <div
            className="text-center pt-1.5 truncate opacity-85"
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
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          padding: `${padPx}px`,
          background: 'linear-gradient(145deg, #FDEAF2 0%, #FAD8E7 100%)',
          boxShadow: softShadow,
        }}
        className={`${cardBaseSize} flex flex-col ${
          mini ? 'rounded-md' : 'rounded-xl'
        } border border-[#f2c9da]/80 select-none`}
      >
        <div className={`${apFlexClass} overflow-hidden rounded-[5px] bg-white/95 p-[2px]`}>
          <div style={apertureStyle} className="w-full h-full overflow-hidden rounded-[3px]">
            {renderImg('bg-[#fff8fb]')}
          </div>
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
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          padding: `${padPx}px`,
          background: 'linear-gradient(145deg, #E5F4FF 0%, #D1E9FD 100%)',
          boxShadow: softShadow,
        }}
        className={`${cardBaseSize} flex flex-col ${
          mini ? 'rounded-md' : 'rounded-xl'
        } border border-[#c2e0f8]/80 select-none`}
      >
        <div className={`${apFlexClass} overflow-hidden rounded-[5px] bg-white/95 p-[2px]`}>
          <div style={apertureStyle} className="w-full h-full overflow-hidden rounded-[3px]">
            {renderImg('bg-[#f7fbff]')}
          </div>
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
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          padding: `${padPx}px`,
          background: 'linear-gradient(145deg, #E4F8EA 0%, #CFF0D9 100%)',
          boxShadow: softShadow,
        }}
        className={`${cardBaseSize} flex flex-col ${
          mini ? 'rounded-md' : 'rounded-xl'
        } border border-[#bce6c8]/80 select-none`}
      >
        <div className={`${apFlexClass} overflow-hidden rounded-[5px] bg-white/95 p-[2px]`}>
          <div style={apertureStyle} className="w-full h-full overflow-hidden rounded-[3px]">
            {renderImg('bg-[#f6fdf8]')}
          </div>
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
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          padding: `${padPx}px`,
          background: 'linear-gradient(145deg, #F4EBFF 0%, #EAD8FF 100%)',
          boxShadow: softShadow,
        }}
        className={`${cardBaseSize} flex flex-col ${
          mini ? 'rounded-md' : 'rounded-xl'
        } border border-[#e0ccf7]/80 select-none`}
      >
        <div className={`${apFlexClass} overflow-hidden rounded-[5px] bg-white/95 p-[2px]`}>
          <div style={apertureStyle} className="w-full h-full overflow-hidden rounded-[3px]">
            {renderImg('bg-[#faf5ff]')}
          </div>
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
    const polaroidBottom = mini ? 10 : Math.max(26, Math.round(thickness * 2.2));
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          paddingTop: `${padPx}px`,
          paddingLeft: `${padPx}px`,
          paddingRight: `${padPx}px`,
          paddingBottom: `${polaroidBottom}px`,
          boxShadow: softShadow,
        }}
        className={`${cardBaseSize} flex flex-col bg-[#fdfcf9] rounded-[4px] border border-black/6 relative select-none`}
      >
        <div style={apertureStyle} className={`${apFlexClass} overflow-hidden bg-stone-100 rounded-[2px]`}>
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
    return wrapFrame(
      <div
        style={{
          ...frameSizeStyle,
          padding: `${padPx}px`,
          boxShadow: softShadow,
        }}
        className={`${cardBaseSize} flex flex-col bg-white/95 ${
          mini ? 'rounded-lg' : 'rounded-2xl'
        } border border-black/5 select-none`}
      >
        <div
          style={apertureStyle}
          className={`${apFlexClass} overflow-hidden ${mini ? 'rounded-md' : 'rounded-xl'} bg-stone-50`}
        >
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
    return wrapFrame(
      <div
        style={frameSizeStyle}
        className={`${cardBaseSize} flex flex-col bg-[#12100f] rounded-[3px] shadow-xl overflow-hidden border border-black/80 relative select-none`}
      >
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

        <div
          style={apertureStyle}
          className={`relative ${apFlexClass} ${
            mini ? 'mx-1 my-0.5' : 'mx-1.5 my-0.5'
          } overflow-hidden rounded-[2px] bg-black`}
        >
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
    return wrapFrame(
      <div
        style={frameSizeStyle}
        className={`${cardBaseSize} flex flex-col bg-[#222224] shadow-xl overflow-hidden border-y-2 border-[#141416] relative select-none`}
      >
        <div className="bg-[#1d1d1f] py-0.5 border-b border-white/10">
          <SprocketRow count={11} tone="strip" mini={mini} />
        </div>
        <div
          className={`relative ${apFlexClass} flex items-stretch bg-[#1f1f21] ${
            mini ? 'px-1 py-0.5 gap-0.5' : 'px-2 py-1.5 gap-1.5'
          }`}
        >
          <div className="w-1 rounded-r-sm bg-white/10 shrink-0" />
          <div style={apertureStyle} className="flex-1 min-w-0 rounded-[4px] overflow-hidden bg-black ring-1 ring-black/60">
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
    return wrapFrame(
      <div
        style={frameSizeStyle}
        className={`${cardBaseSize} flex flex-col bg-[#0d0c0b] ${
          mini ? 'p-1' : 'p-2.5 pt-3'
        } shadow-xl rounded-[2px] relative select-none`}
      >
        <div className={`relative ${apFlexClass} flex items-stretch gap-1`}>
          <div
            className={`${
              mini ? 'w-1.5' : 'w-3.5'
            } flex flex-col justify-between items-center py-0.5 text-[8px] font-mono text-amber-300/80 shrink-0`}
          >
            <div className="flex flex-col gap-[2px] w-full px-0.5">
              {Array.from({ length: mini ? 3 : 6 }).map((_, i) => (
                <span
                  key={i}
                  className="h-[1.5px] bg-amber-300/80 block"
                  style={{ width: i % 2 === 0 ? '100%' : '65%' }}
                />
              ))}
            </div>
            {!mini && <span className="[writing-mode:vertical-rl] tracking-widest opacity-80">{filmNumber}</span>}
            <div className="flex flex-col gap-[2px] w-full px-0.5">
              {Array.from({ length: mini ? 3 : 8 }).map((_, i) => (
                <span
                  key={i}
                  className="h-[1.5px] bg-amber-300/75 block"
                  style={{ width: i % 3 === 0 ? '100%' : '55%' }}
                />
              ))}
            </div>
          </div>

          <div
            style={apertureStyle}
            className={`flex-1 min-w-0 ${mini ? 'rounded-[4px]' : 'rounded-[10px]'} overflow-hidden bg-black relative`}
          >
            {renderImg('bg-black')}
          </div>

          <div
            className={`${
              mini ? 'w-1.5' : 'w-3'
            } flex flex-col justify-between items-center py-1 text-amber-300/80 shrink-0`}
          >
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
    const p120 = mini ? 4 : Math.max(4, Math.round(thickness * 0.75));
    return wrapFrame(
      <div
        style={{ ...frameSizeStyle, padding: `${p120}px` }}
        className={`${cardBaseSize} flex flex-col bg-[#0e0d0c] shadow-lg relative select-none`}
      >
        <div className={`relative ${apFlexClass} flex items-stretch`}>
          <div className="pointer-events-none absolute -left-1 top-1/4 w-0.5 h-3 bg-amber-400/75 rounded-full" />
          {!mini && (
            <div className="pointer-events-none absolute -right-1.5 top-1/3 flex flex-col items-center gap-2 text-[7px] font-mono text-amber-400/80">
              <span>▶</span>
              <span className="[writing-mode:vertical-rl]">120</span>
              <span>▶</span>
            </div>
          )}
          <div style={apertureStyle} className="w-full h-full overflow-hidden bg-black">
            {renderImg('bg-black')}
          </div>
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
    const pNeg = mini ? 3 : Math.max(3, Math.round(thickness * 0.5));
    return wrapFrame(
      <div
        style={{ ...frameSizeStyle, padding: `${pNeg}px` }}
        className={`${cardBaseSize} flex flex-col bg-[#151413] rounded-[4px] shadow-lg relative select-none`}
      >
        <div
          style={{
            ...apertureStyle,
            boxShadow: 'inset 0 0 0 1.5px rgba(20,18,16,0.9), inset 0 0 14px rgba(0,0,0,0.38)',
          }}
          className={`relative ${apFlexClass} overflow-hidden rounded-[3px] bg-black`}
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
  return wrapFrame(
    <div
      style={apertureStyle}
      className={`${cardBaseSize} flex flex-col rounded-lg overflow-hidden shadow-md relative select-none`}
    >
      {renderImg('bg-transparent')}
      {!mini && showCaption && caption && (
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/65 to-transparent text-white text-xs px-2.5 py-1.5 truncate">
          {caption}
        </div>
      )}
    </div>
  );
};
