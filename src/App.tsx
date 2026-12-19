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
  PhotoCropRect,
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
  buildPageBackgroundCss,
  getCoverPreset,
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
import { ExportPdfModal } from './components/ExportPdfModal';
import { PhotoCropModal } from './components/PhotoCropModal';
import { createExtraPage, normalizeEntryPages } from './utils/entryPages';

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
  const pageStyle = {
    ...style,
    defaultFontId: chosenFont,
  };
  return {
    date,
    title: '',
    mood: null,
    style: pageStyle,
    blocks: [initialTextBlock],
    pages: [
      {
        id: 'page-1',
        style: pageStyle,
        blocks: [initialTextBlock],
      },
    ],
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
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const [navDirection, setNavDirection] = useState<'next' | 'prev' | null>(null);
  const [navKey, setNavKey] = useState(0);
  const [turningLeafBg, setTurningLeafBg] = useState<string | undefined>(undefined);

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [presetGalleryOpen, setPresetGalleryOpen] = useState(false);
  const [exportPdfOpen, setExportPdfOpen] = useState(false);
  const [croppingPhoto, setCroppingPhoto] = useState<{
    blockId: string;
    src: string;
    initialCrop?: PhotoCropRect;
  } | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'mirrored'>('idle');
  const [isLoadingEntry, setIsLoadingEntry] = useState(false);
  const [refreshingCloud, setRefreshingCloud] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingJumpToLastPageRef = useRef(false);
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

    // Silently prefetch the 5 most recent journaled days in the background
    // so flipping from today back to yesterday is 0ms instant even right after reload!
    if (entries.length > 0) {
      storage.prefetchEntries(entries.map((e) => e.date)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    detectInitialMode().then(async (mode) => {
      setModeState(mode);
      setLocalServerAvailable(mode === 'local');
      if (mode === 'local') {
        loadBootstrap();
      } else {
        const restored = await storage.tryRestoreCloudSession();
        setCloudSignedIn(restored);
        if (restored) {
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
      // Only show the loading spinner if fetching takes >120ms (keeps cached flips 100% flash-free!)
      const spinnerTimer = window.setTimeout(() => {
        if (!cancelled) setIsLoadingEntry(true);
      }, 120);

      try {
        const existing = await storage.getEntry(currentDate);
        if (cancelled) return;
        const rawLoaded =
          existing ||
          createBlankEntry(
            currentDate,
            settings.defaultPresetId,
            settings.defaultFontId || 'dancing',
            settings.lastTextStyle
          );
        const loaded = normalizeEntryPages(rawLoaded);
        const startPageIdx = pendingJumpToLastPageRef.current
          ? Math.max(0, loaded.pages.length - 1)
          : 0;
        pendingJumpToLastPageRef.current = false;

        dirtyRef.current = false;
        setEntry(loaded);
        setActivePageIndex(startPageIdx);
        setSelectedBlockId(loaded.pages[startPageIdx]?.blocks[0]?.id || null);
        setSaveState('idle');
      } catch (err) {
        console.error('Failed to load entry:', err);
      } finally {
        window.clearTimeout(spinnerTimer);
        if (!cancelled) setIsLoadingEntry(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [currentDate, lockStatus?.unlocked, settings?.defaultPresetId]);

  // Debounced autosave to local folder or Google Drive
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

  // Active-page-aware entry updater (maps style/blocks edits to entry.pages[activePageIndex])
  const updateEntry = useCallback(
    (updater: (prev: DiaryEntry) => DiaryEntry) => {
      setEntry((prev) => {
        if (!prev) return prev;
        const normalized = normalizeEntryPages(prev);
        const safeIdx = Math.min(activePageIndex, normalized.pages.length - 1);
        const currentPage = normalized.pages[safeIdx];
        const pageView: DiaryEntry = {
          ...normalized,
          style: currentPage.style,
          blocks: currentPage.blocks,
        };
        const edited = updater(pageView);
        const nextPages = normalized.pages.map((p, idx) =>
          idx === safeIdx ? { ...p, style: edited.style, blocks: edited.blocks } : p
        );
        const next: DiaryEntry = {
          ...edited,
          pages: nextPages,
          style: nextPages[0].style,
          blocks: nextPages[0].blocks,
        };
        dirtyRef.current = true;
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          persistEntry(next);
        }, 500);
        return next;
      });
    },
    [activePageIndex, persistEntry]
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
    (nextSlug: string, jumpToLastPage = false) => {
      if (nextSlug === currentDate) return;
      if (entry) {
        const normalized = normalizeEntryPages(entry);
        const curPage = normalized.pages[Math.min(activePageIndex, normalized.pages.length - 1)];
        setTurningLeafBg(buildPageBackgroundCss(curPage.style));
        if (dirtyRef.current) {
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          persistEntry(entry);
          dirtyRef.current = false;
        }
      }
      pendingJumpToLastPageRef.current = jumpToLastPage;
      setNavDirection(nextSlug > currentDate ? 'next' : 'prev');
      setNavKey((k) => k + 1);
      setCurrentDate(nextSlug);
    },
    [activePageIndex, currentDate, entry, persistEntry]
  );

  // Switch between multiple pages on the same date with 3D Page Turn!
  const goToPageOnCurrentDate = useCallback(
    (nextIdx: number) => {
      if (!entry || nextIdx === activePageIndex) return;
      const normalized = normalizeEntryPages(entry);
      if (nextIdx < 0 || nextIdx >= normalized.pages.length) return;
      const curPage = normalized.pages[Math.min(activePageIndex, normalized.pages.length - 1)];
      setTurningLeafBg(buildPageBackgroundCss(curPage.style));
      setNavDirection(nextIdx > activePageIndex ? 'next' : 'prev');
      setNavKey((k) => k + 1);
      setActivePageIndex(nextIdx);
      setSelectedBlockId(normalized.pages[nextIdx]?.blocks[0]?.id || null);
    },
    [activePageIndex, entry]
  );

  // Step backward/forward seamlessly across multi-page days AND adjacent dates
  const stepPrev = useCallback(() => {
    if (activePageIndex > 0) {
      goToPageOnCurrentDate(activePageIndex - 1);
    } else {
      goToDate(shiftDate(currentDate, -1), true);
    }
  }, [activePageIndex, currentDate, goToDate, goToPageOnCurrentDate]);

  const stepNext = useCallback(() => {
    const total = entry ? normalizeEntryPages(entry).pages.length : 1;
    if (activePageIndex < total - 1) {
      goToPageOnCurrentDate(activePageIndex + 1);
    } else {
      goToDate(shiftDate(currentDate, 1), false);
    }
  }, [activePageIndex, currentDate, entry, goToDate, goToPageOnCurrentDate]);

  // Add another page to the same date!
  const handleAddPageToDate = () => {
    if (!entry || !settings) return;
    const normalized = normalizeEntryPages(entry);
    const curPage = normalized.pages[Math.min(activePageIndex, normalized.pages.length - 1)];
    const extra = createExtraPage(
      curPage.style,
      settings.defaultFontId || 'dancing',
      settings.lastTextStyle
    );
    const nextPages = [...normalized.pages, extra];
    const nextEntry: DiaryEntry = {
      ...normalized,
      pages: nextPages,
      style: nextPages[0].style,
      blocks: nextPages[0].blocks,
    };
    setTurningLeafBg(buildPageBackgroundCss(curPage.style));
    setNavDirection('next');
    setNavKey((k) => k + 1);
    setEntry(nextEntry);
    setActivePageIndex(nextPages.length - 1);
    setSelectedBlockId(extra.blocks[0]?.id || null);
    dirtyRef.current = true;
    persistEntry(nextEntry);
  };

  // Remove an extra page from the current date
  const handleDeletePageFromDate = (idxToRemove: number) => {
    if (!entry) return;
    const normalized = normalizeEntryPages(entry);
    if (normalized.pages.length <= 1) return;
    if (!window.confirm(`Remove Page ${idxToRemove + 1} from ${entry.date}?`)) return;
    const nextPages = normalized.pages.filter((_, i) => i !== idxToRemove);
    const nextIdx = Math.max(0, Math.min(idxToRemove, nextPages.length - 1));
    const nextEntry: DiaryEntry = {
      ...normalized,
      pages: nextPages,
      style: nextPages[0].style,
      blocks: nextPages[0].blocks,
    };
    setEntry(nextEntry);
    setActivePageIndex(nextIdx);
    setSelectedBlockId(nextPages[nextIdx]?.blocks[0]?.id || null);
    dirtyRef.current = true;
    persistEntry(nextEntry);
  };

  // Keyboard shortcuts: Alt+Left / Alt+Right to flip pages
  useEffect(() => {
    if (!isBookOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPrev();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        stepNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBookOpen, stepNext, stepPrev]);

  // Active spread view for the currently selected page of this date
  const normalizedEntry = entry ? normalizeEntryPages(entry) : null;
  const totalPagesForDate = normalizedEntry ? normalizedEntry.pages.length : 1;
  const safePageIndex = normalizedEntry
    ? Math.min(activePageIndex, normalizedEntry.pages.length - 1)
    : 0;
  const activePageView: DiaryEntry | null = normalizedEntry
    ? {
        ...normalizedEntry,
        style: normalizedEntry.pages[safePageIndex].style,
        blocks: normalizedEntry.pages[safePageIndex].blocks,
      }
    : null;

  // Add Text Block preserving user's previously chosen font & style
  const handleAddTextBlock = () => {
    if (!activePageView) return;
    const maxZ = Math.max(1, ...activePageView.blocks.map((b) => b.zIndex));
    const remembered = settings?.lastTextStyle;
    const activeTextBlock =
      activePageView.blocks.find((b) => b.id === selectedBlockId && b.type === 'text') ||
      [...activePageView.blocks].reverse().find((b) => b.type === 'text');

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
      activeTextBlock?.type === 'text' ? activeTextBlock.color : activePageView.style.defaultTextColor;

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
    if (!activePageView) return;
    const maxZ = Math.max(1, ...activePageView.blocks.map((b) => b.zIndex));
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
      color: activePageView.style.defaultTextColor,
      opacity: 0.78,
    };
    updateEntry((p) => ({ ...p, blocks: [...p.blocks, block] }));
    setSelectedBlockId(block.id);
  };

  // Measure real natural image dimensions so we NEVER auto-crop uploaded photos!
  const readImageAspect = (file: File): Promise<number> =>
    new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const aspect = img.naturalWidth > 0 && img.naturalHeight > 0
          ? img.naturalWidth / img.naturalHeight
          : 1.33;
        URL.revokeObjectURL(url);
        resolve(aspect);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(1.33);
      };
      img.src = url;
    });

  // Upload Full-Resolution Photos preserving exact original aspect ratio (no forced cropping!)
  const handleUploadPhotos = async (files: FileList) => {
    if (!activePageView) return;
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return;

    // Prioritize clean light white border by default!
    const defaultFrame: FilmFrameStyle = 'white-gallery';
    const spreadAspect = 1.6; // 16:10 notebook spread

    for (let idx = 0; idx < imageFiles.length; idx++) {
      const file = imageFiles[idx];
      try {
        const [naturalAspect, uploaded] = await Promise.all([
          readImageAspect(file),
          storage.uploadMedia(activePageView.date, file),
        ]);

        // Fit cleanly within max 42% width or 66% height while preserving exact original ratio
        let widthPct = 38;
        let heightPct = (widthPct * spreadAspect) / naturalAspect;
        if (heightPct > 66) {
          heightPct = 66;
          widthPct = (heightPct * naturalAspect) / spreadAspect;
        }
        widthPct = Math.max(16, Math.min(44, Number(widthPct.toFixed(2))));
        heightPct = Math.max(18, Math.min(68, Number(heightPct.toFixed(2))));

        const offset = idx * 4;
        const maxZ = Math.max(1, ...activePageView.blocks.map((b) => b.zIndex)) + idx + 1;
        const photoBlock: PhotoBlock = {
          id: `photo-${Date.now()}-${idx}`,
          type: 'photo',
          filename: uploaded.filename,
          frame: defaultFrame,
          caption: '',
          showCaption: false,
          filmNumber: `${22 + idx}A`,
          naturalAspect,
          imageFit: 'contain',
          zoom: 1,
          focusX: 50,
          focusY: 50,
          x: Math.min(92 - widthPct, 52 + offset),
          y: Math.min(90 - heightPct, 10 + offset),
          width: widthPct,
          height: heightPct,
          rotation: idx % 2 === 0 ? -1 : 1,
          zIndex: maxZ,
        };
        updateEntry((p) => ({ ...p, blocks: [...p.blocks, photoBlock] }));
        setSelectedBlockId(photoBlock.id);
      } catch (err) {
        console.error('Photo upload failed:', err);
      }
    }
  };

  // Append spoken or pasted text directly to active text block
  const handleAppendText = (chunk: string) => {
    if (!activePageView) return;
    const targetBlock =
      activePageView.blocks.find((b) => b.id === selectedBlockId && b.type === 'text') ||
      activePageView.blocks.find((b) => b.type === 'text');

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
      const maxZ = Math.max(1, ...activePageView.blocks.map((b) => b.zIndex));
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
        color: activePageView.style.defaultTextColor,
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
      storage.clearCloudCaches();
      const [existing, { entries }] = await Promise.all([
        storage.getEntry(currentDate, true),
        storage.listEntries(true),
      ]);
      setEntriesList(entries);
      if (existing) {
        setEntry(normalizeEntryPages(existing));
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

  const handleOpenCropPhoto = async (blockId: string) => {
    if (!activePageView) return;
    const found = activePageView.blocks.find((b) => b.id === blockId && b.type === 'photo');
    if (!found || found.type !== 'photo') return;
    const url = await storage.resolveMediaUrl(activePageView.date, found.filename);
    if (!url) return;
    setCroppingPhoto({
      blockId: found.id,
      src: url,
      initialCrop: found.crop,
    });
  };

  const handleApplyPhotoCrop = (crop: PhotoCropRect | undefined, naturalAspect: number) => {
    if (!croppingPhoto) return;
    const targetId = croppingPhoto.blockId;
    const spreadAspect = 1.6;
    updateEntry((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => {
        if (b.id !== targetId || b.type !== 'photo') return b;
        const effectiveAspect = crop
          ? naturalAspect * (crop.width / crop.height)
          : naturalAspect;
        // Adjust frame box smoothly to match the new cropped ratio with zero stretching
        let nextW = b.width;
        let nextH = (nextW * spreadAspect) / effectiveAspect;
        if (nextH > 72) {
          nextH = 72;
          nextW = (nextH * effectiveAspect) / spreadAspect;
        }
        if (nextW > 82) {
          nextW = 82;
          nextH = (nextW * spreadAspect) / effectiveAspect;
        }
        return {
          ...b,
          naturalAspect,
          crop,
          imageFit: 'contain',
          zoom: 1,
          focusX: 50,
          focusY: 50,
          width: Math.max(14, Number(nextW.toFixed(2))),
          height: Math.max(14, Number(nextH.toFixed(2))),
        };
      }),
    }));
    setCroppingPhoto(null);
  };

  const handleOpenExportPdf = async () => {
    if (entry && dirtyRef.current) {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      await persistEntry(entry);
      dirtyRef.current = false;
    }
    setExportPdfOpen(true);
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

  // Show interactive Diary Cover first until tapped open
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

  const selectedBlock = activePageView?.blocks.find((b) => b.id === selectedBlockId) || null;
  const activeCoverId: CoverPresetId = settings?.coverPresetId || 'pastel-pink';
  const activeCover = getCoverPreset(activeCoverId);
  const coverIsDark =
    activeCover.id === 'blackpink-edition' ||
    activeCover.id === 'minimal-slate';
  const deskTheme = { bg: activeCover.deskBg, isDark: coverIsDark };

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

      {/* Top Navigation Chrome */}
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

          {/* Center Horizontal Page & Date Flipper */}
          <div className="flex items-center gap-1.5 bg-white/90 text-stone-800 border border-stone-200/80 rounded-full px-2 py-1 shadow-xs">
            <button
              type="button"
              onClick={stepPrev}
              title="Previous page / day (Alt + ←)"
              className="p-1.5 rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              {currentDate}
              {totalPagesForDate > 1 && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-rose-100/80 text-rose-700">
                  {safePageIndex + 1}/{totalPagesForDate}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={stepNext}
              title="Next page / day (Alt + →)"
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
              onClick={handleOpenExportPdf}
              title="Save today or a multi-day Diary Book (with Cover) as a PDF to Google Drive"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-stone-200/80 hover:border-rose-300 hover:bg-rose-50/50 text-xs font-medium text-stone-700 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-rose-400" />
              <span className="hidden sm:inline">Save PDF</span>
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
          {activePageView && settings && (
            <>
              <NotebookSpread
                entry={activePageView}
                coverPresetId={activeCoverId}
                pageIndex={safePageIndex}
                totalPages={totalPagesForDate}
                selectedBlockId={selectedBlockId}
                transitionMode={settings.transitionMode}
                navDirection={navDirection}
                navKey={navKey}
                turningLeafBg={turningLeafBg}
                isLoadingPage={isLoadingEntry}
                loadingDateLabel={currentDate}
                onSelectPage={goToPageOnCurrentDate}
                onAddPage={handleAddPageToDate}
                onDeletePage={handleDeletePageFromDate}
                onSelectBlock={setSelectedBlockId}
                onUpdateEntry={updateEntry}
                onDropFiles={handleUploadPhotos}
                onOpenCropPhoto={handleOpenCropPhoto}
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

        {activePageView && settings && (
          <StyleStudio
            entry={activePageView}
            coverPresetId={activeCoverId}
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
            onOpenCropPhoto={handleOpenCropPhoto}
          />
        )}
      </main>

      {/* Modals */}
      {croppingPhoto && (
        <PhotoCropModal
          src={croppingPhoto.src}
          initialCrop={croppingPhoto.initialCrop}
          onApply={handleApplyPhotoCrop}
          onClose={() => setCroppingPhoto(null)}
        />
      )}

      {exportPdfOpen && normalizedEntry && settings && (
        <ExportPdfModal
          currentEntry={normalizedEntry}
          entriesList={entriesList}
          settings={settings}
          onClose={() => setExportPdfOpen(false)}
        />
      )}

      {calendarOpen && (
        <CalendarModal
          currentDate={currentDate}
          entries={entriesList}
          onSelectDate={(slug) => goToDate(slug, false)}
          onClose={() => setCalendarOpen(false)}
        />
      )}

      {presetGalleryOpen && activePageView && settings && (
        <PresetGalleryModal
          favoritePresets={settings.favoritePresets || DEFAULT_FAVORITE_PRESETS}
          activePresetId={activePageView.style.presetId}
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
            storage.signOutCloud(true);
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
