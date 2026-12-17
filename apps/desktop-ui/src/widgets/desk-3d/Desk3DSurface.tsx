import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coffee, LampDesk, Play, Pause, RotateCw, Speaker, Sprout } from 'lucide-react';
import { commands, type Desk3DProp } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import type { ThemeDef } from '../../themes/themeCatalog';

type DeskPropType =
  | 'flip_clock_3d'
  | 'pomodoro_cube_3d'
  | 'desk_lamp_3d'
  | 'speaker_3d'
  | 'coffee_mug_3d'
  | 'succulent_3d';

interface DefaultDeskPropSeed {
  propType: DeskPropType;
  label: string;
  xNorm: number;
  depthNorm: number;
}

const DEFAULT_DESK_PROPS: DefaultDeskPropSeed[] = [
  { propType: 'desk_lamp_3d', label: 'Lampu Meja 3D', xNorm: 0.28, depthNorm: 0.35 },
  { propType: 'flip_clock_3d', label: 'Jam Flip 3D', xNorm: 0.42, depthNorm: 0.48 },
  { propType: 'pomodoro_cube_3d', label: 'Kubus Pomodoro 3D', xNorm: 0.56, depthNorm: 0.55 },
  { propType: 'coffee_mug_3d', label: 'Mug Kopi 3D', xNorm: 0.69, depthNorm: 0.62 },
  { propType: 'speaker_3d', label: 'Speaker 3D', xNorm: 0.80, depthNorm: 0.42 },
];

const CUBE_MODES = [
  { key: 'focus', label: 'Fokus 25m', mins: 25, mode: 'pomodoro' as const },
  { key: 'short', label: 'Rehat 5m', mins: 5, mode: 'short_break' as const },
  { key: 'long', label: 'Rehat 15m', mins: 15, mode: 'long_break' as const },
  { key: 'deep', label: 'Deep 50m', mins: 50, mode: 'deep_work' as const },
];

function safeParseState(json: string): Record<string, any> {
  try {
    return JSON.parse(json || '{}') as Record<string, any>;
  } catch {
    return {};
  }
}

