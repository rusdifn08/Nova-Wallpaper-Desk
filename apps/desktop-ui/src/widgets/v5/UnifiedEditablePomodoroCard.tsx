import React, { useMemo, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import {
  Check,
  FolderOpen,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { commands, type PomodoroMode } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import { resolveEffectiveThemeId } from '../../themes/seasonalResolver';
import { getThemeDef } from '../../themes/themeCatalog';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const UnifiedEditablePomodoroCard: React.FC = () => {
  const pomodoro = useMochiStore((s) => s.pomodoro);
  const settings = useMochiStore((s) => s.settings);
  const tasks = useMochiStore((s) => s.tasks);
  const presets = useMochiStore((s) => s.pomodoroPresets);
  const audio = useMochiStore((s) => s.audio);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const [editingMinutes, setEditingMinutes] = useState(false);
  const [minutesInput, setMinutesInput] = useState(
    String(settings?.pomodoro.work_minutes ?? 25),
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [addingPreset, setAddingPreset] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [presetMin, setPresetMin] = useState(45);
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);

  const { effectiveThemeId } = resolveEffectiveThemeId(settings);
  const activeTheme = getThemeDef(effectiveThemeId);

  const skin = settings?.wallpaper.pomodoro_gadget_skin ?? 'te_amber';
  const isRunning = pomodoro?.is_running ?? false;
  const isPaused = pomodoro?.is_paused ?? false;
  const isIdle = !isRunning && !isPaused;
  const remaining = pomodoro?.remaining_sec ?? (settings?.pomodoro.work_minutes ?? 25) * 60;
  const planned = Math.max(1, pomodoro?.planned_sec ?? 25 * 60);
  const progressPct = isIdle ? 0 : Math.min(100, Math.round(((planned - remaining) / planned) * 100));

  const openTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'done').slice(0, 10),
    [tasks],
  );
  const activeTaskTitle =
    pomodoro?.linked_task_title ||
    openTasks.find((t) => t.id === selectedTaskId)?.title ||
    null;

  const commitDuration = async (nextFocusMin: number) => {
    const clamped = Math.max(1, Math.min(180, Math.round(nextFocusMin)));
    const shortMin = settings?.pomodoro.short_break_minutes ?? 5;
    const longMin = settings?.pomodoro.long_break_minutes ?? 15;
    await commands.setActivePomodoroDuration(clamped, shortMin, longMin);
    await refreshBootstrap();
    setEditingMinutes(false);
  };

  const handleDigitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(minutesInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1) {
      setEditingMinutes(false);
      return;
    }
    await commitDuration(parsed);
  };

  const handleApplyPreset = async (focusM: number, shortM: number, longM: number, id?: string) => {
    await commands.setActivePomodoroDuration(focusM, shortM, longM);
    if (id) {
      const target = presets.find((p) => p.id === id);
      if (target) {
        await commands.upsertPomodoroPreset({
          id: target.id,
          name: target.name,
          focus_minutes: target.focus_minutes,
          short_break_minutes: target.short_break_minutes,
          long_break_minutes: target.long_break_minutes,
          cycles_before_long_break: target.cycles_before_long_break,
          auto_start_break: target.auto_start_break,
          auto_start_focus: target.auto_start_focus,
          sound_chime_key: target.sound_chime_key,
          set_active: true,
        });
      }
    }
    await refreshBootstrap();
  };

  const handleStart = async () => {
    const chosenTask = openTasks.find((t) => t.id === selectedTaskId);
    const workMins = settings?.pomodoro.work_minutes ?? 25;
    const mode: PomodoroMode = workMins >= 45 ? 'deep_work' : 'pomodoro';
    if (activeTheme.category === 'anime') {
      void commands.playAnimeCue(activeTheme.id, 'pomo_start');
    }
    await commands.startPomodoro(
      mode,
      workMins,
      chosenTask?.id ?? null,
      chosenTask?.title ?? null,
    );
  };

  const handlePickCustomOst = async () => {
    const selected = await openDialog({
      multiple: false,
      title: `Pilih Audio/OST Lokal untuk ${activeTheme.name}`,
      filters: [{ name: 'Audio', extensions: ['mp3', 'ogg', 'flac', 'wav'] }],
    });
    if (typeof selected === 'string' && selected.length > 0) {
      await commands.setThemeCustomAudioFile({
        theme_id: activeTheme.id,
        custom_bgm_path: selected,
        custom_pomo_start_path: null,
        custom_pomo_finish_path: null,
        custom_break_start_path: null,
        custom_task_done_path: null,
        bgm_volume: null,
        sfx_volume: null,
        auto_play_bgm_on_focus: true,
        duck_bgm_on_break: true,
      });
      await refreshBootstrap();
    }
  };

  const handleCreatePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    await commands.upsertPomodoroPreset({
      id: null,
      name: presetName.trim(),
      focus_minutes: Math.max(1, Math.min(180, presetMin)),
      short_break_minutes: 5,
      long_break_minutes: 15,
      cycles_before_long_break: 4,
      auto_start_break: false,
      auto_start_focus: false,
      sound_chime_key: 'chime_soft',
      set_active: true,
    });
    await refreshBootstrap();
    setPresetName('');
    setAddingPreset(false);
  };

  const toggleNoiseQuick = async () => {
    const brown = audio?.tracks?.find((t) => t.track_id === 'brown_noise');
    const nextVol = (brown?.vol ?? 0) > 0.05 ? 0 : 0.45;
    await commands.setAudioTrack({ track_id: 'brown_noise', vol: nextVol, pan: 0, lowpass: true });
    await refreshBootstrap();
  };

  const noiseActive = (audio?.tracks?.find((t) => t.track_id === 'brown_noise')?.vol ?? 0) > 0.05;
  const isDarkFlip = skin === 'retro_flip';

  return (
    <div
      className={`h-full w-full p-3 flex flex-col justify-between gap-2 ${
        isDarkFlip ? 'bg-[#17191E] text-[#F4F4F5] rounded-2xl' : 'text-[var(--text-primary)]'
      }`}
    >
      {/* Top Status + Preset Strip */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isRunning
                ? 'bg-emerald-500 animate-pulse'
                : isPaused
                ? 'bg-amber-400'
                : 'bg-[var(--accent-primary,#E05A47)]'
            }`}
          />
          <span className="text-[10.5px] font-bold uppercase tracking-wider truncate opacity-85">
            {pomodoro?.phase_label || 'Siap Fokus'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setAudioMenuOpen((v) => !v)}
            title="Audio Tema Anime & OST Lokal"
            className={`p-1 rounded-full border border-[var(--border-subtle)] cursor-pointer transition-colors ${
              audioMenuOpen
                ? 'bg-[var(--accent-primary)] text-white border-transparent'
                : isDarkFlip
                ? 'bg-white/12 text-zinc-100 hover:bg-white/20'
                : 'bg-[var(--surface-interactive)] text-[var(--text-primary)] hover:opacity-85'
            }`}
          >
            <Music className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={toggleNoiseQuick}
            title="Putar/Matikan Ambient Focus FM"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--border-subtle)] text-[10px] font-semibold cursor-pointer transition-colors ${
              noiseActive
                ? 'bg-[var(--accent-primary)] text-white border-transparent'
                : isDarkFlip
                ? 'bg-white/12 text-zinc-100 hover:bg-white/20'
                : 'bg-[var(--surface-interactive)] text-[var(--text-primary)] hover:opacity-85'
            }`}
          >
            {noiseActive ? <Volume2 className="w-3 h-3" /> : <Radio className="w-3 h-3" />}
            <span>Fokus FM</span>
          </button>
        </div>
      </div>

      {audioMenuOpen && (
        <div
          className={`rounded-xl p-2 flex items-center justify-between gap-1.5 text-[10px] border ${
            isDarkFlip ? 'bg-white/8 border-white/15' : 'bg-black/5 border-black/10'
          }`}
        >
          <span className="truncate font-semibold flex-1">
            {activeTheme.animeVibe ?? activeTheme.name}
          </span>
          <button
            type="button"
            onClick={() => void commands.playAnimeCue(activeTheme.id, 'pomo_start')}
            className="px-2 py-0.5 rounded-md bg-[var(--accent-primary)] text-white font-bold cursor-pointer shrink-0"
          >
            ▶ Chime
          </button>
          <button
            type="button"
            onClick={() => void handlePickCustomOst()}
            title="Pilih MP3/OGG/FLAC lokal untuk tema ini"
            className="px-2 py-0.5 rounded-md bg-black/10 hover:bg-black/20 font-bold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <FolderOpen className="w-3 h-3" /> OST
          </button>
        </div>
      )}

      {/* Main Editable Timer Readout */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {isIdle && (
            <button
              type="button"
              onClick={() => commitDuration((settings?.pomodoro.work_minutes ?? 25) - 5)}
              title="Kurangi 5 menit"
              className={`w-6 h-6 rounded-full border border-[var(--border-subtle)] flex items-center justify-center text-xs cursor-pointer ${
                isDarkFlip
                  ? 'bg-white/12 text-zinc-100 hover:bg-white/20'
                  : 'bg-[var(--surface-interactive)] text-[var(--text-primary)] hover:opacity-85'
              }`}
            >
              <Minus className="w-3 h-3" />
            </button>
          )}

          {editingMinutes && isIdle ? (
            <form onSubmit={handleDigitSubmit} className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={180}
                value={minutesInput}
                onChange={(e) => setMinutesInput(e.target.value)}
                autoFocus
                onBlur={handleDigitSubmit}
                className="w-16 rounded-lg border border-[var(--accent-primary)] bg-white px-2 py-0.5 text-center font-mono text-xl font-black text-slate-900 outline-none"
              />
              <span className="text-xs font-bold opacity-75">mnt</span>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!isIdle) return;
                setMinutesInput(String(settings?.pomodoro.work_minutes ?? 25));
                setEditingMinutes(true);
              }}
              title={isIdle ? 'Klik angka untuk ubah durasi menit' : 'Timer sedang berjalan'}
              className={`nova-editable-digits font-mono text-[30px] leading-none font-black tracking-tight tabular-nums ${
                isDarkFlip ? 'text-amber-300' : ''
              }`}
            >
              {formatClock(remaining)}
            </button>
          )}

          {isIdle && !editingMinutes && (
            <button
              type="button"
              onClick={() => commitDuration((settings?.pomodoro.work_minutes ?? 25) + 5)}
              title="Tambah 5 menit"
              className={`w-6 h-6 rounded-full border border-[var(--border-subtle)] flex items-center justify-center text-xs cursor-pointer ${
                isDarkFlip
                  ? 'bg-white/12 text-zinc-100 hover:bg-white/20'
                  : 'bg-[var(--surface-interactive)] text-[var(--text-primary)] hover:opacity-85'
              }`}
            >
              <Plus className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Play / Pause / Stop Hardware Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isIdle ? (
            <button
              type="button"
              onClick={handleStart}
              className="px-3.5 py-2 rounded-xl bg-[var(--accent-primary,#E05A47)] text-white text-xs font-bold flex items-center gap-1.5 shadow hover:opacity-95 active:scale-95 transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Mulai
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => commands.pauseResumePomodoro()}
                title={isPaused ? 'Lanjutkan' : 'Jeda'}
                className="p-2 rounded-xl bg-[var(--accent-primary,#E05A47)] text-white shadow hover:opacity-95 cursor-pointer"
              >
                {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => commands.extendPomodoro(5)}
                title="Tambah +5 menit"
                className={`px-2 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                  isDarkFlip ? 'bg-white/10 hover:bg-white/18' : 'bg-black/8 hover:bg-black/14'
                }`}
              >
                +5m
              </button>
              <button
                type="button"
                onClick={() => commands.stopPomodoro()}
                title="Reset / Selesai"
                className={`p-2 rounded-xl cursor-pointer ${
                  isDarkFlip ? 'bg-white/10 hover:bg-rose-500/30' : 'bg-black/8 hover:bg-rose-500/15 hover:text-rose-600'
                }`}
              >
                {isPaused ? <RotateCcw className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5 fill-current" />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Slim Progress Meter */}
      <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDarkFlip ? 'bg-white/12' : 'bg-black/10'}`}>
        <div
          className="h-full rounded-full bg-[var(--accent-primary,#E05A47)] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Preset Chips & Task Linker */}
      {addingPreset ? (
        <form onSubmit={handleCreatePreset} className="flex items-center gap-1">
          <input
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Nama preset..."
            autoFocus
            className="flex-1 min-w-0 rounded-md border border-black/15 bg-white/90 px-2 py-1 text-[11px] text-slate-900 outline-none"
          />
          <input
            type="number"
            min={1}
            max={180}
            value={presetMin}
            onChange={(e) => setPresetMin(Number(e.target.value))}
            className="w-12 rounded-md border border-black/15 bg-white/90 px-1.5 py-1 text-[11px] text-slate-900 text-center outline-none"
          />
          <button
            type="submit"
            className="p-1.5 rounded-md bg-[var(--accent-primary)] text-white cursor-pointer"
          >
            <Check className="w-3 h-3" />
          </button>
        </form>
      ) : (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1 overflow-x-auto mochi-scroll pb-0.5">
            {(presets.length > 0
              ? presets
              : [
                  { id: 'def1', name: '25/5', focus_minutes: 25, short_break_minutes: 5, long_break_minutes: 15, is_active: true },
                  { id: 'def2', name: 'Deep 50', focus_minutes: 50, short_break_minutes: 10, long_break_minutes: 20, is_active: false },
                ]
            ).map((p) => {
              const selected = (settings?.pomodoro.work_minutes ?? 25) === p.focus_minutes;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={!isIdle}
                  onClick={() => handleApplyPreset(p.focus_minutes, p.short_break_minutes, p.long_break_minutes, p.id)}
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap cursor-pointer disabled:opacity-55 ${
                    selected
                      ? 'bg-[var(--accent-primary,#E05A47)] text-white border-transparent'
                      : isDarkFlip
                      ? 'bg-white/12 border-white/18 text-zinc-100 hover:bg-white/20'
                      : 'bg-[var(--surface-interactive)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:opacity-85'
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
            {isIdle && (
              <button
                type="button"
                onClick={() => setAddingPreset(true)}
                title="Buat preset durasi baru"
                className={`px-1.5 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                  isDarkFlip
                    ? 'bg-white/12 border-white/18 text-zinc-100 hover:bg-white/20'
                    : 'bg-[var(--surface-interactive)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:opacity-85'
                }`}
              >
                + Preset
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            {isIdle ? (
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className={`w-full rounded-lg border px-2 py-1 text-[10.5px] font-medium outline-none cursor-pointer ${
                  isDarkFlip
                    ? 'bg-[#1f2636] border-white/20 text-zinc-100'
                    : 'bg-[var(--surface-widget-elevated)] border-[var(--border-subtle)] text-[var(--text-primary)]'
                }`}
              >
                <option value="" className="bg-[var(--surface-widget-elevated)] text-[var(--text-primary)]">
                  Tautkan tugas fokus (opsional)...
                </option>
                {openTasks.map((t) => (
                  <option
                    key={t.id}
                    value={t.id}
                    className="bg-[var(--surface-widget-elevated)] text-[var(--text-primary)]"
                  >
                    {t.title}
                  </option>
                ))}
              </select>
            ) : (
              <span className="truncate opacity-80 font-medium">
                {activeTaskTitle ? `Fokus: ${activeTaskTitle}` : `Sesi ke-${(pomodoro?.cycle_count ?? 0) + 1}`}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
