import React, { useRef, useState } from 'react';
import { X, Check, RotateCcw, Crop } from 'lucide-react';
import type { PhotoCropRect } from '../types/diary';

interface PhotoCropModalProps {
  src: string;
  initialCrop?: PhotoCropRect;
  onApply: (crop: PhotoCropRect | undefined, naturalAspect: number) => void;
  onClose: () => void;
}

type HandleKind = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e';

const FULL_CROP: PhotoCropRect = { x: 0, y: 0, width: 100, height: 100 };

const RATIO_PRESETS: Array<{ label: string; ratio: number | null }> = [
  { label: 'Free', ratio: null },
  { label: 'Original', ratio: -1 },
  { label: '1:1', ratio: 1 },
  { label: '4:5', ratio: 4 / 5 },
  { label: '3:4', ratio: 3 / 4 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '16:9', ratio: 16 / 9 },
];

export const PhotoCropModal: React.FC<PhotoCropModalProps> = ({
  src,
  initialCrop,
  onApply,
  onClose,
}) => {
  const [crop, setCrop] = useState<PhotoCropRect>(initialCrop || FULL_CROP);
  const [naturalAspect, setNaturalAspect] = useState<number>(1.33);
  const imgBoxRef = useRef<HTMLDivElement | null>(null);

  const applyRatioPreset = (ratio: number | null) => {
    if (ratio === null) return;
    if (ratio === -1) {
      setCrop(FULL_CROP);
      return;
    }
    // Fit largest centered crop matching `ratio` inside the image of `naturalAspect`
    // croppedAspect = naturalAspect * (w / h) => w / h = ratio / naturalAspect
    const rel = ratio / naturalAspect;
    let w = 100;
    let h = 100 / rel;
    if (h > 100) {
      h = 100;
      w = 100 * rel;
    }
    w = Math.max(10, Math.min(100, Number(w.toFixed(2))));
    h = Math.max(10, Math.min(100, Number(h.toFixed(2))));
    setCrop({
      x: Number(((100 - w) / 2).toFixed(2)),
      y: Number(((100 - h) / 2).toFixed(2)),
      width: w,
      height: h,
    });
  };

  const startDrag = (kind: HandleKind) => (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const box = imgBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { ...crop };
    const MIN_SIZE = 8;

    const onMove = (ev: PointerEvent) => {
      const dx = ((ev.clientX - startX) / rect.width) * 100;
      const dy = ((ev.clientY - startY) / rect.height) * 100;

      if (kind === 'move') {
        const nx = Math.max(0, Math.min(100 - orig.width, orig.x + dx));
        const ny = Math.max(0, Math.min(100 - orig.height, orig.y + dy));
        setCrop({
          ...orig,
          x: Number(nx.toFixed(2)),
          y: Number(ny.toFixed(2)),
        });
        return;
      }

      let left = orig.x;
      let top = orig.y;
      let right = orig.x + orig.width;
      let bottom = orig.y + orig.height;

      if (kind.includes('w')) {
        left = Math.max(0, Math.min(right - MIN_SIZE, orig.x + dx));
      }
      if (kind.includes('e')) {
        right = Math.min(100, Math.max(left + MIN_SIZE, orig.x + orig.width + dx));
      }
      if (kind.includes('n')) {
        top = Math.max(0, Math.min(bottom - MIN_SIZE, orig.y + dy));
      }
      if (kind.includes('s')) {
        bottom = Math.min(100, Math.max(top + MIN_SIZE, orig.y + orig.height + dy));
      }

      setCrop({
        x: Number(left.toFixed(2)),
        y: Number(top.toFixed(2)),
        width: Number((right - left).toFixed(2)),
        height: Number((bottom - top).toFixed(2)),
      });
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleConfirm = () => {
    const isFull =
      crop.x <= 0.5 && crop.y <= 0.5 && crop.width >= 99.5 && crop.height >= 99.5;
    onApply(isFull ? undefined : crop, naturalAspect);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[92vh] text-stone-800">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
          <div>
            <h2 className="text-base font-semibold inline-flex items-center gap-2">
              <Crop className="w-4 h-4 text-rose-400" />
              Crop Photo (Any Ratio)
            </h2>
            <p className="text-xs text-stone-500">
              Drag any edge or corner to select the exact part of the photo you want to keep.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Ratio Pills */}
        <div className="px-5 py-2.5 bg-stone-50 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {RATIO_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyRatioPreset(p.ratio)}
                className="px-2.5 py-1 rounded-full text-xs font-medium bg-white border border-stone-200 hover:border-rose-300 hover:bg-rose-50/50 text-stone-700 transition-colors cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setCrop(FULL_CROP)}
            className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Interactive Image Crop Stage */}
        <div className="flex-1 bg-stone-900 p-5 flex items-center justify-center overflow-hidden min-h-[300px]">
          <div
            ref={imgBoxRef}
            className="relative inline-block select-none touch-none max-w-full max-h-[55vh]"
          >
            <img
              src={src}
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                  setNaturalAspect(img.naturalWidth / img.naturalHeight);
                }
              }}
              className="block max-w-full max-h-[55vh] w-auto h-auto pointer-events-none"
            />

            {/* Dimmed outside overlays (4 bands around crop rectangle) */}
            <div
              className="pointer-events-none absolute left-0 right-0 top-0 bg-black/55"
              style={{ height: `${crop.y}%` }}
            />
            <div
              className="pointer-events-none absolute left-0 right-0 bottom-0 bg-black/55"
              style={{ height: `${Math.max(0, 100 - crop.y - crop.height)}%` }}
            />
            <div
              className="pointer-events-none absolute left-0 bg-black/55"
              style={{
                top: `${crop.y}%`,
                height: `${crop.height}%`,
                width: `${crop.x}%`,
              }}
            />
            <div
              className="pointer-events-none absolute right-0 bg-black/55"
              style={{
                top: `${crop.y}%`,
                height: `${crop.height}%`,
                width: `${Math.max(0, 100 - crop.x - crop.width)}%`,
              }}
            />

            {/* Draggable Crop Box */}
            <div
              onPointerDown={startDrag('move')}
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.width}%`,
                height: `${crop.height}%`,
              }}
              className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35)] cursor-move touch-none"
            >
              {/* Rule-of-thirds guides */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/25" />
                ))}
              </div>

              {/* 4 Corner Handles (generous hit area for iPad touch!) */}
              <div
                onPointerDown={startDrag('nw')}
                className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full bg-white border-2 border-rose-300 shadow cursor-nwse-resize touch-none"
              />
              <div
                onPointerDown={startDrag('ne')}
                className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-white border-2 border-rose-300 shadow cursor-nesw-resize touch-none"
              />
              <div
                onPointerDown={startDrag('sw')}
                className="absolute -bottom-2.5 -left-2.5 w-5 h-5 rounded-full bg-white border-2 border-rose-300 shadow cursor-nesw-resize touch-none"
              />
              <div
                onPointerDown={startDrag('se')}
                className="absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full bg-white border-2 border-rose-300 shadow cursor-nwse-resize touch-none"
              />

              {/* 4 Edge Handles */}
              <div
                onPointerDown={startDrag('n')}
                className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-3 rounded-full bg-white/95 shadow cursor-ns-resize touch-none"
              />
              <div
                onPointerDown={startDrag('s')}
                className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-3 rounded-full bg-white/95 shadow cursor-ns-resize touch-none"
              />
              <div
                onPointerDown={startDrag('w')}
                className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-8 rounded-full bg-white/95 shadow cursor-ew-resize touch-none"
              />
              <div
                onPointerDown={startDrag('e')}
                className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-8 rounded-full bg-white/95 shadow cursor-ew-resize touch-none"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-stone-100 bg-stone-50/60 flex items-center justify-between gap-2">
          <span className="text-[11px] text-stone-500">
            Non-destructive — your original full-resolution photo is always preserved.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-stone-600 hover:bg-stone-200/70 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Apply Crop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
