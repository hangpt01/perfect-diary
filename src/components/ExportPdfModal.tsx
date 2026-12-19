import React, { useMemo, useRef, useState } from 'react';
import { X, FileDown, BookOpen, Check, Download, Sparkles } from 'lucide-react';
import type {
  AppSettings,
  DiaryEntry,
  DiaryEntrySummary,
  DiaryPage,
} from '../types/diary';
import { storage } from '../storage/provider';
import { normalizeEntryPages } from '../utils/entryPages';
import {
  buildMultiPagePdfBlob,
  captureElementToJpeg,
  triggerBlobDownload,
  type CapturedPageImage,
} from '../utils/exportPdf';
import { PrintableCoverSpread, PrintableDaySpread } from './PrintablePages';

interface ExportPdfModalProps {
  currentEntry: DiaryEntry;
  entriesList: DiaryEntrySummary[];
  settings: AppSettings;
  onClose: () => void;
}

type ExportScope = 'today' | 'month' | 'range' | 'all';

type OffscreenRenderJob =
  | {
      kind: 'cover';
      rangeLabel: string;
      statsLabel: string;
    }
  | {
      kind: 'page';
      entry: DiaryEntry;
      page: DiaryPage;
      pageNumber: number;
      totalPagesForDay: number;
      photoUrls: Record<string, string>;
    };

