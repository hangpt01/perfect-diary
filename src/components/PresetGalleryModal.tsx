import React, { useState } from 'react';
import { X, GripVertical, Check, Sparkles } from 'lucide-react';
import type { ThemePresetId } from '../types/diary';
import { THEME_PRESETS, getPreset } from '../data/themes';

interface PresetGalleryModalProps {
  favoritePresets: ThemePresetId[];
  activePresetId: ThemePresetId;
  onUpdateFavorites: (next: ThemePresetId[]) => void;
  onApplyPreset: (id: ThemePresetId) => void;
  onClose: () => void;
}

export const PresetGalleryModal: React.FC<PresetGalleryModalProps> = ({
  favoritePresets,
  activePresetId,
  onUpdateFavorites,
  onApplyPreset,
  onClose,
}) => {
  const [draggingId, setDraggingId] = useState<ThemePresetId | null>(null);
  const [dropSlotIdx, setDropSlotIdx] = useState<number | null>(null);
  const [filter, setFilter] = useState<'all' | 'pastel' | 'scenic' | 'classic' | 'dark'>('all');

  const slots: ThemePresetId[] = favoritePresets.slice(0, 8);

  const handleDropOnSlot = (slotIndex: number) => {
    if (!draggingId) return;
    const next = [...slots];
    const existingIdx = next.indexOf(draggingId);
    if (existingIdx !== -1) {
      // Swap positions if already inside the 8 favorites
      const temp = next[slotIndex];
      next[slotIndex] = draggingId;
      next[existingIdx] = temp;
    } else {
      // Replace that slot with the dragged preset
      next[slotIndex] = draggingId;
    }
    onUpdateFavorites(next);
    setDraggingId(null);
    setDropSlotIdx(null);
  };

  const quickPinPreset = (id: ThemePresetId) => {
    if (slots.includes(id)) {
      onApplyPreset(id);
      return;
    }
    // Replace the last slot if clicking quick-pin
    const next = [...slots.slice(0, 7), id];
    onUpdateFavorites(next);
    onApplyPreset(id);
  };

  const filteredPresets =
    filter === 'all' ? THEME_PRESETS : THEME_PRESETS.filter((p) => p.category === filter);

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#fcfbfa] rounded-3xl shadow-2xl border border-stone-200 max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200/80 bg-white">
          <div>
            <h2
              className="text-lg font-semibold text-stone-800 inline-flex items-center gap-2"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              <Sparkles className="w-4 h-4 text-rose-300" />
              Page Preset Gallery &amp; Your Favorite 8
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Drag any preset below onto one of your 8 favorite quick-slots (or reorder your 8 slots by dragging!).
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

        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* Pinned 8 Favorite Drop Slots */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold text-stone-700">Your 8 Quick-Access Sidebar Presets</span>
              <span className="text-[11px] text-stone-400">Drop a theme onto any slot to swap</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {slots.map((id, idx) => {
                const preset = getPreset(id);
                const isOver = dropSlotIdx === idx;
                return (
                  <div
                    key={`${id}-${idx}`}
                    draggable
                    onDragStart={() => setDraggingId(id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDropSlotIdx(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDropSlotIdx(idx);
                    }}
                    onDragLeave={() => setDropSlotIdx((cur) => (cur === idx ? null : cur))}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropOnSlot(idx);
                    }}
                    onClick={() => onApplyPreset(id)}
                    className={`p-2 rounded-xl border transition-all cursor-grab active:cursor-grabbing ${
                      isOver
                        ? 'border-rose-300 ring-2 ring-rose-200/80 bg-rose-50/50 scale-[1.02]'
                        : activePresetId === id
                        ? 'border-rose-300 bg-rose-50/30'
                        : 'border-stone-200 bg-stone-50/50 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-semibold text-stone-400">#{idx + 1}</span>
                      <GripVertical className="w-3 h-3 text-stone-300" />
                    </div>
                    <div
                      className="h-8 w-full rounded-lg border border-black/10 mb-1.5"
                      style={{ background: preset.swatch }}
                    />
                    <div className="font-medium text-stone-800 truncate">{preset.name}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* All Available Presets */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="font-semibold text-stone-700">
                All Page Presets ({THEME_PRESETS.length})
              </span>
              <div className="flex items-center gap-1">
                {(['all', 'pastel', 'scenic', 'classic', 'dark'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilter(cat)}
                    className={`px-2.5 py-1 rounded-full capitalize cursor-pointer transition-colors ${
                      filter === cat
                        ? 'bg-stone-800 text-white font-medium'
                        : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {filteredPresets.map((preset) => {
                const pinned = slots.includes(preset.id);
                return (
                  <div
                    key={preset.id}
                    draggable
                    onDragStart={() => setDraggingId(preset.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDropSlotIdx(null);
                    }}
                    className="group p-3 rounded-2xl border border-stone-200 bg-white hover:border-rose-300/80 transition-all cursor-grab active:cursor-grabbing flex flex-col justify-between gap-2 shadow-2xs"
                  >
                    <div>
                      <div
                        className="h-12 w-full rounded-xl border border-black/10 mb-2 relative overflow-hidden"
                        style={{ background: preset.swatch }}
                      >
                        {preset.style.pattern === 'clouds' && (
                          <div className="absolute inset-0 pattern-clouds opacity-85" />
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-stone-800">{preset.name}</span>
                        {pinned && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-500 border border-rose-200/70">
                            <Check className="w-2.5 h-2.5" /> Pinned
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-stone-500 mt-0.5">{preset.tagline}</p>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => onApplyPreset(preset.id)}
                        className="text-[11px] font-medium text-stone-700 hover:text-rose-500 cursor-pointer"
                      >
                        Try on page
                      </button>
                      {!pinned && (
                        <button
                          type="button"
                          onClick={() => quickPinPreset(preset.id)}
                          className="text-[11px] px-2 py-0.5 rounded-full bg-stone-100 hover:bg-rose-50 hover:text-rose-600 text-stone-600 cursor-pointer"
                        >
                          Pin to #8
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-stone-100 bg-white flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
