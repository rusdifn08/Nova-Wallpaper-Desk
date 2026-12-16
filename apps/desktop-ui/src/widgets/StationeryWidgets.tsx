import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
} from 'lucide-react';
import { commands } from '../bindings';
import { RedBinderClipSvg } from '../components/craft/CraftHardware';
import { useMochiStore } from '../store/useMochiStore';
import { getThemeDef } from '../themes/themeCatalog';
import { PomodoroGadgetRenderer } from './pomodoro/SkeuomorphicPomodoro';

// ============================================================================
// 1. SKEUOMORPHIC POMODORO GADGET SHELLS (Fokus FM / Kamera Kenangan / MP3 / CRT)
// ============================================================================
export const FokusFmWidgetBody: React.FC = () => {
  return <PomodoroGadgetRenderer />;
};

// ============================================================================
// 2. DAILY PROGRESS SUMMARY CARD + "jurnal ✎" CTA
// ============================================================================
export const DailyProgressCardBody: React.FC = () => {
  const { dailyProgress } = useMochiStore();

  return (
    <div className="flex flex-col justify-between gap-2.5 h-full">
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="p-1.5 rounded-xl bg-[var(--surface-interactive)]">
          <div className="text-lg font-extrabold tabular-nums text-[var(--accent-primary)]">
            {dailyProgress?.focus_sessions_today ?? 0}
          </div>
          <div className="text-[10px] font-semibold text-[var(--text-secondary)]">sesi fokus</div>
        </div>
        <div className="p-1.5 rounded-xl bg-[var(--surface-interactive)]">
          <div className="text-lg font-extrabold tabular-nums text-[var(--accent-secondary)]">
            {dailyProgress?.focus_minutes_today ?? 0}
          </div>
          <div className="text-[10px] font-semibold text-[var(--text-secondary)]">menit</div>
        </div>
        <div className="p-1.5 rounded-xl bg-[var(--surface-interactive)]">
          <div className="text-lg font-extrabold tabular-nums text-[var(--accent-warm)]">
            {dailyProgress?.tasks_completed_today ?? 0}
          </div>
          <div className="text-[10px] font-semibold text-[var(--text-secondary)]">tugas beres</div>
        </div>
      </div>

      <button
        type="button"
        onClick={async () => {
          await commands.playUiSfx('page_flip');
          await commands.openDashboardWithView('journal');
        }}
        className="mochi-tactile-btn w-full py-2 px-3 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <BookOpen className="w-3.5 h-3.5" /> jurnal ✎
      </button>
    </div>
  );
};

// ============================================================================
// 3. TEAR-OFF MONTHLY CALENDAR + AGENDA WIDGET
// ============================================================================
const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const DAYS_SHORT = ['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'];

