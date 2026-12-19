import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Settings,
  Lock,
  BookOpen,
  GalleryHorizontalEnd,
  Cloud,
  HardDrive,
  BookMarked,
  FileDown,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';
import type {
  AppSettings,
  CoverPresetId,
  DiaryEntry,
  DiaryEntrySummary,
  FilmFrameStyle,
  IconBlock,
  LockStatus,
  PhotoBlock,
  SavedTextDefaults,
  TextBlock,
  ThemePresetId,
} from './types/diary';
import {
  detectInitialMode,
  setStorageMode,
  storage,
  type StorageMode,
} from './storage/provider';
import {
  DEFAULT_FAVORITE_PRESETS,
  buildHarmonizedDeskBackground,
  buildPageBackgroundCss,
  getPresetStyle,
} from './data/themes';
import { NotebookSpread } from './components/NotebookSpread';
import { StyleStudio } from './components/StyleStudio';
import { VoiceDock } from './components/VoiceDock';
import { CalendarModal } from './components/CalendarModal';
import { SettingsModal } from './components/SettingsModal';
import { LockScreen } from './components/LockScreen';
import { DiaryCover } from './components/DiaryCover';
import { PresetGalleryModal } from './components/PresetGalleryModal';
import { CloudSignIn } from './components/CloudSignIn';
import { renderSpreadToPdfBlob, triggerBlobDownload } from './utils/exportPdf';

