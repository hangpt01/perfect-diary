import React, { useRef } from 'react';
import { RotateCw, Trash2, ArrowUp, ArrowDown, Crop } from 'lucide-react';
import type { CanvasBlock as CanvasBlockType, CoverPresetId, PageStyle } from '../types/diary';
import { getFontFamily } from '../data/themes';
import { DECORATIVE_ICONS } from '../data/icons';
import { FilmFrame } from './FilmFrame';
import { useMediaUrl } from '../hooks/useMediaUrl';

interface CanvasBlockProps {
  block: CanvasBlockType;
  date: string;
  coverPresetId: CoverPresetId;
  pageStyle: PageStyle;
  selected: boolean;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
  onChange: (updated: CanvasBlockType) => void;
  onDelete: () => void;
  onLayerChange: (dir: 'front' | 'back') => void;
  onOpenCrop?: () => void;
}

export const CanvasBlock: React.FC<CanvasBlockProps> = ({
  block,
  date,
  coverPresetId,
  pageStyle,
  selected,
  canvasRef,
  onSelect,
  onChange,
  onDelete,
  onLayerChange,
  onOpenCrop,
}) => {
  const blockRef = useRef<HTMLDivElement | null>(null);

  const startDrag = (e: React.PointerEvent) => {
    // Allow normal editing inside textarea without initiating drag
    const target = e.target as HTMLElement;
    if (target.tagName === 'TEXTAREA' || target.closest('[data-handle]')) return;

    e.stopPropagation();
    onSelect();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = block.x;
    const origY = block.y;

    const onMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - startY) / rect.height) * 100;
      const nextX = Math.max(-5, Math.min(95, origX + dxPct));
      const nextY = Math.max(-5, Math.min(95, origY + dyPct));
      onChange({ ...block, x: Number(nextX.toFixed(2)), y: Number(nextY.toFixed(2)) });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResize = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = block.width;
    const origH = block.height;

    const onMove = (ev: PointerEvent) => {
      const dwPct = ((ev.clientX - startX) / rect.width) * 100;
      const dhPct = ((ev.clientY - startY) / rect.height) * 100;
      const minW = block.type === 'icon' ? 4 : 14;
      const minH = block.type === 'icon' ? 5 : 10;

      // Keep photos proportional when dragging the corner handle so cropped/original images never stretch!
      if (block.type === 'photo' && (block.crop || (block.imageFit || 'contain') === 'contain')) {
        const scale = Math.max(0.25, (origW + dwPct) / Math.max(1, origW));
        let nextW = origW * scale;
        let nextH = origH * scale;
        if (nextW > 90) {
          const clamp = 90 / nextW;
          nextW *= clamp;
          nextH *= clamp;
        }
        if (nextH > 90) {
          const clamp = 90 / nextH;
          nextW *= clamp;
          nextH *= clamp;
        }
        if (nextW < minW) {
          const clamp = minW / nextW;
          nextW *= clamp;
          nextH *= clamp;
        }
        onChange({ ...block, width: Number(nextW.toFixed(2)), height: Number(nextH.toFixed(2)) });
        return;
      }

      const nextW = Math.max(minW, Math.min(92, origW + dwPct));
      const nextH = Math.max(minH, Math.min(92, origH + dhPct));
      onChange({ ...block, width: Number(nextW.toFixed(2)), height: Number(nextH.toFixed(2)) });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startRotate = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const el = blockRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;

    const onMove = (ev: PointerEvent) => {
      const angleRad = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      let deg = Math.round((angleRad * 180) / Math.PI + 90);
      // Snap lightly near 0 degrees
      if (Math.abs(deg) <= 3) deg = 0;
      onChange({ ...block, rotation: deg });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      ref={blockRef}
      onPointerDown={startDrag}
      style={{
        position: 'absolute',
        left: `${block.x}%`,
        top: `${block.y}%`,
        width: `${block.width}%`,
        height: `${block.height}%`,
        transform: `rotate(${block.rotation}deg)`,
        zIndex: block.zIndex,
      }}
      className={`group select-none touch-none transition-shadow ${
        selected
          ? 'ring-[1.5px] ring-[#f3bfd3] ring-offset-1 ring-offset-transparent rounded-lg shadow-[0_0_0_3px_rgba(248,214,228,0.28)]'
          : 'hover:ring-1 hover:ring-stone-400/35 rounded-lg'
      }`}
    >
      {/* Drag bar + quick controls when selected */}
      {selected && (
        <div
          data-handle="toolbar"
          className="absolute -top-9 left-0 flex items-center gap-1 bg-stone-800/85 text-white text-[11px] px-2.5 py-1 rounded-full shadow-md backdrop-blur-md z-50 whitespace-nowrap"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span
            onPointerDown={startDrag}
            className="cursor-grab active:cursor-grabbing px-1 text-stone-300 hover:text-white"
            title="Drag block"
          >
            ⋮⋮
          </span>
          {block.type === 'photo' && onOpenCrop && (
            <button
              type="button"
              onClick={onOpenCrop}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-[#fbd3e4] transition-colors cursor-pointer mr-0.5"
              title="Crop photo to any ratio"
            >
              <Crop className="w-3 h-3" />
              <span>Crop</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onLayerChange('front')}
            className="p-0.5 hover:text-[#fbd3e4] transition-colors cursor-pointer"
            title="Bring forward"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onLayerChange('back')}
            className="p-0.5 hover:text-[#fbd3e4] transition-colors cursor-pointer"
            title="Send backward"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onPointerDown={startRotate}
            className="p-0.5 hover:text-[#fbd3e4] transition-colors cursor-grab"
            title="Drag to rotate"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-0.5 hover:text-rose-300 transition-colors cursor-pointer ml-0.5"
            title="Delete block"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Block Body */}
      {block.type === 'text' && (
        <div
          className="w-full h-full flex flex-col cursor-move p-1.5 rounded-md"
          style={{
            backgroundColor: block.highlightColor || 'transparent',
          }}
        >
          <textarea
            value={block.content}
            onFocus={onSelect}
            onChange={(e) => onChange({ ...block, content: e.target.value })}
            placeholder="Write or speak your thoughts here..."
            spellCheck
            style={{
              fontFamily: getFontFamily(block.fontId),
              fontSize: `${block.fontSize}px`,
              color: block.color,
              textAlign: block.align,
              fontWeight: block.bold ? 700 : 400,
              fontStyle: block.italic ? 'italic' : 'normal',
            }}
            className="w-full h-full resize-none bg-transparent border-0 outline-none leading-relaxed placeholder:opacity-45 cursor-text"
          />
        </div>
      )}

      {block.type === 'photo' && (
        <PhotoBlockRenderer
          block={block}
          date={date}
          coverPresetId={coverPresetId}
          pageStyle={pageStyle}
        />
      )}

      {block.type === 'icon' && (
        <div
          className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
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

      {/* Resize corner handle (larger hit target on iPad/touch) */}
      {selected && (
        <div
          data-handle="resize"
          onPointerDown={startResize}
          title="Drag to resize"
          className="absolute -bottom-2 -right-2 sm:-bottom-1.5 sm:-right-1.5 w-5 h-5 sm:w-3.5 sm:h-3.5 rounded-full bg-white border-2 border-[#ebaec7] shadow-sm cursor-nwse-resize touch-none z-50"
        />
      )}
    </div>
  );
};

const PhotoBlockRenderer: React.FC<{
  block: Extract<CanvasBlockType, { type: 'photo' }>;
  date: string;
  coverPresetId: CoverPresetId;
  pageStyle: PageStyle;
}> = ({ block, date, coverPresetId, pageStyle }) => {
  const mediaUrl = useMediaUrl(date, block.filename);
  if (!mediaUrl) {
    return (
      <div className="w-full h-full rounded-lg bg-black/10 animate-pulse flex items-center justify-center text-[11px] opacity-60">
        Loading photo…
      </div>
    );
  }
  return (
    <div className="w-full h-full cursor-grab active:cursor-grabbing">
      <FilmFrame
        src={mediaUrl}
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
        pageStyle={pageStyle}
      />
    </div>
  );
};