export const ExportPdfModal: React.FC<ExportPdfModalProps> = ({
  currentEntry,
  entriesList,
  settings,
  onClose,
}) => {
  const currentMonthPrefix = currentEntry.date.slice(0, 7); // YYYY-MM
  const [scope, setScope] = useState<ExportScope>('today');
  const [includeCover, setIncludeCover] = useState(true);
  const [startDate, setStartDate] = useState(
    entriesList[0]?.date || currentEntry.date
  );
  const [endDate, setEndDate] = useState(
    entriesList[entriesList.length - 1]?.date || currentEntry.date
  );

  const [exporting, setExporting] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    filename: string;
    mirrored: boolean;
    pageCount: number;
    blob: Blob;
  } | null>(null);

  const [renderJob, setRenderJob] = useState<OffscreenRenderJob | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  // Determine which dates will be included (skipping empty days automatically!)
  const targetDates = useMemo(() => {
    const savedSet = new Set(entriesList.map((e) => e.date));
    savedSet.add(currentEntry.date);
    const allSorted = Array.from(savedSet).sort();

    if (scope === 'today') return [currentEntry.date];
    if (scope === 'month') {
      return allSorted.filter((d) => d.startsWith(currentMonthPrefix));
    }
    if (scope === 'range') {
      const from = startDate <= endDate ? startDate : endDate;
      const to = startDate <= endDate ? endDate : startDate;
      return allSorted.filter((d) => d >= from && d <= to);
    }
    return allSorted;
  }, [scope, entriesList, currentEntry.date, currentMonthPrefix, startDate, endDate]);

  const suggestedFilename = useMemo(() => {
    if (scope === 'today') return `${currentEntry.date}.pdf`;
    if (scope === 'month') return `Perfect-Diary-${currentMonthPrefix}.pdf`;
    if (scope === 'range') return `Perfect-Diary-${startDate}_to_${endDate}.pdf`;
    return `Perfect-Diary-Book-${new Date().getFullYear()}.pdf`;
  }, [scope, currentEntry.date, currentMonthPrefix, startDate, endDate]);

  const waitForStagePaint = () =>
    new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => window.setTimeout(resolve, 60)))
    );

  const handleExport = async () => {
    if (targetDates.length === 0) {
      setError('No journaled days found in that range.');
      return;
    }
    setExporting(true);
    setError(null);
    setResult(null);

    try {
      // 1. Load all target entries in chronological order
      setProgressText('Gathering your diary pages…');
      const loadedEntries: Array<DiaryEntry & { pages: DiaryPage[] }> = [];
      for (const date of targetDates) {
        if (date === currentEntry.date) {
          loadedEntries.push(normalizeEntryPages(currentEntry));
        } else {
          const fetched = await storage.getEntry(date);
          if (fetched) loadedEntries.push(normalizeEntryPages(fetched));
        }
      }

      if (loadedEntries.length === 0) {
        throw new Error('No saved diary pages found for the selected dates.');
      }

      const totalDiaryPages = loadedEntries.reduce((sum, e) => sum + e.pages.length, 0);
      // Use 3x Super-Retina for small exports (<= 3 pages), crisp 2.5x for larger multi-day books so file stays fast & light
      const captureScale = totalDiaryPages + (includeCover ? 1 : 0) <= 3 ? 3 : 2.4;
      const captureQuality = totalDiaryPages + (includeCover ? 1 : 0) <= 3 ? 0.94 : 0.91;

      const capturedImages: CapturedPageImage[] = [];

      // 2. Render Cover Page first if enabled
      if (includeCover) {
        setProgressText('Rendering your Diary Cover…');
        const firstDate = loadedEntries[0].date;
        const lastDate = loadedEntries[loadedEntries.length - 1].date;
        const rangeLabel = firstDate === lastDate ? firstDate : `${firstDate}  —  ${lastDate}`;
        const statsLabel = `${loadedEntries.length} ${
          loadedEntries.length === 1 ? 'Day' : 'Days'
        } · ${totalDiaryPages} ${totalDiaryPages === 1 ? 'Page' : 'Pages'}`;

        setRenderJob({ kind: 'cover', rangeLabel, statsLabel });
        await waitForStagePaint();
        if (stageRef.current) {
          capturedImages.push(
            await captureElementToJpeg(stageRef.current, {
              scale: captureScale,
              quality: captureQuality,
            })
          );
        }
      }

      // 3. Render every day & every page within that day
      let renderedCount = 0;
      for (const dayEntry of loadedEntries) {
        // Resolve all photo URLs needed for this day
        const photoUrls: Record<string, string> = {};
        const photoFilenames = new Set<string>();
        for (const p of dayEntry.pages) {
          for (const b of p.blocks) {
            if (b.type === 'photo') photoFilenames.add(b.filename);
          }
        }
        await Promise.all(
          Array.from(photoFilenames).map(async (fname) => {
            const url = await storage.resolveMediaUrl(dayEntry.date, fname);
            if (url) photoUrls[fname] = url;
          })
        );

        for (let i = 0; i < dayEntry.pages.length; i++) {
          renderedCount++;
          setProgressText(
            `Rendering ${dayEntry.date}${
              dayEntry.pages.length > 1 ? ` (Page ${i + 1}/${dayEntry.pages.length})` : ''
            } · ${renderedCount} of ${totalDiaryPages}…`
          );

          setRenderJob({
            kind: 'page',
            entry: dayEntry,
            page: dayEntry.pages[i],
            pageNumber: i + 1,
            totalPagesForDay: dayEntry.pages.length,
            photoUrls,
          });
          await waitForStagePaint();
          if (stageRef.current) {
            capturedImages.push(
              await captureElementToJpeg(stageRef.current, {
                scale: captureScale,
                quality: captureQuality,
              })
            );
          }
        }
      }

      setRenderJob(null);
      setProgressText('Building PDF & saving to Google Drive…');
      const pdfBlob = buildMultiPagePdfBlob(capturedImages);
      const saved = await storage.exportPdf(currentEntry.date, pdfBlob, suggestedFilename);

      setResult({
        filename: saved.filename,
        mirrored: saved.mirrored,
        pageCount: capturedImages.length,
        blob: pdfBlob,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRenderJob(null);
      setExporting(false);
      setProgressText('');
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 bg-stone-900/45 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl border border-stone-200 max-w-lg w-full overflow-hidden text-stone-800">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100">
            <div>
              <h2
                className="text-lg font-semibold inline-flex items-center gap-2"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                <BookOpen className="w-4 h-4 text-rose-400" />
                Save Diary as PDF Book
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Saves directly to Google Drive (<code>PDFs/</code>) with optional cover page &amp; multiple days.
              </p>
            </div>
            <button
              type="button"
              disabled={exporting}
              onClick={onClose}
              className="p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 text-xs">
            {/* Scope Selector */}
            <div>
              <div className="font-semibold text-stone-700 mb-2">Which pages to include?</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'today', title: `This Day (${currentEntry.date})`, desc: 'All pages from this date' },
                    { id: 'month', title: `This Month (${currentMonthPrefix})`, desc: 'All written days this month' },
                    { id: 'range', title: 'Custom Date Range', desc: 'Pick a trip or week' },
                    { id: 'all', title: 'Entire Diary Book', desc: 'All journaled days so far' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={exporting}
                    onClick={() => {
                      setScope(opt.id);
                      setResult(null);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      scope === opt.id
                        ? 'border-rose-300 bg-rose-50/45 ring-1 ring-rose-200'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <div className="font-semibold text-stone-800">{opt.title}</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {scope === 'range' && (
              <div className="grid grid-cols-2 gap-3 bg-stone-50 p-3 rounded-2xl border border-stone-200/80">
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">From Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-stone-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">To Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-stone-700 outline-none"
                  />
                </div>
              </div>
            )}

            {/* Cover Page Toggle */}
            <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-stone-200 bg-stone-50/70 cursor-pointer">
              <input
                type="checkbox"
                checked={includeCover}
                disabled={exporting}
                onChange={(e) => setIncludeCover(e.target.checked)}
                className="accent-rose-400 w-4 h-4 mt-0.5"
              />
              <div>
                <div className="font-semibold text-stone-800 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                  Include my Diary Cover as Page 1
                </div>
                <div className="text-[11px] text-stone-500 mt-0.5">
                  Opens your PDF with your customized hardcover design, title, and date range—followed by each journaled day (empty days are skipped automatically).
                </div>
              </div>
            </label>

            {/* Summary Preview */}
            <div className="flex items-center justify-between text-[11px] text-stone-500 bg-stone-50 rounded-xl px-3.5 py-2.5 border border-stone-200/70">
              <span>
                File: <strong className="font-mono text-stone-700">PDFs/{suggestedFilename}</strong>
              </span>
              <span>
                {targetDates.length} {targetDates.length === 1 ? 'day' : 'days'} selected
              </span>
            </div>

            {exporting && (
              <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 text-rose-800 flex items-center gap-2.5">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-rose-400 border-t-transparent animate-spin shrink-0" />
                <span className="font-medium">{progressText || 'Preparing PDF…'}</span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700">
                {error}
              </div>
            )}

            {result && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-2.5">
                <div className="font-semibold inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  Saved {result.filename} ({result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'})
                  {result.mirrored ? ' to Google Drive!' : ' locally!'}
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(result.blob, result.filename)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100/60 text-emerald-800 font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF Copy
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="px-6 py-4 border-t border-stone-100 bg-stone-50/50 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-stone-600 hover:bg-stone-200/70 cursor-pointer disabled:opacity-40"
            >
              Close
            </button>
            <button
              type="button"
              disabled={exporting || targetDates.length === 0}
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              <FileDown className="w-3.5 h-3.5" />
              {exporting ? 'Creating PDF…' : 'Save PDF to Google Drive'}
            </button>
          </div>
        </div>
      </div>

      {/* Hidden Offscreen Print Stage (1160x760px) used only while rendering PDF pages */}
      {renderJob && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            width: '1160px',
            height: '760px',
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          <div ref={stageRef} style={{ width: '1160px', height: '760px' }}>
            {renderJob.kind === 'cover' ? (
              <PrintableCoverSpread
                coverPresetId={settings.coverPresetId || 'pastel-pink'}
                title={settings.coverTitle || 'Perfect Diary'}
                subtitle={settings.coverSubtitle || 'Little moments & memories'}
                rangeLabel={renderJob.rangeLabel}
                statsLabel={renderJob.statsLabel}
              />
            ) : (
              <PrintableDaySpread
                entry={renderJob.entry}
                page={renderJob.page}
                pageNumber={renderJob.pageNumber}
                totalPagesForDay={renderJob.totalPagesForDay}
                photoUrls={renderJob.photoUrls}
                coverPresetId={settings.coverPresetId || 'pastel-pink'}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
};
