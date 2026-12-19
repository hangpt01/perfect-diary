import React, { useEffect, useState } from 'react';
import {
  Palette,
  Type,
  Image as ImageIcon,
  Sparkles,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Film,
  Plus,
  LayoutGrid,
  Check,
} from 'lucide-react';
import type {
  CanvasBlock,
  DiaryEntry,
  FilmFrameStyle,
  PaperPattern,
  PhotoBlock,
  SavedTextDefaults,
  TextBlock,
  ThemePresetId,
} from '../types/diary';
import {
  DEFAULT_FAVORITE_PRESETS,
  FILM_FRAME_OPTIONS,
  FONT_OPTIONS,
  GRADIENT_SWATCHES,
  HIGHLIGHT_SWATCHES,
  TEXT_COLOR_SWATCHES,
  getPreset,
  getPresetStyle,
} from '../data/themes';
import { DECORATIVE_ICONS } from '../data/icons';

interface StyleStudioProps {
  entry: DiaryEntry;
  selectedBlock: CanvasBlock | null;
  favoritePresets: ThemePresetId[];
  globalDefaultFontId: string;
  onSetGlobalDefaultFont: (fontId: string) => void;
  onUpdateEntry: (updater: (prev: DiaryEntry) => DiaryEntry) => void;
  onRememberTextStyle: (style: SavedTextDefaults) => void;
  onAddTextBlock: () => void;
  onAddIconBlock: (iconId: string) => void;
  onTriggerPhotoUpload: () => void;
  onOpenPresetGallery: () => void;
}

const PATTERNS: Array<{ id: PaperPattern; label: string }> = [
  { id: 'none', label: 'Plain' },
  { id: 'dot', label: 'Dots' },
  { id: 'grid', label: 'Grid' },
  { id: 'lined', label: 'Lined' },
  { id: 'clouds', label: 'Clouds' },
  { id: 'watercolor', label: 'Watercolor' },
  { id: 'stars', label: 'Starlight' },
];

