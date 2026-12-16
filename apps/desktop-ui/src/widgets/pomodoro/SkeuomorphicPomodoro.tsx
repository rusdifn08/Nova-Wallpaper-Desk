import React, { useState } from 'react';
import {
  Camera,
  Pause,
  Play,
  Radio,
  RotateCcw,
  SkipForward,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { commands, type PomodoroMode } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import { getThemeDef, type PomodoroGadgetSkinId } from '../../themes/themeCatalog';

function fmtMinSec(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const POMODORO_GADGET_SKINS: { id: PomodoroGadgetSkinId | 'auto'; label: string }[] = [
  { id: 'auto', label: 'Otomatis sesuai Tema' },
  { id: 'slow_focus_wood', label: 'Slow Focus (Kotak Kayu Retro)' },
  { id: 'studio_monitor', label: 'Monitor Studio Meja' },
  { id: 'fokus_fm', label: 'Fokus FM (Radio Retro)' },
  { id: 'kamera_kenangan', label: 'Kamera Kenangan (Film)' },
  { id: 'lagi_diputar', label: 'Lagi Diputar (Walkman MP3)' },
  { id: 'crt_terminal', label: 'Monitor CRT Terminal' },
  { id: 'starry_mini', label: 'Starry Mini Box' },
  { id: 'ring_glass', label: 'Classic Glass' },
];

export const PomodoroGadgetRenderer: React.FC = () => {
  const { pomodoro, dailyProgress, settings, performanceMode, profile } = useMochiStore();
  const [mode, setMode] = useState<PomodoroMode>('pomodoro');

  const themeDef = getThemeDef(settings?.wallpaper.theme_id ?? 'mochi_cat_cafe');
  const rawSkin = settings?.wallpaper.pomodoro_gadget_skin ?? 'auto';
  const skin: PomodoroGadgetSkinId =
    rawSkin === 'auto'
      ? themeDef.defaultGadgetSkin ?? 'fokus_fm'
      : (rawSkin as PomodoroGadgetSkinId);

  const activeMode = pomodoro?.is_running ? pomodoro.mode : mode;
  const isActivelyTicking = Boolean(pomodoro?.is_running && !pomodoro.is_paused);
  const freezeMotion = performanceMode === 'paused_0' || profile?.animations_enabled === false;
  const displaySec =
    activeMode === 'flowtime'
      ? pomodoro?.elapsed_sec ?? 0
      : pomodoro?.remaining_sec ?? (mode === 'short_break' ? 300 : mode === 'long_break' ? 900 : 1500);
  const sessionsToday = dailyProgress?.focus_sessions_today ?? pomodoro?.cycle_count ?? 0;

  const selectMode = async (m: PomodoroMode, sfx = 'radio_click') => {
    setMode(m);
    await commands.playUiSfx(sfx);
    if (!pomodoro?.is_running) {
      await commands.startPomodoro(m, null, null, null);
    }
  };

  const togglePlayPause = async (sfx = 'radio_click') => {
    await commands.playUiSfx(sfx);
    if (pomodoro?.is_running) {
      await commands.pauseResumePomodoro();
    } else {
      await commands.startPomodoro(mode, null, null, null);
    }
  };

  // ============================================================================
  // 1. KAMERA KENANGAN (RETRO COMPACT FILM CAMERA)
  // ============================================================================
  if (skin === 'kamera_kenangan') {
    return (
      <div className="relative rounded-2xl p-2.5 bg-[#262322] text-[#F5EFE6] border border-[#524B47] shadow-inner flex flex-col gap-2 h-full justify-between">
        {/* Top Shutter Button */}
        <button
          type="button"
          onClick={() => void togglePlayPause('camera_shutter')}
          title="Tekan tombol shutter (Mulai / Jeda)"
          className="absolute -top-2.5 right-4 w-7 h-2.5 rounded-t-md bg-gradient-to-b from-[#E5E7EB] to-[#9CA3AF] border border-[#374151] hover:brightness-110 active:translate-y-0.5 transition-transform cursor-pointer"
        />

        {/* Silver top strip + label + optical viewfinder */}
        <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-gradient-to-r from-[#D6D3CD] to-[#B8B3AA] text-[#231F20]">
          <span className="text-[10px] font-extrabold tracking-tight flex items-center gap-1 lowercase">
            <Camera className="w-3 h-3" /> kamera kenangan
          </span>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-2.5 rounded-xs bg-[#1E293B] border border-[#475569] inline-block" />
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isActivelyTicking ? 'bg-[#EF4444]' : 'bg-[#6B7280]'
              }`}
            />
          </div>
        </div>

        {/* Rear LCD Screen */}
        <div className="px-3 py-2 rounded-lg bg-[#16191D] border border-[#3F3F46] flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Fake shutter lens badge */}
            <div className="w-7 h-7 rounded-full border-2 border-[#A1A1AA] bg-[#0F172A] flex items-center justify-center shrink-0">
              <div className="w-3 h-3 rounded-full bg-[#38BDF8]/30 border border-[#7DD3FC]/50" />
            </div>
            <span
              className="text-2xl font-extrabold tabular-nums text-[#FDE68A]"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {fmtMinSec(displaySec)}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void togglePlayPause('camera_shutter')}
              className="p-1.5 rounded-lg bg-[#D94848] text-white cursor-pointer hover:brightness-110"
              title="Shutter Play / Pause"
            >
              {isActivelyTicking ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                await commands.playUiSfx('radio_click');
                await commands.stopPomodoro();
              }}
              className="p-1.5 rounded-lg bg-[#3F3F46] text-white cursor-pointer"
              title="Reset"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] font-bold">
          <div className="flex gap-1">
            {([
              { m: 'pomodoro', label: 'fokus' },
              { m: 'short_break', label: 'rehat' },
            ] as const).map((it) => (
              <button
                key={it.m}
                type="button"
                onClick={() => void selectMode(it.m, 'camera_shutter')}
                className={`px-2 py-0.5 rounded-full cursor-pointer ${
                  activeMode === it.m
                    ? 'bg-[#E8C07D] text-[#1F1A17]'
                    : 'bg-[#3A3533] text-[#D6D3CD]'
                }`}
              >
                {it.label}
              </button>
            ))}
          </div>
          <span className="opacity-75 tabular-nums">{sessionsToday} frame fokus</span>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 2. LAGI DIPUTAR (VINTAGE MP3 / WALKMAN PLAYER)
  // ============================================================================
  if (skin === 'lagi_diputar') {
    return (
      <div className="flex flex-col gap-2 h-full justify-between">
        <div className="flex items-center justify-between">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider bg-[var(--accent-primary)] text-white flex items-center gap-1.5">
            LAGI DIPUTAR
            <span className="flex items-end gap-0.5 h-2.5">
              {[0, 120, 240].map((delay, i) => (
                <span
                  key={i}
                  className={`w-0.5 h-2.5 bg-white rounded-xs ${
                    isActivelyTicking && !freezeMotion ? 'nova-eq-bar' : 'scale-y-50'
                  }`}
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </span>
          </span>
          <span className="text-[10px] font-bold text-[var(--text-secondary)] tabular-nums">
            TRK 0{Math.max(1, sessionsToday + 1)}
          </span>
        </div>

        {/* Crisp LCD Readout + 3 Circular Tactile Buttons */}
        <div className="px-3 py-2 rounded-xl bg-[#D8E2DC] text-[#1B4332] border-2 border-[#3A5A40]/40 flex items-center justify-between shadow-inner">
          <span
            className="text-2xl font-extrabold tabular-nums tracking-tight"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {fmtMinSec(displaySec)}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={async () => {
                await commands.playUiSfx('radio_click');
                await commands.stopPomodoro();
              }}
              className="w-7 h-7 rounded-full bg-white text-[#1B4332] border border-[#3A5A40]/30 flex items-center justify-center shadow-xs active:translate-y-0.5 cursor-pointer"
              title="Reset"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => void togglePlayPause('radio_click')}
              className="w-8 h-8 rounded-full bg-[#3A5A40] text-white flex items-center justify-center shadow-sm active:translate-y-0.5 cursor-pointer"
              title="Play / Pause"
            >
              {isActivelyTicking ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                void selectMode(activeMode === 'pomodoro' ? 'short_break' : 'pomodoro')
              }
              className="w-7 h-7 rounded-full bg-white text-[#1B4332] border border-[#3A5A40]/30 flex items-center justify-center shadow-xs active:translate-y-0.5 cursor-pointer"
              title="Mode Berikutnya"
            >
              <SkipForward className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Mode bar */}
        <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
          {([
            { m: 'pomodoro', label: 'fokus' },
            { m: 'short_break', label: 'rehat' },
            { m: 'long_break', label: 'rehat+' },
          ] as const).map((p) => (
            <button
              key={p.m}
              type="button"
              onClick={() => void selectMode(p.m)}
              className={`py-1 rounded-full cursor-pointer ${
                activeMode === p.m
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-[var(--surface-interactive)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================================
  // 2B. SLOW FOCUS WOOD (WARM WALNUT TABLETOP TIMER - REFERENSI #2)
  // ============================================================================
  if (skin === 'slow_focus_wood') {
    return (
      <div className="rounded-2xl p-3 bg-gradient-to-b from-[#6F4E37] to-[#523624] text-[#FFFDF7] border-2 border-[#3E2718] shadow-inner flex flex-col justify-between gap-2 h-full">
        <div className="flex items-center justify-between text-[10px] tracking-[0.2em] uppercase text-[#F2D3A8] font-extrabold">
          <span>slow focus</span>
          <span>{isActivelyTicking ? '● ON' : '○ IDLE'}</span>
        </div>

        <div className="rounded-xl bg-[#FDFBF7] text-[#2B1E1A] px-3 py-2 border-2 border-[#3E2718] flex items-center justify-between shadow-inner">
          <span
            className="text-3xl font-extrabold tabular-nums tracking-tight"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {fmtMinSec(displaySec)}
          </span>
          <div className="flex flex-col text-[9px] font-bold text-[#6E5649] text-right">
            <span>{activeMode === 'pomodoro' ? 'FOKUS' : 'REHAT'}</span>
            <span>{sessionsToday} sesi</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => void togglePlayPause('radio_click')}
            className="flex-1 py-1.5 rounded-full bg-[#E9A825] text-[#2B1E1A] text-xs font-extrabold flex items-center justify-center gap-1 shadow cursor-pointer hover:brightness-105"
          >
            {isActivelyTicking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isActivelyTicking ? 'Jeda' : 'Mulai'}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await commands.playUiSfx('radio_click');
              await commands.stopPomodoro();
            }}
            className="p-1.5 rounded-full bg-[#3E2718] text-[#F2D3A8] cursor-pointer hover:brightness-125"
            title="Reset Timer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 2C. STUDIO MONITOR DESK (SLEEK WIDESCREEN DISPLAY - REFERENSI #1/#3)
  // ============================================================================
  if (skin === 'studio_monitor') {
    return (
      <div className="flex flex-col items-center justify-between h-full gap-1.5">
        <div className="w-full flex-1 rounded-xl p-3 bg-[#171C26] text-[#F8FAFC] border-4 border-[#2C3340] shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] text-[#94A3B8] font-mono">
            <span>STUDIO MON // 25:00</span>
            <span className={isActivelyTicking ? 'text-[#4ADE80]' : 'text-[#64748B]'}>
              {isActivelyTicking ? 'ACTIVE' : 'READY'}
            </span>
          </div>
          <div
            className="text-center text-3xl font-extrabold tabular-nums tracking-wider my-1"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {fmtMinSec(displaySec)}
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => void togglePlayPause('key_click')}
              className="px-3 py-1 rounded-lg bg-[var(--accent-primary)] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              {isActivelyTicking ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
              {isActivelyTicking ? 'Jeda' : 'Fokus'}
            </button>
            <button
              type="button"
              onClick={() => void selectMode(activeMode === 'pomodoro' ? 'short_break' : 'pomodoro', 'key_click')}
              className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-[10px] font-bold cursor-pointer"
            >
              {activeMode === 'pomodoro' ? 'Rehat' : 'Fokus'}
            </button>
          </div>
        </div>
        <div className="w-10 h-2 bg-[#475569] rounded-b-sm" />
      </div>
    );
  }

  // ============================================================================
  // 3. CRT TERMINAL (MINIMAL HITAM DEVELOPER MONITOR)
  // ============================================================================
  if (skin === 'crt_terminal') {
    return (
      <div className="rounded-xl p-2.5 bg-[#141921] text-[#F1F5F9] border border-[#334155] flex flex-col gap-2 h-full justify-between">
        <div className="flex items-center justify-between text-[10px] font-mono text-[#94A3B8]">
          <span className="flex items-center gap-1 text-[#38BDF8] font-bold">
            <Terminal className="w-3 h-3" /> ~/focus_timer
          </span>
          <span className="flex items-center gap-1">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isActivelyTicking ? 'bg-[#4ADE80]' : 'bg-[#64748B]'
              }`}
            />
            {isActivelyTicking ? 'RUN' : 'IDLE'}
          </span>
        </div>

        <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#0D1117] border border-[#1E293B]">
          <span className="text-3xl font-bold font-mono tabular-nums text-[#38BDF8]">
            {fmtMinSec(displaySec)}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void togglePlayPause('key_click')}
              className="px-2.5 py-1.5 rounded bg-[#38BDF8] text-[#090D16] text-xs font-bold cursor-pointer"
            >
              {isActivelyTicking ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              onClick={async () => {
                await commands.playUiSfx('key_click');
                await commands.stopPomodoro();
              }}
              className="p-1.5 rounded bg-[#1E293B] text-[#94A3B8] hover:text-white cursor-pointer"
              title="Reset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B]">
          <span>Ctrl+Shift+P</span>
          <span className="tabular-nums">{sessionsToday} sessions</span>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 4. STARRY MINI BOX (NIGHT-SKY CONTRAST CARD FOR PHOTO BOARDS)
  // ============================================================================
  if (skin === 'starry_mini') {
    return (
      <div className="relative rounded-2xl p-3 bg-gradient-to-br from-[#171C3A] via-[#1F2752] to-[#11152C] text-white border border-white/15 flex flex-col gap-2 h-full justify-between overflow-hidden">
        {/* Decorative tiny stars */}
        <span className="pointer-events-none absolute top-2 right-12 text-[10px] text-[#FDE047] opacity-80">✦</span>
        <span className="pointer-events-none absolute bottom-3 left-28 text-[8px] text-[#BAE6FD] opacity-70">✧</span>

        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-[#FDE68A] flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> starry focus
          </span>
          <span className="text-[10px] opacity-75 tabular-nums">{sessionsToday}x selesai</span>
        </div>

        <div className="flex items-center justify-between">
          <span
            className="text-3xl font-extrabold tabular-nums tracking-tight text-white"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {fmtMinSec(displaySec)}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void togglePlayPause('radio_click')}
              className="p-2 rounded-full bg-[#FDE047] text-[#171C3A] cursor-pointer hover:brightness-105"
              title="Mulai / Jeda"
            >
              {isActivelyTicking ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                await commands.playUiSfx('radio_click');
                await commands.stopPomodoro();
              }}
              className="p-2 rounded-full bg-white/15 text-white cursor-pointer hover:bg-white/25"
              title="Reset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex gap-1 text-[10px] font-bold">
          {([
            { m: 'pomodoro', label: 'fokus' },
            { m: 'short_break', label: 'rehat' },
            { m: 'long_break', label: 'rehat+' },
          ] as const).map((p) => (
            <button
              key={p.m}
              type="button"
              onClick={() => void selectMode(p.m)}
              className={`flex-1 py-0.5 rounded-full cursor-pointer ${
                activeMode === p.m
                  ? 'bg-white text-[#171C3A]'
                  : 'bg-white/10 text-white/80'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ============================================================================
  // 5 & 6. FOKUS FM (v2.0 RADIO RETRO) & RING GLASS FALLBACK
  // ============================================================================
  return (
    <div className="flex flex-col gap-2.5 h-full justify-between">
      <div className="flex items-center justify-between">
        <span
          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide lowercase flex items-center gap-1.5"
          style={{ background: 'var(--surface-widget-header, var(--surface-interactive))' }}
        >
          <Radio className="w-3 h-3 text-[var(--accent-primary)]" /> fokus fm
        </span>
        <span className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-secondary)]">
          <span
            className={`w-2 h-2 rounded-full ${
              isActivelyTicking
                ? 'bg-[var(--accent-primary)] animate-pulse'
                : 'bg-[var(--text-muted)]/40'
            }`}
          />
          {pomodoro?.is_running ? (pomodoro.is_paused ? 'PAUSED' : 'ON AIR') : 'STANDBY'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
        {([
          { m: 'pomodoro', label: 'fokus' },
          { m: 'short_break', label: 'rehat' },
          { m: 'long_break', label: 'rehat+' },
        ] as const).map((p) => {
          const isAct = activeMode === p.m;
          return (
            <button
              key={p.m}
              type="button"
              onClick={() => void selectMode(p.m)}
              className={`mochi-tactile-btn py-1 rounded-full cursor-pointer ${
                isAct
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-[var(--surface-interactive)] text-[var(--text-primary)]'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="px-3 py-2 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] flex items-center justify-between">
        <span
          className="text-3xl font-extrabold tabular-nums tracking-tight"
          style={{ fontFamily: 'var(--font-mono)' }}
        >
          {fmtMinSec(displaySec)}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => void togglePlayPause('radio_click')}
            className="mochi-tactile-btn p-2 rounded-xl bg-[var(--accent-primary)] text-white cursor-pointer"
            title="Play / Pause"
          >
            {isActivelyTicking ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={async () => {
              await commands.playUiSfx('radio_click');
              await commands.stopPomodoro();
            }}
            className="mochi-tactile-btn p-2 rounded-xl bg-[var(--surface-widget)] cursor-pointer"
            title="Reset"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void selectMode(activeMode === 'pomodoro' ? 'short_break' : 'pomodoro')}
            className="mochi-tactile-btn p-2 rounded-xl bg-[var(--surface-widget)] cursor-pointer"
            title="Skip Mode"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
        <span>Sesi fokus hari ini</span>
        <span className="font-bold tabular-nums text-[var(--text-primary)]">
          {sessionsToday} sesi
        </span>
      </div>
    </div>
  );
};