export const Desk3DSurface: React.FC<{ theme: ThemeDef }> = ({ theme }) => {
  const desk3dProps = useMochiStore((s) => s.desk3dProps);
  const pomodoro = useMochiStore((s) => s.pomodoro);
  const audio = useMochiStore((s) => s.audio);
  const habits = useMochiStore((s) => s.habits);
  const dragPrefs = useMochiStore((s) => s.dragPhysicsPrefs);
  const performanceMode = useMochiStore((s) => s.performanceMode);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const deskRef = useRef<HTMLDivElement>(null);
  const seededThemeRef = useRef<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragNorm, setDragNorm] = useState<{ x: number; depth: number } | null>(null);
  const [deskMenu, setDeskMenu] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const themeProps = useMemo(
    () => desk3dProps.filter((p) => p.theme_id === theme.id),
    [desk3dProps, theme.id],
  );

  // Auto-seed default 3D desk props the first time user enters a Pegboard+3D Desk theme
  useEffect(() => {
    if (!theme.has3dDeskPlane || themeProps.length > 0 || seededThemeRef.current === theme.id) {
      return;
    }
    seededThemeRef.current = theme.id;
    void (async () => {
      for (const item of DEFAULT_DESK_PROPS) {
        await commands.upsertDesk3dProp({
          id: null,
          theme_id: theme.id,
          prop_type: item.propType,
          mount_zone: 'desk_surface',
          pos_x_norm: item.xNorm,
          depth_z_norm: item.depthNorm,
          scale: 1.0,
          state_json: JSON.stringify({ lampLevel: item.propType === 'desk_lamp_3d' ? 1 : 0 }),
          is_visible: true,
        });
      }
      await refreshBootstrap();
    })();
  }, [theme.id, theme.has3dDeskPlane, themeProps.length, refreshBootstrap]);

  const visibleProps = themeProps.filter((p) => p.is_visible);

  // Find active Architect Desk Lamp level to cast warm upward ambient light cone onto pegboard
  const lampProp = visibleProps.find((p) => p.prop_type === 'desk_lamp_3d');
  const lampState = lampProp ? safeParseState(lampProp.state_json) : {};
  const lampLevel: number = typeof lampState.lampLevel === 'number' ? lampState.lampLevel : 1;

  const isWalnut = theme.id.includes('walnut') || theme.id.includes('cozy_dotgrid');
  const isDarkMat = theme.id.includes('gamer');
  const deskColors = isDarkMat
    ? {
        far: '#181C26',
        mid: '#121620',
        bevel: '#0A0D14',
      }
    : isWalnut
    ? {
        far: '#68432B',
        mid: '#52341F',
        bevel: '#382214',
      }
    : {
        far: '#D4B087',
        mid: '#BD9468',
        bevel: '#8F6A44',
      };

  const playSound = (sfxKey: string) => {
    if (dragPrefs?.drag_physics_sfx_enabled !== false) {
      void commands.playDragSfx(sfxKey);
    }
  };

  const handlePropPointerDown = (prop: Desk3DProp) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.stopPropagation();
    const box = deskRef.current?.getBoundingClientRect();
    if (!box) return;

    setDraggingId(prop.id);
    setDragNorm({ x: prop.pos_x_norm, depth: prop.depth_z_norm });
    playSound('peg_lift');

    const startX = e.clientX;
    const startY = e.clientY;
    const origX = prop.pos_x_norm;
    const origDepth = prop.depth_z_norm;

    const onMove = (ev: PointerEvent) => {
      const dxNorm = (ev.clientX - startX) / Math.max(300, box.width);
      const dyNorm = (ev.clientY - startY) / Math.max(120, box.height);
      const nx = Math.max(0.18, Math.min(0.84, origX + dxNorm));
      const nd = Math.max(0.18, Math.min(0.78, origDepth + dyNorm));
      setDragNorm({ x: nx, depth: nd });
    };

    const onUp = async () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setDraggingId(null);
      setDragNorm((current) => {
        if (current) {
          playSound('wood_desk_thud');
          void commands
            .upsertDesk3dProp({
              id: prop.id,
              theme_id: prop.theme_id,
              prop_type: prop.prop_type,
              mount_zone: prop.mount_zone,
              pos_x_norm: current.x,
              depth_z_norm: current.depth,
              scale: prop.scale,
              state_json: prop.state_json,
              is_visible: prop.is_visible,
            })
            .then(() => refreshBootstrap());
        }
        return null;
      });
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const updatePropState = async (prop: Desk3DProp, patch: Record<string, unknown>) => {
    const prev = safeParseState(prop.state_json);
    await commands.upsertDesk3dProp({
      id: prop.id,
      theme_id: prop.theme_id,
      prop_type: prop.prop_type,
      mount_zone: prop.mount_zone,
      pos_x_norm: prop.pos_x_norm,
      depth_z_norm: prop.depth_z_norm,
      scale: prop.scale,
      state_json: JSON.stringify({ ...prev, ...patch }),
      is_visible: prop.is_visible,
    });
    await refreshBootstrap();
  };

  const toggleDeskPropType = async (propType: DeskPropType) => {
    const existing = themeProps.find((p) => p.prop_type === propType);
    if (existing) {
      await commands.upsertDesk3dProp({
        id: existing.id,
        theme_id: existing.theme_id,
        prop_type: existing.prop_type,
        mount_zone: existing.mount_zone,
        pos_x_norm: existing.pos_x_norm,
        depth_z_norm: existing.depth_z_norm,
        scale: existing.scale,
        state_json: existing.state_json,
        is_visible: !existing.is_visible,
      });
    } else {
      const seed = DEFAULT_DESK_PROPS.find((d) => d.propType === propType);
      await commands.upsertDesk3dProp({
        id: null,
        theme_id: theme.id,
        prop_type: propType,
        mount_zone: 'desk_surface',
        pos_x_norm: seed?.xNorm ?? 0.52,
        depth_z_norm: seed?.depthNorm ?? 0.5,
        scale: 1.0,
        state_json: '{}',
        is_visible: true,
      });
    }
    await refreshBootstrap();
  };

  if (!theme.has3dDeskPlane) return null;

  const is24h = true;
  const hh = is24h ? String(now.getHours()).padStart(2, '0') : String(now.getHours() % 12 || 12).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const pomoSecs = pomodoro?.remaining_sec ?? 25 * 60;
  const pomoClock = `${String(Math.floor(pomoSecs / 60)).padStart(2, '0')}:${String(pomoSecs % 60).padStart(2, '0')}`;
  const habitStreakTotal = habits.reduce((acc, h) => acc + h.current_streak, 0);
  const musicActive = (audio?.local_playing ?? false) || (audio?.tracks?.some((t) => t.vol > 0.05) ?? false);
  const ecoPaused = performanceMode === 'paused_0';

  return (
    <>
      {/* Upward Warm Architect Lamp Light Cone cast onto Pegboard Wall */}
      {lampProp && lampLevel > 0 && dragPrefs?.desk_lamp_ambient_sync !== false && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-[5] transition-opacity duration-300"
          style={{
            height: `${100 - (theme.deskPlaneHeightPct ?? 28)}%`,
            background: `radial-gradient(ellipse 36% 68% at ${Math.round(lampProp.pos_x_norm * 100)}% 100%, rgba(255, 206, 120, ${
              lampLevel === 2 ? 0.32 : 0.16
            }) 0%, transparent 72%)`,
          }}
        />
      )}

      {/* 3D Perspective Desk Plane along Bottom 28% */}
      <div
        ref={deskRef}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDeskMenu({ x: e.clientX, y: e.clientY });
        }}
        className="nova-3d-desk-plane fixed inset-x-0 bottom-0 z-[15] select-none"
        style={
          {
            height: `${theme.deskPlaneHeightPct ?? 28}%`,
            '--desk-surface-far': deskColors.far,
            '--desk-surface-mid': deskColors.mid,
            '--desk-edge-bevel': deskColors.bevel,
          } as React.CSSProperties
        }
      >
        {visibleProps.map((prop) => {
          const isDragging = draggingId === prop.id;
          const xNorm = isDragging && dragNorm ? dragNorm.x : prop.pos_x_norm;
          const depth = isDragging && dragNorm ? dragNorm.depth : prop.depth_z_norm;
          const pState = safeParseState(prop.state_json);
          const scaleFactor = (0.88 + depth * 0.18) * prop.scale;

          return (
            <div
              key={prop.id}
              data-hitbox-id={`desk3d_${prop.id}`}
              data-dragging={isDragging ? 'true' : 'false'}
              onPointerDown={handlePropPointerDown(prop)}
              style={{
                left: `${xNorm * 100}%`,
                top: `${depth * 62}%`,
                transform: `translate(-50%, -50%) translateY(${isDragging ? -10 : 0}px) scale(${
                  isDragging ? scaleFactor * 1.04 : scaleFactor
                })`,
                cursor: isDragging ? 'grabbing' : 'grab',
              }}
              className="nova-3d-prop absolute z-20 transition-transform duration-150"
            >
              <div className="nova-3d-prop-shadow" />

              {prop.prop_type === 'flip_clock_3d' && (
                <div className="relative px-3 py-2 rounded-xl bg-gradient-to-b from-[#2C303A] to-[#171920] border border-white/15 border-b-4 border-b-black shadow-xl text-white">
                  <div className="text-[8.5px] font-bold uppercase tracking-widest text-zinc-400 mb-0.5 text-center">
                    Flip Clock
                  </div>
                  <div className="flex items-center gap-1 font-mono text-xl font-black tabular-nums">
                    <span className="px-1.5 py-0.5 rounded bg-[#101217] border border-white/10 shadow-inner">
                      {hh}
                    </span>
                    <span className="text-amber-400 animate-pulse">:</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#101217] border border-white/10 shadow-inner">
                      {mm}
                    </span>
                  </div>
                </div>
              )}

              {prop.prop_type === 'pomodoro_cube_3d' && (() => {
                const faceIdx = (Number(pState.faceIdx ?? 0) % CUBE_MODES.length);
                const face = CUBE_MODES[faceIdx];
                const running = Boolean(pomodoro?.is_running && !pomodoro.is_paused);
                return (
                  <div
                    className="relative px-3 py-2 rounded-xl border-2 border-b-4 shadow-xl text-white"
                    style={{
                      background: `linear-gradient(155deg, ${theme.accentHex} 0%, #C2410C 100%)`,
                      borderColor: 'rgba(255,255,255,0.28)',
                      borderBottomColor: 'rgba(0,0,0,0.45)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-[9px] font-bold uppercase tracking-wider opacity-90">
                      <span>{face.label}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const nextIdx = (faceIdx + 1) % CUBE_MODES.length;
                          const nextFace = CUBE_MODES[nextIdx];
                          playSound('desk_lamp_click');
                          await updatePropState(prop, { faceIdx: nextIdx });
                          await commands.setActivePomodoroDuration(nextFace.mins, 5, 15);
                          await refreshBootstrap();
                        }}
                        title="Putar sisi kubus mode"
                        className="p-0.5 rounded bg-black/25 hover:bg-black/40 cursor-pointer"
                      >
                        <RotateCw className="w-2.5 h-2.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-lg font-black tabular-nums">{pomoClock}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          playSound('swiss_tap_lock');
                          if (pomodoro?.is_running || pomodoro?.is_paused) {
                            await commands.pauseResumePomodoro();
                          } else {
                            await commands.startPomodoro(face.mode, face.mins, null, null);
                          }
                        }}
                        className="p-1.5 rounded-lg bg-white text-slate-900 shadow hover:scale-105 cursor-pointer"
                        title={running ? 'Jeda' : 'Mulai Fokus'}
                      >
                        {running ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {prop.prop_type === 'desk_lamp_3d' && (
                <button
                  type="button"
                  onClick={async () => {
                    const nextLevel = (lampLevel + 1) % 3;
                    playSound('desk_lamp_click');
                    await updatePropState(prop, { lampLevel: nextLevel });
                  }}
                  title="Klik kap lampu untuk ubah cahaya (Mati -> Hangat -> Terang)"
                  className="px-3 py-2 rounded-2xl bg-gradient-to-b from-slate-700 to-slate-900 border border-white/15 border-b-4 border-b-black text-white shadow-xl flex flex-col items-center gap-0.5 cursor-pointer hover:brightness-110"
                >
                  <LampDesk
                    className={`w-6 h-6 ${
                      lampLevel === 2
                        ? 'text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.9)]'
                        : lampLevel === 1
                        ? 'text-amber-200'
                        : 'text-slate-400'
                    }`}
                  />
                  <span className="text-[9px] font-bold opacity-85">
                    {lampLevel === 2 ? 'Terang' : lampLevel === 1 ? 'Hangat' : 'Lampu Off'}
                  </span>
                </button>
              )}

              {prop.prop_type === 'speaker_3d' && (
                <button
                  type="button"
                  onClick={async () => {
                    playSound('desk_lamp_click');
                    if ((audio?.local_playlist?.length ?? 0) > 0) {
                      await commands.toggleLocalMusic();
                    } else {
                      const brown = audio?.tracks?.find((t) => t.track_id === 'brown_noise');
                      await commands.setAudioTrack({
                        track_id: 'brown_noise',
                        vol: (brown?.vol ?? 0) > 0.05 ? 0 : 0.45,
                        pan: 0,
                        lowpass: true,
                      });
                    }
                    await refreshBootstrap();
                  }}
                  title="Klik Speaker 3D untuk putar / jeda audio"
                  className={`px-3 py-2 rounded-xl bg-gradient-to-b from-[#452B1A] to-[#2B190F] border border-amber-200/20 border-b-4 border-b-black text-amber-100 shadow-xl flex flex-col items-center gap-0.5 cursor-pointer ${
                    musicActive && !ecoPaused ? 'animate-pulse' : ''
                  }`}
                >
                  <Speaker className="w-5 h-5" />
                  <span className="text-[9px] font-bold">{musicActive ? 'Playing ♪' : 'Speaker'}</span>
                </button>
              )}

              {prop.prop_type === 'coffee_mug_3d' && (
                <button
                  type="button"
                  onClick={async () => {
                    playSound('water_bloop_8bit');
                    await commands.logWellness('water_ml', 250);
                    await refreshBootstrap();
                  }}
                  title="Klik Mug Kopi 3D (+250ml hidrasi)"
                  className="px-2.5 py-2 rounded-2xl bg-gradient-to-b from-[#FFFDF9] to-[#E6DCCF] border border-amber-900/20 border-b-4 border-b-amber-900/35 text-[#4A2E1B] shadow-xl flex flex-col items-center gap-0.5 cursor-pointer hover:scale-105"
                >
                  <Coffee className="w-5 h-5 text-amber-800" />
                  <span className="text-[9px] font-bold">+250ml</span>
                </button>
              )}

              {prop.prop_type === 'succulent_3d' && (
                <div
                  title={`Streak Habit total: ${habitStreakTotal} hari`}
                  className="px-2.5 py-2 rounded-2xl bg-gradient-to-b from-[#D97742] to-[#9A3412] border border-orange-200/25 border-b-4 border-b-black/40 text-white shadow-xl flex flex-col items-center gap-0.5"
                >
                  <Sprout className="w-5 h-5 text-emerald-300" />
                  <span className="text-[9px] font-bold">{habitStreakTotal}d 🌱</span>
                </div>
              )}
            </div>
          );
        })}

        {/* Direct 3D Desk Right-Click Context Menu */}
        {deskMenu && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              left: `${Math.max(12, Math.min(deskMenu.x, (window.innerWidth || 1280) - 220))}px`,
              bottom: '72px',
            }}
            className="fixed z-50 w-52 rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl p-2 flex flex-col gap-1 text-xs"
          >
            <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Objek Meja 3D
            </div>
            {(
              [
                { id: 'flip_clock_3d', label: '🕒 Jam Flip 3D' },
                { id: 'pomodoro_cube_3d', label: '🍅 Kubus Pomodoro 3D' },
                { id: 'desk_lamp_3d', label: '💡 Lampu Meja 3D' },
                { id: 'speaker_3d', label: '🔊 Speaker Studio 3D' },
                { id: 'coffee_mug_3d', label: '☕ Mug Kopi 3D' },
                { id: 'succulent_3d', label: '🪴 Sukulen Habit 3D' },
              ] as { id: DeskPropType; label: string }[]
            ).map((item) => {
              const active = visibleProps.some((p) => p.prop_type === item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    void toggleDeskPropType(item.id);
                    setDeskMenu(null);
                  }}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl font-semibold cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                      : 'hover:bg-[var(--surface-interactive)]'
                  }`}
                >
                  <span>{item.label}</span>
                  <span>{active ? '✓' : '+'}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDeskMenu(null)}
              className="mt-1 px-2.5 py-1 rounded-xl bg-[var(--surface-interactive)] text-[10.5px] font-bold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
      </div>
    </>
  );
};
