import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Droplets,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  Wind,
} from 'lucide-react';
import {
  commands,
  type Countdown,
  type DailyCheckin,
  type Habit,
  type Note,
  type PomodoroMode,
  type PomodoroState,
  type SoundTrackConfig,
  type SystemMetrics,
  type Task,
  type UserProfile,
  type WellnessSummary,
  type WidgetInstance,
} from '../bindings';
import { RedBinderClipSvg, TranslucentTapeHandle } from '../components/craft/CraftHardware';
import {
  clampDragAgainstObstacles,
  clampResizeAgainstObstacles,
  type GridRect,
} from '../layout/NovaBentoLayoutEngine';
import { useMochiStore } from '../store/useMochiStore';
import { getThemeDef } from '../themes/themeCatalog';
import { AppGenreFenceCardBody, AppGenreFoldersWidget } from './apps/AppGenreFoldersWidget';
import {
  DailyProgressCardBody,
  TearOffCalendarWidgetBody,
} from './StationeryWidgets';
import { AnalogSoundMixerCard } from './v5/AnalogSoundMixerCard';
import { BotanicalHabitCard } from './v5/BotanicalHabitCard';
import { EditorialQuoteCard } from './v5/EditorialQuoteCard';
import { FocusIntentionRibbon } from './v5/FocusIntentionRibbon';
import { OrganicWellnessCard } from './v5/OrganicWellnessCard';
import { TelemetryMonitorCard } from './v5/TelemetryMonitorCard';
import { UnifiedEditablePomodoroCard } from './v5/UnifiedEditablePomodoroCard';
import { VinylMusicPlayerCard } from './v5/VinylMusicPlayerCard';

interface WidgetRenderProps {
  widget: WidgetInstance;
}