function todaySlug(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function shiftDate(slug: string, deltaDays: number): string {
  const [y, m, d] = slug.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function createBlankEntry(
  date: string,
  presetId: ThemePresetId,
  defaultFontId: string,
  rememberedText?: SavedTextDefaults
): DiaryEntry {
  const style = getPresetStyle(presetId);
  const now = new Date().toISOString();
  const chosenFont = defaultFontId || rememberedText?.fontId || 'dancing';
  const initialTextBlock: TextBlock = {
    id: `text-${Date.now()}`,
    type: 'text',
    x: 5,
    y: 7,
    width: 42,
    height: 76,
    rotation: 0,
    zIndex: 2,
    content: '',
    fontId: chosenFont,
    fontSize: rememberedText?.fontSize || 22,
    color: style.defaultTextColor,
    align: rememberedText?.align || 'left',
    bold: rememberedText?.bold,
    italic: rememberedText?.italic,
    highlightColor: rememberedText?.highlightColor,
  };
  return {
    date,
    title: '',
    mood: null,
    style: {
      ...style,
      defaultFontId: chosenFont,
    },
    blocks: [initialTextBlock],
    recordings: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const App: React.FC = () => {
  const [storageMode, setModeState] = useState<StorageMode | null>(null);
  const [localServerAvailable, setLocalServerAvailable] = useState(false);
  const [cloudSignedIn, setCloudSignedIn] = useState(false);

  const [lockStatus, setLockStatus] = useState<LockStatus | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [entriesList, setEntriesList] = useState<DiaryEntrySummary[]>([]);
  const [isBookOpen, setIsBookOpen] = useState(false);

  const [currentDate, setCurrentDate] = useState<string>(todaySlug());
  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const [navDirection, setNavDirection] = useState<'next' | 'prev' | null>(null);
  const [navKey, setNavKey] = useState(0);
  const [turningLeafBg, setTurningLeafBg] = useState<string | undefined>(undefined);

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [presetGalleryOpen, setPresetGalleryOpen] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'mirrored'>('idle');
  const [refreshingCloud, setRefreshingCloud] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfToast, setPdfToast] = useState<{
    filename: string;
    mirrored: boolean;
    blob: Blob;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const spreadCaptureRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const textStyleSaveTimerRef = useRef<number | null>(null);
  const dirtyRef = useRef(false);

  const refreshSummaries = useCallback(async () => {
    try {
      const { entries } = await storage.listEntries();
      setEntriesList(entries);
    } catch {
      // ignore if locked
    }
  }, []);

  const loadBootstrap = useCallback(async () => {
    const status = await storage.getLockStatus();
    setLockStatus(status);
    if (!status.unlocked) return;

    const [{ settings: loadedSettings }, { entries }] = await Promise.all([
      storage.getSettings(),
      storage.listEntries(),
    ]);
    setSettings(loadedSettings);
    setEntriesList(entries);
  }, []);

  useEffect(() => {
    detectInitialMode().then((mode) => {
      setModeState(mode);
      setLocalServerAvailable(mode === 'local');
      if (mode === 'local') {
        loadBootstrap();
      } else {
        setCloudSignedIn(storage.isCloudSignedIn());
        if (storage.isCloudSignedIn()) {
          loadBootstrap();
        }
      }
    });
  }, [loadBootstrap]);

  // Load entry whenever currentDate or unlocked settings change
  useEffect(() => {
    if (!lockStatus?.unlocked || !settings) return;
    let cancelled = false;

    const load = async () => {
      try {
        const existing = await storage.getEntry(currentDate);
        if (cancelled) return;
        const loaded =
          existing ||
          createBlankEntry(
            currentDate,
            settings.defaultPresetId,
            settings.defaultFontId || 'dancing',
            settings.lastTextStyle
          );
        dirtyRef.current = false;
        setEntry(loaded);
        setSelectedBlockId(loaded.blocks[0]?.id || null);
        setSaveState('idle');
      } catch (err) {
        console.error('Failed to load entry:', err);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [currentDate, lockStatus?.unlocked, settings?.defaultPresetId]);

  // Debounced autosave to local folder + Google Drive mirror
  const persistEntry = useCallback(
    async (toSave: DiaryEntry) => {
      setSaveState('saving');
      try {
        const res = await storage.saveEntry(toSave.date, toSave);
        setSaveState(res.mirrored ? 'mirrored' : 'saved');
        refreshSummaries();
      } catch (err) {
        console.error('Autosave error:', err);
      }
    },
    [refreshSummaries]
  );

  const updateEntry = useCallback(
    (updater: (prev: DiaryEntry) => DiaryEntry) => {
      setEntry((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        dirtyRef.current = true;
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          persistEntry(next);
        }, 500);
        return next;
      });
    },
    [persistEntry]
  );

  // Remember last-used text font/size/format for future text boxes & pages
  const handleRememberTextStyle = useCallback((nextStyle: SavedTextDefaults) => {
    setSettings((prev) => (prev ? { ...prev, lastTextStyle: nextStyle } : prev));
    if (textStyleSaveTimerRef.current) window.clearTimeout(textStyleSaveTimerRef.current);
    textStyleSaveTimerRef.current = window.setTimeout(() => {
      storage.updateSettings({ lastTextStyle: nextStyle }).catch(() => {});
    }, 600);
  }, []);

  // Horizontal date navigation with realistic turning-leaf background snapshot
  const goToDate = useCallback(
    (nextSlug: string) => {
      if (nextSlug === currentDate) return;
      if (entry) {
        setTurningLeafBg(buildPageBackgroundCss(entry.style));
        if (dirtyRef.current) {
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          persistEntry(entry);
          dirtyRef.current = false;
        }
      }
      setNavDirection(nextSlug > currentDate ? 'next' : 'prev');
      setNavKey((k) => k + 1);
      setCurrentDate(nextSlug);
    },
    [currentDate, entry, persistEntry]
  );

  // Keyboard shortcuts: Alt+Left / Alt+Right to flip pages
  useEffect(() => {
    if (!isBookOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        goToDate(shiftDate(currentDate, -1));
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        goToDate(shiftDate(currentDate, 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentDate, goToDate, isBookOpen]);

  // Add Text Block preserving user's previously chosen font & style!
  const handleAddTextBlock = () => {
    if (!entry) return;
    const maxZ = Math.max(1, ...entry.blocks.map((b) => b.zIndex));
    const remembered = settings?.lastTextStyle;
    const activeTextBlock =
      entry.blocks.find((b) => b.id === selectedBlockId && b.type === 'text') ||
      [...entry.blocks].reverse().find((b) => b.type === 'text');

    const inheritedFontId =
      remembered?.fontId ||
      (activeTextBlock?.type === 'text' ? activeTextBlock.fontId : settings?.defaultFontId || 'dancing');
    const inheritedSize =
      remembered?.fontSize ||
      (activeTextBlock?.type === 'text' ? activeTextBlock.fontSize : 22);
    const inheritedAlign =
      remembered?.align ||
      (activeTextBlock?.type === 'text' ? activeTextBlock.align : 'left');
    const inheritedColor =
      activeTextBlock?.type === 'text' ? activeTextBlock.color : entry.style.defaultTextColor;

    const block: TextBlock = {
      id: `text-${Date.now()}`,
      type: 'text',
      x: 54,
      y: 12,
      width: 38,
      height: 44,
      rotation: 0,
      zIndex: maxZ + 1,
      content: '',
      fontId: inheritedFontId,
      fontSize: inheritedSize,
      color: inheritedColor,
      align: inheritedAlign,
      bold: remembered?.bold,
      italic: remembered?.italic,
      highlightColor: remembered?.highlightColor,
    };
    updateEntry((p) => ({ ...p, blocks: [...p.blocks, block] }));
    setSelectedBlockId(block.id);
  };

  // Add Minimal Static Icon
  const handleAddIconBlock = (iconId: string) => {
    if (!entry) return;
    const maxZ = Math.max(1, ...entry.blocks.map((b) => b.zIndex));
    const block: IconBlock = {
      id: `icon-${Date.now()}`,
      type: 'icon',
      iconId,
      x: 45 + Math.round(Math.random() * 8 - 4),
      y: 42 + Math.round(Math.random() * 8 - 4),
      width: 7,
      height: 11,
      rotation: Math.round(Math.random() * 14 - 7),
      zIndex: maxZ + 1,
      color: entry.style.defaultTextColor,
      opacity: 0.78,
    };
    updateEntry((p) => ({ ...p, blocks: [...p.blocks, block] }));
    setSelectedBlockId(block.id);
  };

  // Upload Full-Resolution Photos
  const handleUploadPhotos = async (files: FileList) => {
    if (!entry) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    const defaultFrame: FilmFrameStyle =
      entry.style.presetId === 'film35mm' || entry.style.presetId === 'midnight'
        ? 'film-35mm-horizontal'
        : entry.style.presetId === 'blackpink'
        ? 'film-vertical-gate'
        : entry.style.presetId === 'buttercream' || entry.style.presetId === 'parisian'
        ? 'polaroid'
        : 'film-35mm-horizontal';

    for (let idx = 0; idx < imageFiles.length; idx++) {
      const file = imageFiles[idx];
      try {
        const uploaded = await storage.uploadMedia(entry.date, file);
        const offset = idx * 4;
        const maxZ = Math.max(1, ...entry.blocks.map((b) => b.zIndex)) + idx + 1;
        const photoBlock: PhotoBlock = {
          id: `photo-${Date.now()}-${idx}`,
          type: 'photo',
          filename: uploaded.filename,
          frame: defaultFrame,
          caption: '',
          showCaption: false,
          filmNumber: `${22 + idx}A`,
          x: Math.min(60, 53 + offset),
          y: Math.min(48, 12 + offset),
          width: 38,
          height: 48,
          rotation: idx % 2 === 0 ? -1.5 : 1.5,
          zIndex: maxZ,
        };
        updateEntry((p) => ({ ...p, blocks: [...p.blocks, photoBlock] }));
        setSelectedBlockId(photoBlock.id);
      } catch (err) {
        console.error('Photo upload failed:', err);
      }
    }
  };

  // Append spoken or pasted text directly to active text block (preserving font!)
  const handleAppendText = (chunk: string) => {
    if (!entry) return;
    const targetBlock =
      entry.blocks.find((b) => b.id === selectedBlockId && b.type === 'text') ||
      entry.blocks.find((b) => b.type === 'text');

    if (targetBlock && targetBlock.type === 'text') {
      const sep = targetBlock.content.trim().length > 0 ? ' ' : '';
      updateEntry((p) => ({
        ...p,
        blocks: p.blocks.map((b) =>
          b.id === targetBlock.id && b.type === 'text'
            ? { ...b, content: `${b.content}${sep}${chunk}` }
            : b
        ),
      }));
      setSelectedBlockId(targetBlock.id);
    } else {
      const maxZ = Math.max(1, ...entry.blocks.map((b) => b.zIndex));
      const remembered = settings?.lastTextStyle;
      const newBlock: TextBlock = {
        id: `text-${Date.now()}`,
        type: 'text',
        x: 6,
        y: 8,
        width: 42,
        height: 70,
        rotation: 0,
        zIndex: maxZ + 1,
        content: chunk,
        fontId: remembered?.fontId || settings?.defaultFontId || 'dancing',
        fontSize: remembered?.fontSize || 22,
        color: entry.style.defaultTextColor,
        align: remembered?.align || 'left',
      };
      updateEntry((p) => ({ ...p, blocks: [...p.blocks, newBlock] }));
      setSelectedBlockId(newBlock.id);
    }
  };

  const handleRefreshFromCloud = useCallback(async () => {
    if (!lockStatus?.unlocked || !settings || dirtyRef.current) return;
    setRefreshingCloud(true);
    try {
      const [existing, { entries }] = await Promise.all([
        storage.getEntry(currentDate),
        storage.listEntries(),
      ]);
      setEntriesList(entries);
      if (existing) {
        setEntry(existing);
      }
    } catch (err) {
      console.error('Refresh failed:', err);
    } finally {
      setRefreshingCloud(false);
    }
  }, [currentDate, lockStatus?.unlocked, settings]);

  const toggleTransitionMode = async () => {
    if (!settings) return;
    const nextMode = settings.transitionMode === 'page-turn' ? 'scrl-slide' : 'page-turn';
    setSettings({ ...settings, transitionMode: nextMode });
    await storage.updateSettings({ transitionMode: nextMode }).catch(() => {});
  };

  const handleUpdateFavorites = async (next: ThemePresetId[]) => {
    setSettings((prev) => (prev ? { ...prev, favoritePresets: next } : prev));
    await storage.updateSettings({ favoritePresets: next }).catch(() => {});
  };

  const handleSetGlobalDefaultFont = async (fontId: string) => {
    setSettings((prev) =>
      prev
        ? {
            ...prev,
            defaultFontId: fontId,
            lastTextStyle: {
              ...(prev.lastTextStyle || { fontSize: 22, align: 'left' }),
              fontId,
            },
          }
        : prev
    );
    await storage
      .updateSettings({
        defaultFontId: fontId,
        lastTextStyle: {
          ...(settings?.lastTextStyle || { fontSize: 22, align: 'left' }),
          fontId,
        },
      })
      .catch(() => {});
  };

  const handleApplyPresetFromGallery = (presetId: ThemePresetId) => {
    const style = getPresetStyle(presetId);
    updateEntry((prev) => ({
      ...prev,
      style: {
        ...style,
        defaultFontId: prev.style.defaultFontId || settings?.defaultFontId || 'dancing',
      },
      blocks: prev.blocks.map((b) =>
        b.type === 'text' && b.color === prev.style.defaultTextColor
          ? { ...b, color: style.defaultTextColor }
          : b
      ),
    }));
  };

  const handleChangeCover = async (coverPresetId: CoverPresetId) => {
    setSettings((prev) => (prev ? { ...prev, coverPresetId } : prev));
    await storage.updateSettings({ coverPresetId }).catch(() => {});
  };

  const handleChangeCoverMeta = async (coverTitle: string, coverSubtitle: string) => {
    setSettings((prev) => (prev ? { ...prev, coverTitle, coverSubtitle } : prev));
    await storage.updateSettings({ coverTitle, coverSubtitle }).catch(() => {});
  };

  const handleLockNow = async () => {
    await storage.lock();
    setIsBookOpen(false);
    setLockStatus((prev) => (prev ? { ...prev, unlocked: false } : prev));
  };

  const handleSaveAsPdf = async () => {
    if (!entry || !spreadCaptureRef.current || isExportingPdf) return;
    const prevSelected = selectedBlockId;
    setIsExportingPdf(true);
    setSelectedBlockId(null); // Hide selection outline & handles during snapshot
    setPdfToast(null);

    try {
      // Save latest entry edits first so disk & Drive are up to date
      if (dirtyRef.current) {
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        await persistEntry(entry);
        dirtyRef.current = false;
      }

      // Let React commit the deselected state cleanly before capturing
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      const pdfBlob = await renderSpreadToPdfBlob(spreadCaptureRef.current);
      const res = await storage.exportPdf(entry.date, pdfBlob);
      setPdfToast({
        filename: res.filename,
        mirrored: res.mirrored,
        blob: pdfBlob,
      });
    } catch (err) {
      console.error('PDF export failed:', err);
      alert(`Could not create PDF: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsExportingPdf(false);
      setSelectedBlockId(prevSelected);
    }
  };

  if (!storageMode) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
        Opening your diary…
      </div>
    );
  }

  if (storageMode === 'gdrive' && !cloudSignedIn) {
    return (
      <CloudSignIn
        canSwitchToLocal={localServerAvailable}
        onSwitchToLocal={() => {
          setStorageMode('local');
          setModeState('local');
          setLockStatus(null);
          loadBootstrap();
        }}
        onSignedIn={() => {
          setCloudSignedIn(true);
          loadBootstrap();
        }}
      />
    );
  }

  if (!lockStatus) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-stone-500">
        Loading your journal…
      </div>
    );
  }

  if (!lockStatus.unlocked) {
    return (
      <LockScreen
        encryptFiles={lockStatus.encryptFiles}
        onUnlocked={() => {
          loadBootstrap();
        }}
      />
    );
  }

  // Show interactive Diary Cover first until tapped open!
  if (!isBookOpen && settings) {
    return (
      <DiaryCover
        coverPresetId={settings.coverPresetId || 'pastel-pink'}
        title={settings.coverTitle || 'Perfect Diary'}
        subtitle={settings.coverSubtitle || 'Little moments & memories'}
        entryCount={entriesList.length}
        onChangeCover={handleChangeCover}
        onChangeMeta={handleChangeCoverMeta}
        onOpenDiary={() => setIsBookOpen(true)}
      />
    );
  }

  const selectedBlock = entry?.blocks.find((b) => b.id === selectedBlockId) || null;
  const deskTheme = entry
    ? buildHarmonizedDeskBackground(entry.style)
    : { bg: '#f3efe9', isDark: false };

  return (
    <div
      className={`min-h-screen flex flex-col transition-all duration-500 anim-diary-unfold ${
        deskTheme.isDark ? 'text-stone-100' : 'text-stone-800'
      }`}
      style={{ background: deskTheme.bg }}
    >
      {/* Hidden photo file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) handleUploadPhotos(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Navigation Chrome (harmonized with desk backdrop) */}
      <header
        className={`sticky top-0 z-40 backdrop-blur-md border-b px-4 sm:px-6 py-3 transition-colors duration-500 ${
          deskTheme.isDark
            ? 'bg-black/30 border-white/10'
            : 'bg-white/55 border-black/6'
        }`}
      >
        <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Back to Cover */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsBookOpen(false)}
              title="Close notebook & view diary cover"
              className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#f3b6ce] via-[#d8b8f5] to-[#b8dcfa] shadow-sm flex items-center justify-center text-stone-800 font-serif font-bold text-sm hover:scale-105 transition-transform cursor-pointer"
            >
              P
            </button>
            <div>
              <div
                className="text-base font-semibold leading-tight tracking-tight"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                {settings?.coverTitle || 'Perfect Diary'}
              </div>
              <div
                className={`text-[11px] flex items-center gap-1.5 ${
                  deskTheme.isDark ? 'text-stone-300/80' : 'text-stone-500'
                }`}
              >
                {saveState === 'saving' && <span>Saving…</span>}
                {saveState === 'mirrored' && (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <Cloud className="w-3 h-3" />{' '}
                    {storageMode === 'gdrive' ? 'Saved to Google Drive' : 'Saved locally + Google Drive'}
                  </span>
                )}
                {saveState === 'saved' && (
                  <span className="inline-flex items-center gap-1">
                    <HardDrive className="w-3 h-3" /> Saved locally
                  </span>
                )}
                {saveState === 'idle' && (
                  <span>
                    {storageMode === 'gdrive'
                      ? 'Google Drive Cloud synced'
                      : settings?.mirrorDir
                      ? 'Dual-sync ready'
                      : 'Local storage ready'}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center Horizontal Page Flipper */}
          <div className="flex items-center gap-1.5 bg-white/90 text-stone-800 border border-stone-200/80 rounded-full px-2 py-1 shadow-xs">
            <button
              type="button"
              onClick={() => goToDate(shiftDate(currentDate, -1))}
              title="Previous day (Alt + ←)"
              className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {storageMode === 'gdrive' && (
              <button
                type="button"
                onClick={handleRefreshFromCloud}
                disabled={refreshingCloud}
                title="Pull latest changes from Google Drive"
                className="p-2 rounded-full bg-white/90 border border-stone-200/80 hover:border-rose-300 text-stone-700 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingCloud ? 'animate-spin' : ''}`} />
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveAsPdf}
              disabled={isExportingPdf}
              title="Save today's page as a clean PDF into your local + Google Drive PDFs folder"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-stone-200/80 hover:border-rose-300 hover:bg-rose-50/50 text-xs font-medium text-stone-700 cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">
                {isExportingPdf ? 'Saving PDF…' : 'Save PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              {currentDate}
            </button>
            <button
              type="button"
              onClick={() => goToDate(shiftDate(currentDate, 1))}
              title="Next day (Alt + →)"
              className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {currentDate !== todaySlug() && (
              <button
                type="button"
                onClick={() => goToDate(todaySlug())}
                className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-rose-100/80 text-rose-700 hover:bg-rose-200/80 transition-colors cursor-pointer"
              >
                Today
              </button>
            )}
          </div>

          {/* Right Action Pills */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsBookOpen(false)}
              title="Close book & customize cover"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-stone-200/80 hover:border-rose-300 text-xs font-medium text-stone-700 cursor-pointer"
            >
              <BookMarked className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Cover</span>
            </button>

            <button
              type="button"
              onClick={toggleTransitionMode}
              title="Switch between Physical Notebook Page Turn and Seamless SCRL Horizontal Slide"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-stone-200/80 hover:border-rose-300 text-xs font-medium text-stone-700 cursor-pointer"
            >
              {settings?.transitionMode === 'page-turn' ? (
                <>
                  <BookOpen className="w-3.5 h-3.5 text-rose-400" />
                  <span className="hidden sm:inline">Page Turn</span>
                </>
              ) : (
                <>
                  <GalleryHorizontalEnd className="w-3.5 h-3.5 text-purple-400" />
                  <span className="hidden sm:inline">SCRL Slide</span>
                </>
              )}
            </button>

            {storageMode === 'gdrive' && (
              <button
                type="button"
                onClick={handleRefreshFromCloud}
                disabled={refreshingCloud}
                title="Pull latest changes from Google Drive"
                className="p-2 rounded-full bg-white/90 border border-stone-200/80 hover:border-rose-300 text-stone-700 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingCloud ? 'animate-spin' : ''}`} />
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveAsPdf}
              disabled={isExportingPdf}
              title="Save today's page as a clean PDF into your local + Google Drive PDFs folder"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-stone-200/80 hover:border-rose-300 hover:bg-rose-50/50 text-xs font-medium text-stone-700 cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">
                {isExportingPdf ? 'Saving PDF…' : 'Save PDF'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-stone-200/80 hover:border-rose-300 text-xs font-medium text-stone-700 cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Calendar</span>
            </button>

            {settings?.lockEnabled && (
              <button
                type="button"
                onClick={handleLockNow}
                title="Lock diary now"
                className="p-2 rounded-full bg-white/90 border border-stone-200/80 hover:border-purple-300 text-purple-600 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Sync, Lock & App Settings"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace: Spread + Aesthetic Style Studio */}
      <main className="flex-1 max-w-[1520px] w-full mx-auto px-4 sm:px-6 py-5 flex flex-col xl:flex-row items-start gap-5">
        <div className="flex-1 w-full min-w-0">
          {entry && settings && (
            <>
              <NotebookSpread
                entry={entry}
                selectedBlockId={selectedBlockId}
                transitionMode={settings.transitionMode}
                navDirection={navDirection}
                navKey={navKey}
                turningLeafBg={turningLeafBg}
                captureRef={spreadCaptureRef}
                isExporting={isExportingPdf}
                onSelectBlock={setSelectedBlockId}
                onUpdateEntry={updateEntry}
                onDropFiles={handleUploadPhotos}
              />

              <VoiceDock
                aiPolishEnabled={Boolean(
                  settings.aiProvider === 'gemini' && settings.geminiApiKeyConfigured
                )}
                onAppendText={handleAppendText}
              />
            </>
          )}
        </div>

        {entry && settings && (
          <StyleStudio
            entry={entry}
            selectedBlock={selectedBlock}
            favoritePresets={settings.favoritePresets || DEFAULT_FAVORITE_PRESETS}
            globalDefaultFontId={settings.defaultFontId || 'dancing'}
            onSetGlobalDefaultFont={handleSetGlobalDefaultFont}
            onUpdateEntry={updateEntry}
            onRememberTextStyle={handleRememberTextStyle}
            onAddTextBlock={handleAddTextBlock}
            onAddIconBlock={handleAddIconBlock}
            onTriggerPhotoUpload={() => fileInputRef.current?.click()}
            onOpenPresetGallery={() => setPresetGalleryOpen(true)}
          />
        )}
      </main>

      {/* Modals */}
      {pdfToast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-stone-900/95 text-white rounded-2xl shadow-2xl px-4 py-3 flex flex-wrap items-center gap-3 text-xs max-w-[92vw] backdrop-blur-md border border-white/10">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
            <Check className="w-4 h-4 shrink-0" />
            {pdfToast.mirrored
              ? `Saved PDFs/${pdfToast.filename} locally & to Google Drive!`
              : `Saved PDFs/${pdfToast.filename} locally!`}
          </span>
          {!pdfToast.mirrored && (
            <button
              type="button"
              onClick={() => {
                setPdfToast(null);
                setSettingsOpen(true);
              }}
              className="px-2.5 py-1 rounded-full bg-rose-300/25 hover:bg-rose-300/35 text-rose-200 font-medium cursor-pointer"
            >
              Connect Google Drive
            </button>
          )}
          <button
            type="button"
            onClick={() => triggerBlobDownload(pdfToast.blob, pdfToast.filename)}
            className="px-2.5 py-1 rounded-full bg-white/12 hover:bg-white/20 text-white cursor-pointer"
          >
            Download copy
          </button>
          <button
            type="button"
            onClick={() => setPdfToast(null)}
            className="p-1 text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {calendarOpen && (
        <CalendarModal
          currentDate={currentDate}
          entries={entriesList}
          onSelectDate={goToDate}
          onClose={() => setCalendarOpen(false)}
        />
      )}

      {presetGalleryOpen && entry && settings && (
        <PresetGalleryModal
          favoritePresets={settings.favoritePresets || DEFAULT_FAVORITE_PRESETS}
          activePresetId={entry.style.presetId}
          onUpdateFavorites={handleUpdateFavorites}
          onApplyPreset={handleApplyPresetFromGallery}
          onClose={() => setPresetGalleryOpen(false)}
        />
      )}

      {settingsOpen && settings && (
        <SettingsModal
          settings={settings}
          onSettingsUpdated={(next) => {
            setSettings(next);
            setLockStatus((prev) =>
              prev
                ? { ...prev, lockEnabled: next.lockEnabled, encryptFiles: next.encryptFiles }
                : prev
            );
          }}
          onSignOutCloud={() => {
            storage.signOutCloud();
            setCloudSignedIn(false);
            setSettingsOpen(false);
            setIsBookOpen(false);
            setLockStatus(null);
            setEntry(null);
          }}
          onSwitchToCloud={() => {
            setStorageMode('gdrive');
            setModeState('gdrive');
            setCloudSignedIn(storage.isCloudSignedIn());
            setSettingsOpen(false);
            setIsBookOpen(false);
            setLockStatus(null);
            setEntry(null);
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
};
