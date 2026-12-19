import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Image as ImageIcon, Mic } from 'lucide-react';
import type { DiaryEntrySummary } from '../types/diary';
import { MOOD_LIST, getMoodMeta } from '../data/icons';
import { MoodIcon } from './MoodIcon';

interface CalendarModalProps {
  currentDate: string;
  entries: DiaryEntrySummary[];
  onSelectDate: (date: string) => void;
  onClose: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarModal: React.FC<CalendarModalProps> = ({
  currentDate,
  entries,
  onSelectDate,
  onClose,
}) => {
  const [initY, initM] = currentDate.split('-').map(Number);
  const [year, setYear] = useState(initY);
  const [month, setMonth] = useState(initM - 1); // 0-indexed

  const entryMap = useMemo(() => {
    const map = new Map<string, DiaryEntrySummary>();
    entries.forEach((e) => map.set(e.date, e));
    return map;
  }, [entries]);

  const monthTitle = new Date(year, month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{ day: number; slug: string } | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const slug = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, slug });
  }

  const prevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const monthEntries = entries.filter((e) =>
    e.date.startsWith(`${year}-${String(month + 1).padStart(2, '0')}-`)
  );

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#fcfaf7] rounded-3xl shadow-2xl border border-stone-200 max-w-2xl w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200/80 bg-white">
          <div>
            <h2 className="text-lg font-semibold text-stone-800" style={{ fontFamily: "'Playfair Display', serif" }}>
              Mood &amp; Journal Calendar
            </h2>
            <p className="text-xs text-stone-500">
              {monthEntries.length} {monthEntries.length === 1 ? 'entry' : 'entries'} this month · click any day to open
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prevMonth}
              className="p-2 rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-stone-800 min-w-[130px] text-center">
              {monthTitle}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-2 rounded-full hover:bg-stone-100 text-stone-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 ml-2 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="p-5">
          <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            {WEEKDAYS.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {cells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-20" />;
              const summary = entryMap.get(cell.slug);
              const moodMeta = getMoodMeta(summary?.mood || null);
              const isSelected = cell.slug === currentDate;

              return (
                <button
                  key={cell.slug}
                  type="button"
                  onClick={() => {
                    onSelectDate(cell.slug);
                    onClose();
                  }}
                  className={`h-20 rounded-2xl border p-2 flex flex-col justify-between text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-pink-500 ring-2 ring-pink-200 bg-pink-50/40'
                      : summary
                      ? 'border-stone-200 bg-white hover:border-pink-300 shadow-xs'
                      : 'border-transparent bg-stone-100/60 hover:bg-white hover:border-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-pink-700' : summary ? 'text-stone-800' : 'text-stone-400'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {summary && !moodMeta && (
                      <span className="w-1.5 h-1.5 rounded-full bg-pink-400" title="Entry saved" />
                    )}
                  </div>

                  {/* Mood Icon Centered */}
                  <div className="flex items-center justify-center my-auto">
                    {moodMeta ? (
                      <div
                        className="p-1.5 rounded-full"
                        style={{ backgroundColor: moodMeta.bgTint, color: moodMeta.color }}
                        title={moodMeta.label}
                      >
                        <MoodIcon mood={moodMeta.id} className="w-5 h-5" />
                      </div>
                    ) : summary ? (
                      <span className="text-[10px] text-stone-400 truncate max-w-full">
                        {summary.title || 'Journaled'}
                      </span>
                    ) : null}
                  </div>

                  {/* Tiny media indicators */}
                  <div className="flex items-center justify-end gap-1 text-[10px] text-stone-400 h-3">
                    {summary && summary.photoCount > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <ImageIcon className="w-2.5 h-2.5" />
                        {summary.photoCount}
                      </span>
                    )}
                    {summary && summary.recordingCount > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        <Mic className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Mood Legend */}
          <div className="mt-5 pt-4 border-t border-stone-200/80 flex flex-wrap items-center justify-center gap-4 text-xs text-stone-600">
            {MOOD_LIST.map((m) => (
              <span key={m.id} className="inline-flex items-center gap-1.5">
                <span
                  className="p-1 rounded-full"
                  style={{ backgroundColor: m.bgTint, color: m.color }}
                >
                  <MoodIcon mood={m.id} className="w-3.5 h-3.5" />
                </span>
                {m.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