export const TearOffCalendarWidgetBody: React.FC = () => {
  const { calendarEvents, settings } = useMochiStore();
  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedDayKey, setSelectedDayKey] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });

  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday=0

  const eventDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const ev of calendarEvents) set.add(ev.local_date_key);
    return set;
  }, [calendarEvents]);

  const upcomingAgenda = useMemo(() => {
    return calendarEvents
      .filter((e) => e.local_date_key >= todayKey)
      .slice(0, 3);
  }, [calendarEvents, todayKey]);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const [yy, mm, dd] = selectedDayKey.split('-').map(Number);
    const start = new Date(yy, (mm || 1) - 1, dd || 1, 9, 0, 0).getTime();
    await commands.createLocalCalendarEvent({
      title: newTitle.trim(),
      description: null,
      location: null,
      start_at: start,
      end_at: start + 3_600_000,
      is_all_day: false,
      local_date_key: selectedDayKey,
      reminder_minutes_before: 15,
    });
    setNewTitle('');
    setAdding(false);
  };

  return (
    <div className="relative flex flex-col gap-2 h-full justify-between text-xs">
      {themeDef.hasBinderClip && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-20">
          <RedBinderClipSvg />
        </div>
      )}
      {/* Month Header — Editorial RetroDesk typography */}
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--border-subtle)]/70">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="font-extrabold text-sm tracking-tight text-[var(--text-primary)] truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {MONTHS_ID[month]}
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] text-[10px] font-extrabold tabular-nums">
            {year}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
            className="p-1 rounded-lg hover:bg-[var(--surface-interactive)] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
            className="p-1 rounded-lg hover:bg-[var(--surface-interactive)] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAdding(!adding)}
            className="p-1 rounded-lg bg-[var(--surface-interactive)] text-[var(--accent-primary)] cursor-pointer"
            title="Tambah Acara Lokal"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Calendar Mini Grid */}
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px]">
        {DAYS_SHORT.map((d) => (
          <div key={d} className="font-bold text-[var(--text-muted)] py-0.5">
            {d}
          </div>
        ))}
        {Array.from({ length: firstWeekday }).map((_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, idx) => {
          const day = idx + 1;
          const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isToday = key === todayKey;
          const isSel = key === selectedDayKey;
          const hasEvent = eventDateSet.has(key);
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedDayKey(key)}
              className={`relative py-0.5 rounded-full tabular-nums font-semibold cursor-pointer ${
                isToday
                  ? 'bg-[var(--accent-primary)] text-white font-bold'
                  : isSel
                  ? 'ring-1 ring-[var(--accent-primary)]'
                  : 'hover:bg-[var(--surface-interactive)]'
              }`}
            >
              {day}
              {hasEvent && !isToday && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[var(--accent-primary)]" />
              )}
            </button>
          );
        })}
      </div>

      {adding && (
        <form onSubmit={handleCreateEvent} className="flex gap-1">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={`Acara ${selectedDayKey}...`}
            className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[var(--surface-interactive)] text-[11px] outline-none"
          />
          <button
            type="submit"
            className="px-2 py-1 rounded-lg bg-[var(--accent-primary)] text-white text-[10px] font-bold cursor-pointer"
          >
            Simpan
          </button>
        </form>
      )}

      {/* Integrated Agenda */}
      <div className="border-t border-dashed border-[var(--border-subtle)] pt-1.5 flex flex-col gap-1">
        <div className="text-[10px] uppercase tracking-wider font-bold text-[var(--text-muted)] flex items-center gap-1">
          <CalendarDays className="w-3 h-3" /> agenda
        </div>
        {upcomingAgenda.length === 0 ? (
          <div className="text-[11px] text-[var(--text-muted)]">Belum ada agenda mendatang.</div>
        ) : (
          upcomingAgenda.map((ev) => {
            const dt = new Date(ev.start_at);
            const timeLabel = ev.is_all_day
              ? 'SEHARIAN'
              : `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
            return (
              <div key={ev.id} className="flex items-center justify-between gap-1.5 text-[11px]">
                <span className="truncate font-medium">{ev.title}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[var(--surface-interactive)] text-[9px] font-bold shrink-0 tabular-nums">
                  {ev.local_date_key.slice(5)} · {timeLabel}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. TWO-LINE TYPOGRAPHIC POSTER & LOCAL PHOTO FRAME CARD (v3.0)
// ============================================================================
export const PosterQuoteCardBody: React.FC = () => {
  const { profile, settings } = useMochiStore();
  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const rawL1 = profile?.poster_quote?.trim() || '';
  const rawL2 = profile?.poster_quote_line_2?.trim() || '';
  const line1 = rawL1 || themeDef.defaultPosterLine1 || 'Cintai diri sendiri,';
  const line2 = rawL1 || rawL2 ? rawL2 : themeDef.defaultPosterLine2 || 'setiap hari';
  const img = profile?.poster_image_path;

  return (
    <div className="flex items-center gap-3 h-full">
      {img ? (
        <img
          src={img}
          alt="Poster"
          className="w-16 h-16 rounded-xl object-cover border-2 border-white shadow-sm shrink-0"
        />
      ) : (
        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[var(--accent-primary)]/15 to-[var(--surface-interactive)] border border-[var(--border-subtle)] flex items-center justify-center text-2xl shadow-inner shrink-0">
          🌼
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--accent-primary)] flex items-center gap-1">
          <Sparkles className="w-3 h-3 shrink-0" />
          <span className="truncate">{profile?.display_name || 'Nova Friend'}</span>
        </div>
        <div
          className="text-sm font-extrabold italic leading-snug mt-0.5 line-clamp-1 text-[var(--text-primary)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {line1}
        </div>
        {line2 && (
          <div
            className="text-xs font-medium text-[var(--text-secondary)] leading-tight line-clamp-1 mt-0.5"
            style={{ fontFamily: 'var(--font-handwriting, var(--font-sans))' }}
          >
            {line2}
          </div>
        )}
      </div>
    </div>
  );
};