function formatClockTime(secs: number): string {
  const s = Math.max(0, secs);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const PomodoroWidgetBody: React.FC = () => {
  const pomodoro = useMochiStore((s) => s.pomodoro);
  const tasks = useMochiStore((s) => s.tasks);
  const [selectedMode, setSelectedMode] = useState<PomodoroMode>('pomodoro');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');

  const activeTasks = tasks.filter((t) => t.status !== 'done').slice(0, 6);
  const isFlow = (pomodoro?.mode ?? selectedMode) === 'flowtime';
  const displaySec = isFlow
    ? pomodoro?.elapsed_sec ?? 0
    : pomodoro?.remaining_sec ?? 25 * 60;
  const planned = Math.max(1, pomodoro?.planned_sec ?? 25 * 60);
  const progress = isFlow
    ? ((pomodoro?.elapsed_sec ?? 0) % 60) / 60
    : pomodoro?.is_running
    ? Math.max(0, Math.min(1, 1 - displaySec / planned))
    : 0;

  const radius = 36;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - progress);

  const startFocus = async () => {
    const task = activeTasks.find((t) => t.id === selectedTaskId);
    await commands.startPomodoro(
      selectedMode,
      null,
      task ? task.id : null,
      task ? task.title : null,
    );
  };

  return (
    <div className="flex flex-col gap-2.5 h-full justify-between">
      <div className="flex items-center gap-3">
        <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 88 88">
            <circle cx="44" cy="44" r={radius} stroke="var(--surface-interactive)" strokeWidth="7" fill="none" />
            <circle
              cx="44"
              cy="44"
              r={radius}
              stroke="var(--accent-primary)"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.5s linear' }}
            />
          </svg>
          <span className="absolute text-base font-bold tabular-nums tracking-tight">
            {formatClockTime(displaySec)}
          </span>
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="text-xs font-semibold text-[var(--accent-primary)] truncate">
            {pomodoro?.phase_label ?? 'Focus Ready'}
          </div>
          {!pomodoro?.is_running ? (
            <>
              <select
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value as PomodoroMode)}
                className="text-xs px-2 py-1 rounded-lg bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[var(--text-primary)] outline-none"
              >
                <option value="pomodoro">Classic 25/5</option>
                <option value="deep_work">Deep Work 50/10</option>
                <option value="ultradian">Ultradian 90/20</option>
                <option value="flowtime">Flowtime Stopwatch</option>
                <option value="short_break">Short Break 5m</option>
              </select>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="text-[11px] px-2 py-1 rounded-lg bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[var(--text-secondary)] outline-none truncate"
              >
                <option value="">Link active task...</option>
                {activeTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              {pomodoro.linked_task_title || 'Unlinked deep focus'}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        {!pomodoro?.is_running ? (
          <button
            type="button"
            onClick={startFocus}
            className="flex-1 py-1.5 px-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-transform cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Start
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => commands.pauseResumePomodoro()}
              className="flex-1 py-1.5 px-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 cursor-pointer"
            >
              {pomodoro.is_paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {pomodoro.is_paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() => commands.extendPomodoro(5)}
              className="py-1.5 px-2 rounded-xl bg-[var(--surface-interactive)] text-xs font-semibold hover:opacity-85 cursor-pointer"
              title="Extend +5 minutes"
            >
              +5m
            </button>
            <button
              type="button"
              onClick={() => commands.stopPomodoro()}
              className="p-1.5 rounded-xl bg-[var(--surface-interactive)] text-[var(--status-danger)] hover:opacity-85 cursor-pointer"
              title="Finish / Stop"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export const QuickTodoWidgetBody: React.FC = () => {
  const tasks = useMochiStore((s) => s.tasks);
  const settings = useMochiStore((s) => s.settings);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);
  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const [quickInput, setQuickInput] = useState('');
  const [newPriority, setNewPriority] = useState<1 | 2 | 3>(2);
  const [popId, setPopId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'active' | 'all' | 'done'>('active');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const activeTasks = tasks.filter((t) => t.status !== 'done').slice(0, 6);
  const doneTasks = tasks.filter((t) => t.status === 'done').slice(0, 4);
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const pctDone = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  const submitQuick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    await commands.createTask({
      title: quickInput.trim(),
      project_id: null,
      parent_task_id: null,
      description_md: null,
      status: null,
      priority: newPriority,
      quest_type: null,
      estimated_pomodoros: null,
      due_at: null,
      scheduled_start_at: null,
      scheduled_end_at: null,
      recurrence_rule: null,
      tags: [],
    });
    setQuickInput('');
    await refreshBootstrap();
  };

  const handleComplete = async (id: string) => {
    setPopId(id);
    await commands.completeTask(id);
    setTimeout(() => setPopId(null), 500);
  };

  const handleCyclePriority = async (t: Task) => {
    const nextPriority = t.priority <= 1 ? 2 : t.priority === 2 ? 3 : 1;
    await commands.updateTask({
      id: t.id,
      title: null,
      project_id: null,
      description_md: null,
      status: null,
      priority: nextPriority,
      quest_type: null,
      estimated_pomodoros: null,
      due_at: null,
      scheduled_start_at: null,
      scheduled_end_at: null,
      recurrence_rule: null,
      sort_order: null,
    });
    await refreshBootstrap();
  };

  const handleCommitTaskTitle = async (t: Task) => {
    const cleaned = editingTitle.trim();
    if (cleaned && cleaned !== t.title) {
      await commands.updateTask({
        id: t.id,
        title: cleaned,
        project_id: null,
        description_md: null,
        status: null,
        priority: null,
        quest_type: null,
        estimated_pomodoros: null,
        due_at: null,
        scheduled_start_at: null,
        scheduled_end_at: null,
        recurrence_rule: null,
        sort_order: null,
      });
      await refreshBootstrap();
    }
    setEditingTaskId(null);
  };

  const handleStartFocusOnTask = async (t: Task) => {
    const workMins = settings?.pomodoro.work_minutes ?? 25;
    await commands.startPomodoro(workMins >= 45 ? 'deep_work' : 'pomodoro', workMins, t.id, t.title);
  };

  const handleDelete = async (id: string) => {
    await commands.deleteTask(id);
    await refreshBootstrap();
  };

  return (
    <div
      className={`relative flex flex-col gap-2 h-full p-2.5 ${
        themeDef.hasBinderClip ? 'nova-lined-paper rounded-lg' : ''
      }`}
    >
      {themeDef.hasBinderClip && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <RedBinderClipSvg />
        </div>
      )}

      <div className="flex flex-col gap-1.5 pb-1.5 border-b border-[var(--border-subtle)]/70">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold tracking-tight text-[var(--text-secondary)] tabular-nums">
            To-Do · {doneCount}/{tasks.length} ({pctDone}%)
          </span>
          <div className="inline-flex rounded-lg bg-[var(--surface-interactive)] p-0.5 text-[9.5px] font-bold">
            {(
              [
                { id: 'active', label: 'Aktif' },
                { id: 'all', label: 'Semua' },
                { id: 'done', label: 'Selesai' },
              ] as const
            ).map((fm) => (
              <button
                key={fm.id}
                type="button"
                onClick={() => setFilterMode(fm.id)}
                className={`px-1.5 py-0.5 rounded-md cursor-pointer transition-colors ${
                  filterMode === fm.id
                    ? 'bg-[var(--surface-widget-elevated)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {fm.label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--surface-interactive)] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)] transition-all duration-300"
            style={{ width: `${pctDone}%` }}
          />
        </div>
      </div>

      <form onSubmit={submitQuick} className="flex items-center gap-1.5">
        <input
          value={quickInput}
          onChange={(e) => setQuickInput(e.target.value)}
          placeholder="+ Tambah tugas..."
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] placeholder:text-[var(--text-muted)] transition-colors"
        />
        <button
          type="button"
          onClick={() => setNewPriority((p) => (p === 1 ? 2 : p === 2 ? 3 : 1))}
          title="Pilih prioritas tugas baru"
          className={`px-1.5 py-1.5 rounded-lg text-[10px] font-bold tabular-nums cursor-pointer ${
            newPriority === 1
              ? 'bg-rose-500 text-white'
              : newPriority === 2
              ? 'bg-[var(--accent-primary)] text-white'
              : 'bg-[var(--surface-interactive)] text-[var(--text-secondary)]'
          }`}
        >
          P{newPriority}
        </button>
        <button
          type="submit"
          aria-label="Tambah tugas"
          className="p-1.5 rounded-lg bg-[var(--accent-primary)] text-white hover:opacity-90 active:scale-95 transition-all cursor-pointer shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </form>

      <div className="flex-1 overflow-y-auto mochi-scroll flex flex-col gap-1">
        {filterMode !== 'done' && (
          activeTasks.length === 0 ? (
            <div className="text-xs text-[var(--text-muted)] py-4 text-center">Semua tugas hari ini selesai</div>
          ) : (
            activeTasks.map((t) => (
            <div
              key={t.id}
              className={`group flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[var(--surface-interactive)]/55 hover:bg-[var(--surface-interactive)] transition-all ${
                popId === t.id ? 'scale-95 opacity-60 line-through' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => handleComplete(t.id)}
                title="Selesaikan tugas"
                className="w-5 h-5 shrink-0 flex items-center justify-center text-[var(--accent-primary)] hover:scale-110 active:scale-90 transition-transform cursor-pointer"
              >
                {popId === t.id ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
              </button>

              {editingTaskId === t.id ? (
                <input
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onBlur={() => handleCommitTaskTitle(t)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCommitTaskTitle(t);
                    if (e.key === 'Escape') setEditingTaskId(null);
                  }}
                  autoFocus
                  className="flex-1 min-w-0 rounded border border-[var(--accent-primary)] bg-white px-1.5 py-0.5 text-xs text-slate-900 outline-none"
                />
              ) : (
                <span
                  onDoubleClick={() => {
                    setEditingTitle(t.title);
                    setEditingTaskId(t.id);
                  }}
                  title="Klik 2x untuk ubah nama tugas"
                  className="text-xs font-medium flex-1 truncate text-[var(--text-primary)] cursor-text"
                >
                  {t.title}
                </span>
              )}

              <button
                type="button"
                onClick={() => handleStartFocusOnTask(t)}
                title="Mulai Pomodoro untuk tugas ini"
                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/15 transition-all cursor-pointer shrink-0"
              >
                <Play className="w-3 h-3 fill-current" />
              </button>

              <button
                type="button"
                onClick={() => handleCyclePriority(t)}
                title="Klik untuk ganti prioritas (P1 / P2 / P3)"
                className="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 tabular-nums cursor-pointer"
                style={{
                  background:
                    t.priority === 1
                      ? '#E11D48'
                      : t.priority === 2
                      ? 'var(--accent-primary)'
                      : 'var(--surface-widget)',
                  color: t.priority <= 2 ? '#fff' : 'var(--text-secondary)',
                }}
              >
                P{t.priority}
              </button>

              <button
                type="button"
                onClick={() => handleDelete(t.id)}
                title="Hapus tugas"
                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--status-danger)] transition-all cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))
        )
        )}

        {filterMode !== 'active' && doneTasks.length > 0 && (
          <div className="mt-1 pt-1.5 border-t border-dashed border-[var(--border-subtle)] flex flex-col gap-1">
            {doneTasks.map((t) => (
              <div key={t.id} className="group flex items-center gap-2 px-2 py-1 rounded-lg opacity-70">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[var(--status-success)]" />
                <span className="text-[11px] flex-1 truncate line-through text-[var(--text-muted)]">{t.title}</span>
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  title="Hapus tugas"
                  className="opacity-0 group-hover:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-[var(--status-danger)] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        {filterMode === 'done' && doneTasks.length === 0 && (
          <div className="text-xs text-[var(--text-muted)] py-4 text-center">Belum ada tugas selesai</div>
        )}
      </div>
    </div>
  );
};

export const HabitGardenWidgetBody: React.FC = () => {
  const habits = useMochiStore((s) => s.habits);

  return (
    <div className="flex flex-col gap-1.5">
      {habits.slice(0, 4).map((h) => (
        <button
          key={h.id}
          type="button"
          onClick={() => commands.logHabitToday(h.id, 1, false)}
          className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)]/70 hover:bg-[var(--surface-interactive)] transition-colors text-left cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            {h.today_completed ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" />
            ) : (
              <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            )}
            <span className={`text-xs truncate ${h.today_completed ? 'line-through text-[var(--text-muted)]' : ''}`}>
              {h.title}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-[11px] tabular-nums font-semibold">
            {h.habit_type === 'numeric' && (
              <span className="text-[var(--text-secondary)]">
                {h.today_value}/{h.target_value}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5 text-[var(--accent-warm)]">
              <Flame className="w-3 h-3" /> {h.current_streak}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
};

export const SoundMixerWidgetBody: React.FC = () => {
  const audio = useMochiStore((s) => s.audio);
  const soundPresets = useMochiStore((s) => s.soundPresets);

  const featuredTracks = [
    { id: 'rain_glass', label: 'Rain on Glass' },
    { id: 'cafe_murmur', label: 'Cozy Cafe' },
    { id: 'brown_noise', label: 'Brown Noise' },
    { id: 'cat_purr', label: 'Cat Purr' },
    { id: 'fireplace', label: 'Fireplace' },
  ];

  const volFor = (id: string) => audio?.tracks.find((t) => t.track_id === id)?.vol ?? 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Volume2 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={audio?.master_volume ?? 0.7}
          onChange={(e) => commands.setAudioMasterVolume(parseFloat(e.target.value))}
          className="flex-1 accent-[var(--accent-primary)] cursor-pointer"
        />
        <span className="text-[11px] tabular-nums w-8 text-right">
          {Math.round((audio?.master_volume ?? 0.7) * 100)}%
        </span>
      </div>

      <div className="flex flex-wrap gap-1">
        {soundPresets.slice(0, 3).map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => commands.applySoundPreset(p.master_volume, p.tracks)}
            className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--surface-interactive)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer"
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        {featuredTracks.map((tr) => {
          const val = volFor(tr.id);
          return (
            <div key={tr.id} className="flex items-center gap-2">
              <span className="text-[11px] text-[var(--text-secondary)] w-20 truncate">{tr.label}</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={val}
                onChange={(e) =>
                  commands.setAudioTrack({
                    track_id: tr.id,
                    vol: parseFloat(e.target.value),
                    pan: 0,
                    lowpass: false,
                  })
                }
                className="flex-1 accent-[var(--accent-secondary)] cursor-pointer"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const WellnessWidgetBody: React.FC = () => {
  const wellness = useMochiStore((s) => s.wellness);
  const pct = Math.min(
    100,
    Math.round(((wellness?.water_today_ml ?? 0) / Math.max(1, wellness?.water_goal_ml ?? 2000)) * 100),
  );

  return (
    <div className="flex flex-col gap-2.5 justify-between h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Droplets className="w-4 h-4 text-[var(--status-info)]" />
          <div>
            <div className="text-xs font-semibold tabular-nums">
              {wellness?.water_today_ml ?? 0} / {wellness?.water_goal_ml ?? 2000} ml
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">Hydration ({pct}%)</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => commands.logWellness('water', 250)}
          className="px-2.5 py-1 rounded-xl bg-[var(--status-info)] text-white text-xs font-semibold active:scale-95 cursor-pointer"
        >
          +250ml
        </button>
      </div>

      <div className="w-full h-2 rounded-full bg-[var(--surface-interactive)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: 'var(--status-info)' }}
        />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => commands.logWellness('eye_care', 20)}
          className="px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-[11px] font-medium hover:opacity-85 cursor-pointer"
        >
          👀 20-20-20 ({wellness?.eye_care_today ?? 0})
        </button>
        <button
          type="button"
          onClick={() => commands.logWellness('stretch', 30)}
          className="px-2 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-[11px] font-medium hover:opacity-85 cursor-pointer"
        >
          🧘 Stretch ({wellness?.stretch_today ?? 0})
        </button>
      </div>
    </div>
  );
};

export const ClockWidgetBody: React.FC = () => {
  const [now, setNow] = useState(() => new Date());
  const profile = useMochiStore((s) => s.profile);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const dateStr = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div className="flex flex-col justify-center h-full">
      <div className="flex items-baseline gap-1.5">
        <span className="text-3xl font-bold tabular-nums tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
          {hh}:{mm}
        </span>
        <span className="text-sm font-semibold tabular-nums text-[var(--accent-primary)]">{ss}</span>
      </div>
      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mt-1">
        <span>{dateStr}</span>
        <span className="tabular-nums font-semibold text-[var(--accent-warm)]">
          🪙 {profile?.focus_coins ?? 0} · Lv.{profile?.level ?? 1}
        </span>
      </div>
    </div>
  );
};

export const SystemMonitorWidgetBody: React.FC = () => {
  const m = useMochiStore((s) => s.systemMetrics);
  const perfMode = useMochiStore((s) => s.performanceMode);
  const ramPct = m && m.ram_total_mb > 0 ? Math.round((m.ram_used_mb / m.ram_total_mb) * 100) : 0;

  return (
    <div className="flex flex-col gap-2 text-xs">
      <div className="flex justify-between items-center">
        <span className="text-[var(--text-secondary)]">CPU</span>
        <span className="tabular-nums font-semibold">{(m?.cpu_percent ?? 0).toFixed(1)}%</span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-[var(--surface-interactive)] overflow-hidden">
        <div className="h-full bg-[var(--accent-primary)]" style={{ width: `${Math.min(100, m?.cpu_percent ?? 0)}%` }} />
      </div>
      <div className="flex justify-between items-center">
        <span className="text-[var(--text-secondary)]">RAM</span>
        <span className="tabular-nums font-semibold">{ramPct}%</span>
      </div>
      <div className="w-full h-1.5 rounded-full bg-[var(--surface-interactive)] overflow-hidden">
        <div className="h-full bg-[var(--accent-secondary)]" style={{ width: `${ramPct}%` }} />
      </div>
      <div className="flex justify-between items-center text-[11px] text-[var(--text-muted)]">
        <span>Mode: {perfMode}</span>
        {m?.battery_percent != null && <span>🔋 {m.battery_percent}%</span>}
      </div>
    </div>
  );
};

export const CountdownWidgetBody: React.FC = () => {
  const countdowns = useMochiStore((s) => s.countdowns);
  const cd = countdowns[0];
  if (!cd) {
    return <div className="text-xs text-[var(--text-muted)]">No countdowns yet.</div>;
  }
  const daysLeft = Math.max(0, Math.ceil((cd.target_at - Date.now()) / 86_400_000));
  return (
    <div className="flex items-center justify-between h-full">
      <div className="min-w-0">
        <div className="text-xs font-semibold truncate">{cd.title}</div>
        <div className="text-[11px] text-[var(--text-muted)]">Milestone Countdown</div>
      </div>
      <div className="text-right shrink-0 pl-2">
        <div className="text-2xl font-bold tabular-nums text-[var(--accent-warm)]">{daysLeft}</div>
        <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Days Left</div>
      </div>
    </div>
  );
};

export const DailyIntentionWidgetBody: React.FC = () => {
  const checkin = useMochiStore((s) => s.checkin);
  return (
    <div className="flex flex-col gap-1 justify-center h-full">
      <div className="text-[10px] uppercase tracking-wider text-[var(--accent-primary)] font-semibold flex items-center gap-1">
        <Sparkles className="w-3 h-3" /> Today&apos;s Intention
      </div>
      <div className="text-xs font-medium text-[var(--text-primary)] line-clamp-2">
        {checkin?.morning_intention || 'Set your #1 focus intention inside Dashboard → Wellness & Journal.'}
      </div>
    </div>
  );
};

export const MediaPlayerWidgetBody: React.FC = () => {
  const audio = useMochiStore((s) => s.audio);
  return (
    <div className="flex items-center gap-3 h-full">
      <div
        className={`w-10 h-10 rounded-full bg-gradient-to-tr from-[var(--accent-primary)] to-[var(--accent-warm)] flex items-center justify-center text-white shrink-0 ${
          audio?.local_playing ? 'animate-spin' : ''
        }`}
        style={{ animationDuration: '5s' }}
      >
        🎵
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-semibold truncate">{audio?.local_current_track || 'Local Music Folder'}</div>
        <div className="text-[10px] text-[var(--text-muted)]">
          {audio?.local_playlist.length ?? 0} local tracks
        </div>
      </div>
      <button
        type="button"
        onClick={() => commands.toggleLocalMusic()}
        className="p-2 rounded-full bg-[var(--surface-interactive)] hover:bg-[var(--accent-primary)] hover:text-white cursor-pointer"
      >
        {audio?.local_playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};

const COZY_QUOTES = [
  'Small consistent steps grow the tallest forest.',
  'Breathe softly. Progress is better than perfection.',
  'Your cozy corner is ready whenever you are.',
  'Protect your focus, forgive your breaks.',
];

export const QuoteWidgetBody: React.FC = () => {
  const [idx, setIdx] = useState(() => new Date().getDate() % COZY_QUOTES.length);
  return (
    <div
      onClick={() => setIdx((i) => (i + 1) % COZY_QUOTES.length)}
      className="flex flex-col justify-center h-full cursor-pointer"
      title="Click for next quote"
    >
      <div className="text-xs italic text-[var(--text-secondary)]">“{COZY_QUOTES[idx]}”</div>
    </div>
  );
};

const STICKY_PALETTE: { id: string; bg: string; dot: string; label: string }[] = [
  { id: 'pastel_yellow', bg: 'rgba(255, 247, 205, 0.94)', dot: '#FDE68A', label: 'Kuning Mentega' },
  { id: 'sakura', bg: 'rgba(255, 228, 236, 0.94)', dot: '#FBCFE8', label: 'Sakura Pink' },
  { id: 'mint', bg: 'rgba(220, 248, 231, 0.94)', dot: '#A7F3D0', label: 'Matcha Mint' },
  { id: 'sky', bg: 'rgba(219, 242, 255, 0.94)', dot: '#BAE6FD', label: 'Langit Biru' },
  { id: 'lavender', bg: 'rgba(237, 231, 255, 0.94)', dot: '#DDD6FE', label: 'Lavender' },
];

export const StickyNoteCard: React.FC<{
  note: Note;
  editing: boolean;
  onSave: (note: Note) => void;
  onDelete?: (noteId: string) => void;
  obstacles?: GridRect[];
}> = ({ note, editing, onSave, onDelete, obstacles = [] }) => {
  const obstaclesRef = useRef<GridRect[]>(obstacles);
  obstaclesRef.current = obstacles;
  const [isBlocked, setIsBlocked] = useState(false);
  const [text, setText] = useState(note.content_md);
  const [inlineEditing, setInlineEditing] = useState(false);
  const [activeOp, setActiveOp] = useState<'drag' | 'resize' | null>(null);
  const [liveRect, setLiveRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const liveRectRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const noteRef = useRef(note);
  noteRef.current = note;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const opRef = useRef<{
    mode: 'drag' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  useEffect(() => {
    setText(note.content_md);
  }, [note.content_md]);

  useEffect(() => {
    const onMove = (ev: PointerEvent) => {
      const op = opRef.current;
      if (!op) return;
      const dx = ev.clientX - op.startX;
      const dy = ev.clientY - op.startY;
      const vpW = Math.max(400, window.innerWidth);
      const vpH = Math.max(300, window.innerHeight);
      const rawNext =
        op.mode === 'drag'
          ? {
              x: Math.round(op.origX + dx),
              y: Math.round(op.origY + dy),
              w: op.origW,
              h: op.origH,
            }
          : {
              x: op.origX,
              y: op.origY,
              w: Math.max(160, Math.min(720, Math.round(op.origW + dx))),
              h: Math.max(120, Math.min(640, Math.round(op.origH + dy))),
            };
      const prev = liveRectRef.current ?? {
        x: op.origX,
        y: op.origY,
        w: op.origW,
        h: op.origH,
      };
      const outcome =
        op.mode === 'drag'
          ? clampDragAgainstObstacles(prev, rawNext, obstaclesRef.current, { width: vpW, height: vpH }, 12)
          : clampResizeAgainstObstacles(prev, rawNext, 'se', obstaclesRef.current, 12);
      const next = outcome.rect;
      setIsBlocked(outcome.blocked);
      liveRectRef.current = next;
      setLiveRect(next);
    };
    const onUp = () => {
      if (!opRef.current) return;
      const fin = liveRectRef.current;
      opRef.current = null;
      liveRectRef.current = null;
      setActiveOp(null);
      setLiveRect(null);
      setIsBlocked(false);
      if (fin) {
        onSaveRef.current({
          ...noteRef.current,
          pos_x: fin.x,
          pos_y: fin.y,
          width: fin.w,
          height: fin.h,
        });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const paletteItem =
    STICKY_PALETTE.find((p) => p.id === note.paper_style) ?? STICKY_PALETTE[0];

  const handleTapeMouseDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const orig = { x: note.pos_x, y: note.pos_y, w: note.width, h: note.height };
    opRef.current = {
      mode: 'drag',
      startX: e.clientX,
      startY: e.clientY,
      origX: orig.x,
      origY: orig.y,
      origW: orig.w,
      origH: orig.h,
    };
    liveRectRef.current = orig;
    setActiveOp('drag');
    setLiveRect(orig);
  };

  const handleResizeDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const orig = { x: note.pos_x, y: note.pos_y, w: note.width, h: note.height };
    opRef.current = {
      mode: 'resize',
      startX: e.clientX,
      startY: e.clientY,
      origX: orig.x,
      origY: orig.y,
      origW: orig.w,
      origH: orig.h,
    };
    liveRectRef.current = orig;
    setActiveOp('resize');
    setLiveRect(orig);
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await commands.playUiSfx('sticky_peel');
    if (onDelete) {
      onDelete(note.id);
    } else {
      await commands.deleteNote(note.id);
      await refreshBootstrap();
    }
  };

  const isEditing = editing || inlineEditing;
  const vpWNow = typeof window !== 'undefined' ? Math.max(640, window.innerWidth || 1280) : 1280;
  const vpHNow = typeof window !== 'undefined' ? Math.max(480, window.innerHeight || 720) : 720;
  const rRaw = liveRect ?? { x: note.pos_x, y: note.pos_y, w: note.width, h: note.height };
  const r = {
    ...rRaw,
    x: Math.max(10, Math.min(rRaw.x, Math.max(10, vpWNow - rRaw.w - 10))),
    y: Math.max(12, Math.min(rRaw.y, Math.max(12, vpHNow - rRaw.h - 52))),
  };

  return (
    <div
      data-hitbox-id={`note_${note.id}`}
      className={`group absolute rounded-xl p-3 flex flex-col border border-[#2B1E1A]/15 transition-shadow ${
        isBlocked ? 'ring-2 ring-rose-500' : ''
      }`}
      style={{
        left: `${r.x}px`,
        top: `${r.y}px`,
        width: `${r.w}px`,
        height: `${r.h}px`,
        transform: `rotate(${note.rotation_deg}deg) scale(${activeOp === 'drag' ? 1.02 : 1})`,
        background: paletteItem.bg,
        color: '#3B2B25',
        boxShadow: activeOp
          ? '0 14px 28px rgba(43, 30, 26, 0.24)'
          : 'var(--shadow-widget, 0 8px 20px rgba(43, 30, 26, 0.14))',
        zIndex: activeOp ? 46 : 26,
      }}
    >
      {activeOp === 'resize' && (
        <div className="pointer-events-none absolute -top-6 left-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[9px] font-mono tabular-nums">
          {Math.round(r.w)} × {Math.round(r.h)}
        </div>
      )}
      {/* Draggable Translucent Matte Scotch/Washi Tape Handle */}
      <TranslucentTapeHandle
        onPointerDown={handleTapeMouseDown}
        title="halo! geser aku dari selotipnya"
        className="-mt-5 mb-1.5"
      />

      {/* Header: Title + Color Dots + Delete */}
      <div
        className="flex items-center justify-between gap-1 mb-1 cursor-grab active:cursor-grabbing"
        onPointerDown={handleTapeMouseDown}
      >
        <div className="text-xs font-bold truncate flex-1">{note.title || 'Sticky Note'}</div>
        <div className="flex items-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity">
          {STICKY_PALETTE.map((c) => (
            <button
              key={c.id}
              type="button"
              title={c.label}
              onClick={(e) => {
                e.stopPropagation();
                onSave({ ...note, paper_style: c.id });
              }}
              className={`w-2.5 h-2.5 rounded-full border ${
                note.paper_style === c.id ? 'border-[#2B1E1A] scale-110' : 'border-black/20'
              }`}
              style={{ background: c.dot }}
            />
          ))}
          <button
            type="button"
            title="Hapus sticky note"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleDelete}
            className="ml-0.5 p-0.5 rounded hover:bg-black/10 text-[#6B4F4B] hover:text-rose-700"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {isEditing ? (
        <textarea
          autoFocus={inlineEditing}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            setInlineEditing(false);
            if (text !== note.content_md) {
              onSave({ ...note, content_md: text });
            }
          }}
          placeholder="Tulis pengingat cepat..."
          className="flex-1 w-full bg-transparent text-xs resize-none outline-none leading-relaxed"
        />
      ) : (
        <div
          onClick={() => setInlineEditing(true)}
          title="Klik untuk mengedit catatan"
          className="flex-1 text-xs whitespace-pre-wrap leading-relaxed overflow-y-auto mochi-scroll cursor-text"
        >
          {note.content_md || (
            <span className="opacity-50 italic">Klik untuk menulis catatan...</span>
          )}
        </div>
      )}
      <div
        title="Tarik untuk perbesar / perkecil sticky note"
        onPointerDown={handleResizeDown}
        className="absolute bottom-1 right-1 w-4 h-4 cursor-nwse-resize opacity-35 group-hover:opacity-90 flex items-end justify-end"
      >
        <span className="w-2.5 h-2.5 border-r-2 border-b-2 border-[#3B2B25] rounded-br-xs block" />
      </div>
    </div>
  );
};

export function renderWidgetContent(widget: WidgetInstance): { title: string; body: React.ReactNode } {
  if (widget.widget_type.startsWith('app_fence:')) {
    const folderId = widget.widget_type.slice('app_fence:'.length);
    const folder = useMochiStore.getState().appFolders.find((f) => f.id === folderId);
    return {
      title: folder ? `${folder.icon_emoji} ${folder.name}` : 'Folder Genre',
      body: <AppGenreFenceCardBody folderId={folderId} />,
    };
  }
  switch (widget.widget_type) {
    case 'pomodoro':
    case 'fokus_fm':
      return { title: 'Pomodoro Timer', body: <UnifiedEditablePomodoroCard /> };
    case 'daily_progress':
      return { title: 'Jurnal & Progres', body: <DailyProgressCardBody /> };
    case 'calendar_agenda':
      return { title: 'Kalender & Agenda', body: <TearOffCalendarWidgetBody /> };
    case 'poster_quote':
    case 'quote':
      return { title: 'Poster Kutipan', body: <EditorialQuoteCard /> };
    case 'app_folders':
      return { title: 'Folder Aplikasi', body: <AppGenreFoldersWidget compact={false} /> };
    case 'todo':
      return { title: 'To-Do List', body: <QuickTodoWidgetBody /> };
    case 'habits':
      return { title: 'Habit Tracker', body: <BotanicalHabitCard /> };
    case 'sound_mixer':
      return { title: 'Konsol Suara', body: <AnalogSoundMixerCard /> };
    case 'wellness':
      return { title: 'Wellness & Hidrasi', body: <OrganicWellnessCard /> };
    case 'clock':
      return { title: 'Jam & Koin', body: <ClockWidgetBody /> };
    case 'system_monitor':
      return { title: 'Telemetri Sistem', body: <TelemetryMonitorCard /> };
    case 'countdown':
      return { title: 'Countdown Target', body: <CountdownWidgetBody /> };
    case 'daily_intention':
      return { title: 'Niat Hari Ini', body: <FocusIntentionRibbon /> };
    case 'media_controls':
      return { title: 'Pemutar Vinyl', body: <VinylMusicPlayerCard /> };
    default:
      return { title: widget.widget_type, body: <div className="text-xs">Widget</div> };
  }
}

export const GuidedBreathingModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Rest'>('Inhale');
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    const order: ('Inhale' | 'Hold' | 'Exhale' | 'Rest')[] = ['Inhale', 'Hold', 'Exhale', 'Rest'];
    let idx = 0;
    const t = setInterval(() => {
      idx = (idx + 1) % 4;
      setPhase(order[idx]);
      if (idx === 0) setCycles((c) => c + 1);
    }, 4000);
    return () => clearInterval(t);
  }, []);

  const scale = phase === 'Inhale' || phase === 'Hold' ? 1.35 : 0.85;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm">
      <div className="mochi-widget-surface p-6 w-80 flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Wind className="w-4 h-4 text-[var(--accent-secondary)]" /> Box Breathing (4-4-4-4)
        </div>
        <div className="h-36 flex items-center justify-center">
          <div
            className="w-24 h-24 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center text-white font-bold shadow-lg transition-transform duration-[3800ms] ease-in-out"
            style={{ transform: `scale(${scale})` }}
          >
            {phase}
          </div>
        </div>
        <div className="text-xs text-[var(--text-secondary)] tabular-nums">
          Cycles completed: {cycles}
        </div>
        <button
          type="button"
          onClick={async () => {
            await commands.logWellness('breathing', Math.max(16, cycles * 16));
            onClose();
          }}
          className="px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer"
        >
          Finish & Log
        </button>
      </div>
    </div>
  );
};