export const StyleStudio: React.FC<StyleStudioProps> = ({
  entry,
  selectedBlock,
  favoritePresets,
  globalDefaultFontId,
  onSetGlobalDefaultFont,
  onUpdateEntry,
  onRememberTextStyle,
  onAddTextBlock,
  onAddIconBlock,
  onTriggerPhotoUpload,
  onOpenPresetGallery,
}) => {
  const [tab, setTab] = useState<'page' | 'element' | 'icons'>('page');

  useEffect(() => {
    if (selectedBlock?.type === 'photo') {
      setTab('element');
    }
  }, [selectedBlock?.id, selectedBlock?.type]);

  const updateSelectedBlock = (updater: (b: CanvasBlock) => CanvasBlock) => {
    if (!selectedBlock) return;
    onUpdateEntry((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === selectedBlock.id ? updater(b) : b)),
    }));
  };

  const applyPreset = (presetId: ThemePresetId) => {
    const style = getPresetStyle(presetId);
    onUpdateEntry((prev) => ({
      ...prev,
      // Keep user's current page/default font when changing theme preset!
      style: {
        ...style,
        defaultFontId: prev.style.defaultFontId || globalDefaultFontId || 'dancing',
      },
      blocks: prev.blocks.map((b) =>
        b.type === 'text' && b.color === prev.style.defaultTextColor
          ? { ...b, color: style.defaultTextColor }
          : b
      ),
    }));
  };

  const visiblePresets = (favoritePresets?.length ? favoritePresets : DEFAULT_FAVORITE_PRESETS)
    .slice(0, 8)
    .map((id) => getPreset(id));

  return (
    <aside className="w-full xl:w-80 shrink-0 bg-white/88 backdrop-blur-md border border-stone-200/80 rounded-2xl shadow-sm flex flex-col overflow-hidden text-stone-800">
      {/* Quick Add Bar */}
      <div className="p-3 border-b border-stone-200/75 grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={onAddTextBlock}
          className="flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl bg-stone-50/90 hover:bg-rose-50/70 hover:text-rose-700 border border-stone-200/80 text-xs font-medium transition-colors cursor-pointer"
        >
          <Type className="w-4 h-4" />
          <span>+ Text</span>
        </button>
        <button
          type="button"
          onClick={onTriggerPhotoUpload}
          className="flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl bg-stone-50/90 hover:bg-rose-50/70 hover:text-rose-700 border border-stone-200/80 text-xs font-medium transition-colors cursor-pointer"
        >
          <ImageIcon className="w-4 h-4" />
          <span>+ Photo</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('icons')}
          className="flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl bg-stone-50/90 hover:bg-rose-50/70 hover:text-rose-700 border border-stone-200/80 text-xs font-medium transition-colors cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>+ Icon</span>
        </button>
      </div>

      {/* Studio Tabs */}
      <div className="flex border-b border-stone-200/75 text-xs font-medium">
        <button
          type="button"
          onClick={() => setTab('page')}
          className={`flex-1 py-2.5 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            tab === 'page'
              ? 'text-stone-900 border-b-2 border-rose-300 bg-rose-50/35'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          Page Style
        </button>
        <button
          type="button"
          onClick={() => setTab('element')}
          className={`flex-1 py-2.5 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            tab === 'element'
              ? 'text-stone-900 border-b-2 border-rose-300 bg-rose-50/35'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          Selected
        </button>
        <button
          type="button"
          onClick={() => setTab('icons')}
          className={`flex-1 py-2.5 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            tab === 'icons'
              ? 'text-stone-900 border-b-2 border-rose-300 bg-rose-50/35'
              : 'text-stone-500 hover:text-stone-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Icons
        </button>
      </div>

      {/* Studio Body */}
      <div className="p-4 space-y-5 overflow-y-auto max-h-[630px] text-xs">
        {tab === 'page' && (
          <>
            {/* Favorite 8 Per-Page Presets + More Presets Button */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-stone-700">Favorite 8 Page Presets</span>
                <button
                  type="button"
                  onClick={onOpenPresetGallery}
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-50/80 text-rose-600 border border-rose-200/80 hover:bg-rose-100/70 transition-colors cursor-pointer"
                >
                  <LayoutGrid className="w-3 h-3" />
                  More Presets
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {visiblePresets.map((preset) => {
                  const active = entry.style.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`text-left p-2 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'border-rose-300 ring-2 ring-rose-200/60 bg-rose-50/35'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      }`}
                    >
                      <div
                        className="h-7 w-full rounded-lg border border-black/10 mb-1.5 relative overflow-hidden"
                        style={{ background: preset.swatch }}
                      >
                        {preset.style.pattern === 'clouds' && (
                          <div className="absolute inset-0 pattern-clouds opacity-80" />
                        )}
                      </div>
                      <div className="font-medium text-stone-800 truncate">{preset.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background Mode: Solid vs Smooth Color Gradient */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-stone-700">Page Background</span>
                <div className="flex rounded-lg border border-stone-200 overflow-hidden text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateEntry((p) => ({
                        ...p,
                        style: { ...p.style, backgroundType: 'solid' },
                      }))
                    }
                    className={`px-2 py-0.5 cursor-pointer ${
                      entry.style.backgroundType === 'solid'
                        ? 'bg-stone-800 text-white'
                        : 'bg-white text-stone-600'
                    }`}
                  >
                    Solid
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateEntry((p) => ({
                        ...p,
                        style: { ...p.style, backgroundType: 'gradient' },
                      }))
                    }
                    className={`px-2 py-0.5 cursor-pointer ${
                      entry.style.backgroundType === 'gradient'
                        ? 'bg-stone-800 text-white'
                        : 'bg-white text-stone-600'
                    }`}
                  >
                    Gradient
                  </button>
                </div>
              </div>

              {entry.style.backgroundType === 'solid' ? (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={entry.style.solidColor}
                    onChange={(e) =>
                      onUpdateEntry((p) => ({
                        ...p,
                        style: { ...p.style, solidColor: e.target.value },
                      }))
                    }
                    className="w-9 h-9 rounded-lg border border-stone-200 cursor-pointer"
                  />
                  <span className="text-stone-500">Pick any custom pastel or solid color</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {GRADIENT_SWATCHES.map((g) => (
                      <button
                        key={g.name}
                        type="button"
                        title={g.name}
                        onClick={() =>
                          onUpdateEntry((p) => ({
                            ...p,
                            style: {
                              ...p.style,
                              backgroundType: 'gradient',
                              gradientFrom: g.from,
                              gradientVia: undefined,
                              gradientTo: g.to,
                              gradientAngle: g.angle,
                              isDark: g.isDark,
                              defaultTextColor: g.ink,
                            },
                          }))
                        }
                        className="h-7 rounded-lg border border-black/10 hover:scale-105 transition-transform cursor-pointer"
                        style={{ background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})` }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <label className="flex items-center gap-1.5 text-stone-600">
                      <span>From</span>
                      <input
                        type="color"
                        value={entry.style.gradientFrom}
                        onChange={(e) =>
                          onUpdateEntry((p) => ({
                            ...p,
                            style: { ...p.style, gradientFrom: e.target.value, gradientVia: undefined },
                          }))
                        }
                        className="w-7 h-7 rounded cursor-pointer border border-stone-200"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-stone-600">
                      <span>To</span>
                      <input
                        type="color"
                        value={entry.style.gradientTo}
                        onChange={(e) =>
                          onUpdateEntry((p) => ({
                            ...p,
                            style: { ...p.style, gradientTo: e.target.value, gradientVia: undefined },
                          }))
                        }
                        className="w-7 h-7 rounded cursor-pointer border border-stone-200"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-stone-600 ml-auto">
                      <span>{entry.style.gradientAngle}°</span>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={entry.style.gradientAngle}
                        onChange={(e) =>
                          onUpdateEntry((p) => ({
                            ...p,
                            style: { ...p.style, gradientAngle: Number(e.target.value) },
                          }))
                        }
                        className="w-16 accent-rose-300"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Paper Texture Overlay */}
            <div>
              <div className="font-semibold text-stone-700 mb-2">Paper Texture &amp; Sky</div>
              <div className="grid grid-cols-3 gap-1.5">
                {PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() =>
                      onUpdateEntry((p) => ({ ...p, style: { ...p.style, pattern: pat.id } }))
                    }
                    className={`py-1.5 px-2 rounded-lg border text-center cursor-pointer transition-colors ${
                      entry.style.pattern === pat.id
                        ? 'bg-stone-800 text-white border-stone-800'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    {pat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Page Default Font + Set Global Default */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold text-stone-700">Page Title Font</span>
                {entry.style.defaultFontId === globalDefaultFontId ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-600 font-medium">
                    <Check className="w-3 h-3" /> Default for all pages
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSetGlobalDefaultFont(entry.style.defaultFontId)}
                    className="text-[10px] font-medium text-rose-500 hover:underline cursor-pointer"
                  >
                    Set as default for every page
                  </button>
                )}
              </div>
              <select
                value={entry.style.defaultFontId}
                onChange={(e) => {
                  const fontId = e.target.value;
                  onUpdateEntry((p) => ({
                    ...p,
                    style: { ...p.style, defaultFontId: fontId },
                  }));
                }}
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-stone-800 outline-none focus:border-rose-300"
              >
                <optgroup label="Calligraphy &amp; Cursive">
                  {FONT_OPTIONS.filter((f) => f.group === 'calligraphy').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} — {f.vibe}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Handwriting Styles">
                  {FONT_OPTIONS.filter((f) => f.group === 'handwriting').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} — {f.vibe}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Editorial &amp; Clean">
                  {FONT_OPTIONS.filter((f) => f.group === 'editorial').map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} — {f.vibe}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </>
        )}

        {tab === 'element' && (
          <>
            {!selectedBlock && (
              <div className="py-10 text-center text-stone-400 space-y-2">
                <p>Click any text block, photo, or icon on the diary page to customize it here.</p>
              </div>
            )}

            {selectedBlock?.type === 'text' && (
              <TextBlockControls
                block={selectedBlock}
                globalDefaultFontId={globalDefaultFontId}
                onSetGlobalDefaultFont={onSetGlobalDefaultFont}
                onChange={(next) => {
                  updateSelectedBlock(() => next);
                  onRememberTextStyle({
                    fontId: next.fontId,
                    fontSize: next.fontSize,
                    color: next.color,
                    align: next.align,
                    bold: next.bold,
                    italic: next.italic,
                    highlightColor: next.highlightColor,
                  });
                }}
              />
            )}

            {selectedBlock?.type === 'photo' && (
              <PhotoBlockControls
                block={selectedBlock}
                onChange={(next) => updateSelectedBlock(() => next)}
              />
            )}

            {selectedBlock?.type === 'icon' && (
              <div className="space-y-4">
                <div className="font-semibold text-stone-700">Icon Color</div>
                <div className="flex flex-wrap gap-1.5">
                  {TEXT_COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateSelectedBlock((b) => (b.type === 'icon' ? { ...b, color: c } : b))}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        selectedBlock.color === c ? 'ring-2 ring-rose-300 ring-offset-1' : 'border-black/15'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={selectedBlock.color}
                    onChange={(e) =>
                      updateSelectedBlock((b) => (b.type === 'icon' ? { ...b, color: e.target.value } : b))
                    }
                    className="w-6 h-6 rounded-full cursor-pointer border-0"
                  />
                </div>
                <div>
                  <label className="flex justify-between text-stone-600 mb-1">
                    <span>Opacity</span>
                    <span>{Math.round(selectedBlock.opacity * 100)}%</span>
                  </label>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={selectedBlock.opacity}
                    onChange={(e) =>
                      updateSelectedBlock((b) =>
                        b.type === 'icon' ? { ...b, opacity: Number(e.target.value) } : b
                      )
                    }
                    className="w-full accent-rose-300"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'icons' && (
          <div>
            <div className="font-semibold text-stone-700 mb-1">Minimal Static Icons</div>
            <p className="text-[11px] text-stone-500 mb-3">
              Click any icon to drop it onto your spread, then drag, resize, or recolor it.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DECORATIVE_ICONS.map((icon) => (
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => onAddIconBlock(icon.id)}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-stone-200 hover:border-rose-300 hover:bg-rose-50/40 transition-all cursor-pointer text-stone-700"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-6 h-6"
                    dangerouslySetInnerHTML={{ __html: icon.paths }}
                  />
                  <span className="text-[11px]">{icon.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

const TextBlockControls: React.FC<{
  block: TextBlock;
  globalDefaultFontId: string;
  onSetGlobalDefaultFont: (fontId: string) => void;
  onChange: (next: TextBlock) => void;
}> = ({ block, globalDefaultFontId, onSetGlobalDefaultFont, onChange }) => {
  const calligraphyFonts = FONT_OPTIONS.filter((f) => f.group === 'calligraphy');
  const handwritingFonts = FONT_OPTIONS.filter((f) => f.group === 'handwriting');
  const editorialFonts = FONT_OPTIONS.filter((f) => f.group === 'editorial');
  const isGlobalDefault = block.fontId === globalDefaultFontId;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="font-semibold text-stone-700">Calligraphy &amp; Script</span>
          {isGlobalDefault ? (
            <span className="inline-flex items-center gap-0.5 text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              <Check className="w-2.5 h-2.5" /> Default for all pages
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onSetGlobalDefaultFont(block.fontId)}
              className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200/80 hover:bg-rose-100/70 transition-colors cursor-pointer"
            >
              Set as default font
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {calligraphyFonts.map((font) => (
            <button
              key={font.id}
              type="button"
              onClick={() => onChange({ ...block, fontId: font.id })}
              style={{ fontFamily: font.family }}
              className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                block.fontId === font.id
                  ? 'border-rose-300 bg-rose-50/50 text-stone-900 ring-1 ring-rose-200'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
              }`}
            >
              <div className="text-[17px] leading-tight">{font.name}</div>
              <div className="text-[10px] font-sans text-stone-400">{font.vibe}</div>
            </button>
          ))}
        </div>

        <div className="font-semibold text-stone-700 mt-3 mb-1.5">Handwriting</div>
        <div className="grid grid-cols-2 gap-1.5">
          {handwritingFonts.map((font) => (
            <button
              key={font.id}
              type="button"
              onClick={() => onChange({ ...block, fontId: font.id })}
              style={{ fontFamily: font.family }}
              className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                block.fontId === font.id
                  ? 'border-rose-300 bg-rose-50/50 text-stone-900 ring-1 ring-rose-200'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
              }`}
            >
              <div className="text-[15px] leading-tight">{font.name}</div>
              <div className="text-[10px] font-sans text-stone-400">{font.vibe}</div>
            </button>
          ))}
        </div>

        <div className="font-semibold text-stone-700 mt-3 mb-1.5">Editorial &amp; Clean</div>
        <div className="grid grid-cols-2 gap-1.5">
          {editorialFonts.map((font) => (
            <button
              key={font.id}
              type="button"
              onClick={() => onChange({ ...block, fontId: font.id })}
              style={{ fontFamily: font.family }}
              className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                block.fontId === font.id
                  ? 'border-rose-300 bg-rose-50/50 text-stone-900 ring-1 ring-rose-200'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
              }`}
            >
              <div className="text-sm leading-tight">{font.name}</div>
              <div className="text-[10px] font-sans text-stone-400">{font.vibe}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="font-semibold text-stone-700">Size &amp; Format</span>
          <span className="text-stone-500">{block.fontSize}px</span>
        </div>
        <input
          type="range"
          min={13}
          max={42}
          value={block.fontSize}
          onChange={(e) => onChange({ ...block, fontSize: Number(e.target.value) })}
          className="w-full accent-rose-300 mb-2"
        />
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ ...block, bold: !block.bold })}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              block.bold ? 'bg-stone-800 text-white border-stone-800' : 'border-stone-200 text-stone-600'
            }`}
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...block, italic: !block.italic })}
            className={`p-1.5 rounded-lg border cursor-pointer ${
              block.italic ? 'bg-stone-800 text-white border-stone-800' : 'border-stone-200 text-stone-600'
            }`}
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-5 bg-stone-200 mx-1" />
          {(['left', 'center', 'right'] as const).map((align) => (
            <button
              key={align}
              type="button"
              onClick={() => onChange({ ...block, align })}
              className={`p-1.5 rounded-lg border cursor-pointer ${
                block.align === align
                  ? 'bg-stone-800 text-white border-stone-800'
                  : 'border-stone-200 text-stone-600'
              }`}
            >
              {align === 'left' && <AlignLeft className="w-3.5 h-3.5" />}
              {align === 'center' && <AlignCenter className="w-3.5 h-3.5" />}
              {align === 'right' && <AlignRight className="w-3.5 h-3.5" />}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="font-semibold text-stone-700 mb-1.5">Text Color</div>
        <div className="flex flex-wrap gap-1.5 items-center">
          {TEXT_COLOR_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChange({ ...block, color: c })}
              className={`w-6 h-6 rounded-full border cursor-pointer ${
                block.color === c ? 'ring-2 ring-rose-300 ring-offset-1' : 'border-black/15'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
          <label
            title="Custom color"
            className="w-6 h-6 rounded-full border border-dashed border-stone-400 flex items-center justify-center cursor-pointer overflow-hidden relative"
          >
            <Plus className="w-3 h-3 text-stone-500" />
            <input
              type="color"
              value={block.color}
              onChange={(e) => onChange({ ...block, color: e.target.value })}
              className="opacity-0 absolute inset-0 cursor-pointer"
            />
          </label>
        </div>
      </div>

      <div>
        <div className="font-semibold text-stone-700 mb-1.5">Highlight Backing</div>
        <div className="flex flex-wrap gap-1.5">
          {HIGHLIGHT_SWATCHES.map((sw) => (
            <button
              key={sw.name}
              type="button"
              onClick={() => onChange({ ...block, highlightColor: sw.value })}
              className={`px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                (block.highlightColor || '') === sw.value
                  ? 'border-rose-300 ring-1 ring-rose-200'
                  : 'border-stone-200'
              }`}
              style={{ backgroundColor: sw.value || '#fff' }}
            >
              {sw.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const PhotoBlockControls: React.FC<{
  block: PhotoBlock;
  onChange: (next: PhotoBlock) => void;
}> = ({ block, onChange }) => (
  <div className="space-y-4">
    <div>
      <div className="font-semibold text-stone-700 mb-2">Film &amp; Photo Borders</div>
      <div className="space-y-1.5">
        {FILM_FRAME_OPTIONS.map((opt) => {
          const active = block.frame === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange({ ...block, frame: opt.id as FilmFrameStyle })}
              className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'border-rose-300 bg-rose-50/40 ring-1 ring-rose-200'
                  : 'border-stone-200 bg-white hover:border-stone-300'
              }`}
            >
              <div className="font-medium text-stone-800">{opt.name}</div>
              <div className="text-[11px] text-stone-500">{opt.desc}</div>
            </button>
          );
        })}
      </div>
    </div>

    <div className="space-y-2">
      <label className="flex items-center justify-between text-stone-700 font-medium">
        <span>Show Caption</span>
        <input
          type="checkbox"
          checked={block.showCaption}
          onChange={(e) => onChange({ ...block, showCaption: e.target.checked })}
          className="accent-rose-300 w-4 h-4"
        />
      </label>
      <input
        type="text"
        value={block.caption}
        onChange={(e) => onChange({ ...block, caption: e.target.value })}
        placeholder="Write a sweet photo caption..."
        className="w-full rounded-xl border border-stone-200 px-3 py-2 text-stone-800 outline-none focus:border-rose-300"
      />
      <div className="flex items-center gap-2">
        <span className="text-stone-500 shrink-0">Film Roll #</span>
        <input
          type="text"
          value={block.filmNumber || '23A'}
          onChange={(e) => onChange({ ...block, filmNumber: e.target.value })}
          maxLength={6}
          className="w-24 rounded-lg border border-stone-200 px-2.5 py-1 font-mono text-stone-700 outline-none focus:border-rose-300"
        />
      </div>
    </div>
  </div>
);
