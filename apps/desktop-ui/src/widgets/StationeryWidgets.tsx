import React, { useMemo, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Pencil,
  Plus,
  Sparkles,
  X,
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
    <div className="flex flex-col gap-2">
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
          useMochiStore.getState().setJournalOpen(true);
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
    <div className="relative flex flex-col gap-1.5 text-xs">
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
                    ? 'ring-1 ring-[var(--accent-primary)] text-[var(--text-primary)]'
                    : 'text-[var(--text-primary)] hover:bg-[var(--surface-interactive)]'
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
              <div key={ev.id} className="flex items-center justify-between gap-1.5 text-[11px] text-[var(--text-primary)]">
                <span className="truncate font-medium">{ev.title}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[9px] font-bold shrink-0 tabular-nums">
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
// 4. TWO-LINE TYPOGRAPHIC POSTER & LOCAL PHOTO FRAME CARD (v4.1 Inline Editable)
// ============================================================================
export const PosterQuoteCardBody: React.FC = () => {
  const { profile, settings, refreshBootstrap } = useMochiStore();
  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const rawL1 = profile?.poster_quote?.trim() || '';
  const rawL2 = profile?.poster_quote_line_2?.trim() || '';
  const line1 = rawL1 || themeDef.defaultPosterLine1 || 'Cintai diri sendiri,';
  const line2 = rawL1 || rawL2 ? rawL2 : themeDef.defaultPosterLine2 || 'setiap hari';
  const img = profile?.poster_image_path;

  const [editing, setEditing] = useState(false);
  const [l1Input, setL1Input] = useState(line1);
  const [l2Input, setL2Input] = useState(line2);

  const openInlineEdit = () => {
    setL1Input(rawL1 || line1);
    setL2Input(rawL2 || line2);
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await commands.updateV2Personalization({
      display_name: null,
      poster_quote: l1Input.trim(),
      poster_quote_line_2: l2Input.trim(),
      poster_image_path: null,
      icon_safe_zone: null,
      icon_safe_margin_px: null,
      animations_enabled: null,
      onboarding_completed: null,
      show_greeting_pill: null,
    });
    await commands.playUiSfx('task_complete');
    setEditing(false);
    await refreshBootstrap();
  };

  const handlePickPosterImg = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const selected = await openDialog({
      multiple: false,
      title: 'Pilih Foto Poster Kartu',
      filters: [{ name: 'Foto', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
    });
    if (typeof selected === 'string') {
      await commands.importPosterPhoto(selected);
      await commands.playUiSfx('camera_shutter');
      await refreshBootstrap();
    }
  };

  if (editing) {
    return (
      <form
        onSubmit={handleSave}
        onPointerDown={(e) => e.stopPropagation()}
        className="flex flex-col justify-between gap-1.5 h-full"
      >
        <input
          value={l1Input}
          onChange={(e) => setL1Input(e.target.value)}
          placeholder="Kutipan baris 1..."
          className="px-2 py-1 rounded-lg bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
          autoFocus
        />
        <div className="flex items-center gap-1">
          <input
            value={l2Input}
            onChange={(e) => setL2Input(e.target.value)}
            placeholder="Baris 2..."
            className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)] outline-none focus:border-[var(--accent-primary)]"
          />
          <button
            type="button"
            onClick={handlePickPosterImg}
            title="Ganti foto poster"
            className="p-1 rounded-lg bg-[var(--surface-interactive)] text-[var(--accent-primary)] hover:opacity-85 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="submit"
            title="Simpan"
            className="p-1 rounded-lg bg-[var(--accent-primary)] text-white hover:opacity-90 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            title="Batal"
            className="p-1 rounded-lg bg-[var(--surface-interactive)] text-[var(--text-muted)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    );
  }

  return (
    <div
      onClick={openInlineEdit}
      title="Klik untuk ubah kutipan atau foto langsung di sini"
      className="group flex items-center gap-2.5 h-full cursor-pointer"
    >
      {img ? (
        <img
          src={img}
          alt="Poster"
          className="w-12 h-12 rounded-xl object-cover border-2 border-white shadow-sm shrink-0"
        />
      ) : (
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--accent-primary)]/15 to-[var(--surface-interactive)] border border-[var(--border-subtle)] flex items-center justify-center text-xl shadow-inner shrink-0">
          🌼
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-widest font-bold text-[var(--accent-primary)] flex items-center justify-between gap-1">
          <span className="flex items-center gap-1 truncate">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span className="truncate">{profile?.display_name || 'Nova Friend'}</span>
          </span>
          <Pencil className="w-2.5 h-2.5 opacity-0 group-hover:opacity-80 shrink-0 transition-opacity" />
        </div>
        <div
          className="text-xs font-extrabold italic leading-snug mt-0.5 line-clamp-1 text-[var(--text-primary)]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {line1}
        </div>
        {line2 && (
          <div
            className="text-[11px] font-medium text-[var(--text-secondary)] leading-tight line-clamp-1 mt-0.5"
            style={{ fontFamily: 'var(--font-handwriting, var(--font-sans))' }}
          >
            {line2}
          </div>
        )}
      </div>
    </div>
  );
};
