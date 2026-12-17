import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Pause, Play, Plus, RotateCw, X } from 'lucide-react';
import { commands, type Desk3DProp } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import type { ThemeDef } from '../../themes/themeCatalog';

type DeskPropType =
  | 'flip_clock_3d'
  | 'pomodoro_cube_3d'
  | 'desk_lamp_3d'
  | 'speaker_3d'
  | 'coffee_mug_3d'
  | 'succulent_3d'
  | 'macro_pad_3d';

interface DefaultDeskPropSeed {
  propType: DeskPropType;
  label: string;
  xNorm: number;
  depthNorm: number;
}

const DEFAULT_DESK_PROPS: DefaultDeskPropSeed[] = [
  { propType: 'desk_lamp_3d', label: 'Lampu Meja 3D', xNorm: 0.24, depthNorm: 0.36 },
  { propType: 'flip_clock_3d', label: 'Jam Flip 3D', xNorm: 0.38, depthNorm: 0.50 },
  { propType: 'pomodoro_cube_3d', label: 'Kubus Pomodoro 3D', xNorm: 0.53, depthNorm: 0.54 },
  { propType: 'coffee_mug_3d', label: 'Mug Kopi 3D', xNorm: 0.67, depthNorm: 0.60 },
  { propType: 'speaker_3d', label: 'Speaker 3D', xNorm: 0.79, depthNorm: 0.42 },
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
  const settings = useMochiStore((s) => s.settings);
  const audio = useMochiStore((s) => s.audio);
  const habits = useMochiStore((s) => s.habits);
  const dragPrefs = useMochiStore((s) => s.dragPhysicsPrefs);
  const performanceMode = useMochiStore((s) => s.performanceMode);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const deskRef = useRef<HTMLDivElement>(null);
  const seededThemeRef = useRef<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [liveTransform, setLiveTransform] = useState<{
    x: number;
    depth: number;
    scale: number;
  } | null>(null);
  const liveTransformRef = useRef<{ x: number; depth: number; scale: number } | null>(null);
  const [editingCubeId, setEditingCubeId] = useState<string | null>(null);
  const [cubeMinDraft, setCubeMinDraft] = useState('25');
  const [deskMenu, setDeskMenu] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const themeProps = useMemo(
    () => desk3dProps.filter((p) => p.theme_id === theme.id),
    [desk3dProps, theme.id],
  );

  // Auto-seed default 3D desk props once per Pegboard+3D Desk theme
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
          state_json: JSON.stringify({
            lampLevel: item.propType === 'desk_lamp_3d' ? 1 : 0,
            chassis: 'matte_black',
            hour24: true,
          }),
          is_visible: true,
        });
      }
      await refreshBootstrap();
    })();
  }, [theme.id, theme.has3dDeskPlane, themeProps.length, refreshBootstrap]);

  const visibleProps = themeProps.filter((p) => p.is_visible);

  const lampProp = visibleProps.find((p) => p.prop_type === 'desk_lamp_3d');
  const lampState = lampProp ? safeParseState(lampProp.state_json) : {};
  const lampLevel: number = typeof lampState.lampLevel === 'number' ? lampState.lampLevel : 1;

  const isWalnut = theme.id.includes('walnut') || theme.id.includes('cozy_dotgrid');
  const isDarkMat = theme.id.includes('gamer');
  const deskColors = isDarkMat
    ? { far: '#181C26', mid: '#121620', bevel: '#0A0D14' }
    : isWalnut
    ? { far: '#68432B', mid: '#52341F', bevel: '#382214' }
    : { far: '#D8B48C', mid: '#BF966A', bevel: '#8F6A44' };

  const playSound = (sfxKey: string) => {
    if (dragPrefs?.drag_physics_sfx_enabled !== false) {
      void commands.playDragSfx(sfxKey);
    }
  };

  const commitProp = async (
    prop: Desk3DProp,
    patch: Partial<{ x: number; depth: number; scale: number; stateJson: string; visible: boolean }>,
  ) => {
    await commands.upsertDesk3dProp({
      id: prop.id,
      theme_id: prop.theme_id,
      prop_type: prop.prop_type,
      mount_zone: prop.mount_zone,
      pos_x_norm: patch.x ?? prop.pos_x_norm,
      depth_z_norm: patch.depth ?? prop.depth_z_norm,
      scale: patch.scale ?? prop.scale,
      state_json: patch.stateJson ?? prop.state_json,
      is_visible: patch.visible ?? prop.is_visible,
    });
    await refreshBootstrap();
  };

  const startPropDrag = (prop: Desk3DProp) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input, [data-resize-handle="true"]')) return;
    e.stopPropagation();
    const box = deskRef.current?.getBoundingClientRect();
    if (!box) return;

    const init = { x: prop.pos_x_norm, depth: prop.depth_z_norm, scale: prop.scale };
    setActiveId(prop.id);
    setLiveTransform(init);
    liveTransformRef.current = init;
    playSound('peg_lift');

    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = (ev: PointerEvent) => {
      const dxNorm = (ev.clientX - startX) / Math.max(320, box.width);
      const dyNorm = (ev.clientY - startY) / Math.max(120, box.height);
      const next = {
        x: Math.max(0.06, Math.min(0.94, init.x + dxNorm)),
        depth: Math.max(0.12, Math.min(0.86, init.depth + dyNorm)),
        scale: init.scale,
      };
      liveTransformRef.current = next;
      setLiveTransform(next);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const fin = liveTransformRef.current;
      liveTransformRef.current = null;
      setActiveId(null);
      setLiveTransform(null);
      if (fin) {
        playSound('wood_desk_thud');
        void commitProp(prop, { x: fin.x, depth: fin.depth });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startPropResize = (prop: Desk3DProp) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const init = { x: prop.pos_x_norm, depth: prop.depth_z_norm, scale: prop.scale };
    setActiveId(prop.id);
    setLiveTransform(init);
    liveTransformRef.current = init;

    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = (ev: PointerEvent) => {
      const delta = (ev.clientX - startX + (ev.clientY - startY)) * 0.0045;
      const nextScale = Math.max(0.65, Math.min(1.85, Number((init.scale + delta).toFixed(2))));
      const next = { ...init, scale: nextScale };
      liveTransformRef.current = next;
      setLiveTransform(next);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const fin = liveTransformRef.current;
      liveTransformRef.current = null;
      setActiveId(null);
      setLiveTransform(null);
      if (fin) {
        playSound('swiss_tap_lock');
        void commitProp(prop, { scale: fin.scale });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const updatePropState = async (prop: Desk3DProp, patch: Record<string, unknown>) => {
    const prev = safeParseState(prop.state_json);
    await commitProp(prop, { stateJson: JSON.stringify({ ...prev, ...patch }) });
  };

  const toggleDeskPropType = async (propType: DeskPropType) => {
    const existing = themeProps.find((p) => p.prop_type === propType);
    if (existing) {
      await commitProp(existing, { visible: !existing.is_visible });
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
      await refreshBootstrap();
    }
  };

  if (!theme.has3dDeskPlane) return null;

  const pomoSecs = pomodoro?.remaining_sec ?? (settings?.pomodoro.work_minutes ?? 25) * 60;
  const pomoClock = `${String(Math.floor(pomoSecs / 60)).padStart(2, '0')}:${String(pomoSecs % 60).padStart(2, '0')}`;
  const habitStreakTotal = habits.reduce((acc, h) => acc + h.current_streak, 0);
  const musicActive = (audio?.local_playing ?? false) || (audio?.tracks?.some((t) => t.vol > 0.05) ?? false);
  const ecoPaused = performanceMode === 'paused_0';
  const daysId = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  return (
    <>
      {lampProp && lampLevel > 0 && dragPrefs?.desk_lamp_ambient_sync !== false && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-[5] transition-opacity duration-300"
          style={{
            height: `${100 - (theme.deskPlaneHeightPct ?? 28)}%`,
            background: `radial-gradient(ellipse 38% 72% at ${Math.round(lampProp.pos_x_norm * 100)}% 100%, rgba(255, 210, 128, ${
              lampLevel === 2 ? 0.34 : 0.16
            }) 0%, transparent 72%)`,
          }}
        />
      )}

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
        {/* Warm volumetric desk surface pool under DeskLamp3D when turned ON */}
        {lampProp && lampLevel > 0 && (
          <div
            className="pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-300"
            style={{
              background: `radial-gradient(ellipse 30% 62% at ${Math.round(lampProp.pos_x_norm * 100)}% ${Math.round(
                lampProp.depth_z_norm * 60 + 8,
              )}%, rgba(255, 224, 148, ${lampLevel === 2 ? 0.34 : 0.18}) 0%, transparent 72%)`,
            }}
          />
        )}
        {visibleProps.map((prop) => {
          const isActive = activeId === prop.id;
          const xNorm = isActive && liveTransform ? liveTransform.x : prop.pos_x_norm;
          const depth = isActive && liveTransform ? liveTransform.depth : prop.depth_z_norm;
          const curScale = isActive && liveTransform ? liveTransform.scale : prop.scale;
          const pState = safeParseState(prop.state_json);
          const renderScale = (0.9 + depth * 0.14) * curScale;

          return (
            <div
              key={prop.id}
              data-hitbox-id={`desk3d_${prop.id}`}
              data-dragging={isActive ? 'true' : 'false'}
              onPointerDown={startPropDrag(prop)}
              style={{
                left: `${xNorm * 100}%`,
                top: `${depth * 60}%`,
                transform: `translate(-50%, -50%) translateY(${isActive ? -8 : 0}px) scale(${renderScale})`,
                cursor: isActive ? 'grabbing' : 'grab',
              }}
              className="group nova-3d-prop absolute z-20 transition-transform duration-100"
            >
              <div className="nova-3d-prop-shadow" />

              {/* Hover-Reveal Quick Size & Hide Controls */}
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="opacity-0 group-hover:opacity-100 absolute -top-6 left-1/2 -translate-x-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/80 text-white text-[9px] shadow-md z-40 transition-opacity"
              >
                <button
                  type="button"
                  title="Perkecil"
                  onClick={() => void commitProp(prop, { scale: Math.max(0.65, curScale - 0.15) })}
                  className="p-0.5 hover:text-amber-300 cursor-pointer"
                >
                  <Minus className="w-2.5 h-2.5" />
                </button>
                <span className="px-1 font-mono tabular-nums">{Math.round(curScale * 100)}%</span>
                <button
                  type="button"
                  title="Perbesar"
                  onClick={() => void commitProp(prop, { scale: Math.min(1.85, curScale + 0.15) })}
                  className="p-0.5 hover:text-amber-300 cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  title="Sembunyikan dari meja"
                  onClick={() => void commitProp(prop, { visible: false })}
                  className="p-0.5 hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>

              {/* 1. PRO MECHANICAL SPLIT-FLAP CLOCK 3D */}
              {prop.prop_type === 'flip_clock_3d' && (() => {
                const hour24 = pState.hour24 !== false;
                const chassis = pState.chassis ?? 'matte_black';
                const hhVal = hour24 ? now.getHours() : now.getHours() % 12 || 12;
                const hh = String(hhVal).padStart(2, '0');
                const mm = String(now.getMinutes()).padStart(2, '0');
                const ss = String(now.getSeconds()).padStart(2, '0');
                const chassisCls =
                  chassis === 'cream'
                    ? 'from-[#F5F1E8] to-[#DDD5C5] text-[#2B2622] border-[#C4B8A4]'
                    : chassis === 'walnut'
                    ? 'from-[#6B4226] to-[#4A2C17] text-[#FBF7F0] border-[#8A5A3A]'
                    : 'from-[#2A2E38] to-[#14171D] text-white border-white/15';

                return (
                  <div
                    className={`relative rounded-xl bg-gradient-to-b ${chassisCls} border border-b-[5px] border-b-black/60 shadow-2xl px-3 py-2 min-w-[138px]`}
                  >
                    <div className="flex items-center justify-between text-[8px] font-bold uppercase tracking-widest opacity-70 mb-1">
                      <button
                        type="button"
                        onClick={() =>
                          void updatePropState(prop, {
                            chassis:
                              chassis === 'matte_black'
                                ? 'cream'
                                : chassis === 'cream'
                                ? 'walnut'
                                : 'matte_black',
                          })
                        }
                        title="Klik untuk ganti warna bodi jam"
                        className="hover:opacity-100 cursor-pointer"
                      >
                        {daysId[now.getDay()]} {now.getDate()}
                      </button>
                      <button
                        type="button"
                        onClick={() => void updatePropState(prop, { hour24: !hour24 })}
                        title="Klik untuk ganti 12h / 24h"
                        className="px-1 rounded bg-black/15 hover:bg-black/30 cursor-pointer"
                      >
                        {hour24 ? '24H' : now.getHours() >= 12 ? 'PM' : 'AM'}
                      </button>
                    </div>
                    <div className="flex items-center justify-center gap-1 font-mono text-[22px] leading-none font-black tabular-nums">
                      {[hh, mm].map((val, idx) => (
                        <React.Fragment key={idx}>
                          <div className="relative px-2 py-1.5 rounded-md bg-[#111318] text-[#F8FAFC] border border-white/10 shadow-inner overflow-hidden">
                            <span className="relative z-10">{val}</span>
                            <span className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/75 z-20" />
                            <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/6" />
                          </div>
                          {idx === 0 && (
                            <span className="text-[14px] text-amber-400 font-black animate-pulse">:</span>
                          )}
                        </React.Fragment>
                      ))}
                      <span className="self-end text-[9px] opacity-65 pl-0.5 pb-0.5">{ss}</span>
                    </div>
                  </div>
                );
              })()}

              {/* 2. PRO HARDWARE POMODORO CUBE 3D (Inline Editable Digits + Mode Face Spin) */}
              {prop.prop_type === 'pomodoro_cube_3d' && (() => {
                const faceIdx = Number(pState.faceIdx ?? 0) % CUBE_MODES.length;
                const face = CUBE_MODES[faceIdx];
                const isRunning = Boolean(pomodoro?.is_running && !pomodoro.is_paused);
                const isIdle = !pomodoro?.is_running && !pomodoro?.is_paused;

                return (
                  <div className="relative min-w-[144px]">
                    {/* Beveled 3D Top Face */}
                    <div
                      className="h-2.5 mx-1.5 rounded-t-lg opacity-85 border-t border-white/30"
                      style={{
                        background: `linear-gradient(90deg, ${theme.accentHex}, #F59E0B)`,
                        transform: 'perspective(180px) rotateX(32deg)',
                        transformOrigin: 'bottom',
                      }}
                    />
                    <div
                      className="rounded-xl rounded-t-md border border-white/25 border-b-[5px] border-b-black/60 shadow-2xl px-3 py-2 text-white"
                      style={{
                        background: `linear-gradient(160deg, ${theme.accentHex} 0%, #B45309 100%)`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 text-[8.5px] font-extrabold uppercase tracking-wider opacity-95">
                        <span className="flex items-center gap-1">
                          <span className={`w-1.5 h-1.5 rounded-full ${isRunning ? 'bg-emerald-300 animate-ping' : 'bg-white/60'}`} />
                          {face.label}
                        </span>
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
                          title="Putar kubus ke mode berikutnya (25m / 5m / 15m / 50m)"
                          className="p-0.5 rounded bg-black/25 hover:bg-black/45 cursor-pointer"
                        >
                          <RotateCw className="w-2.5 h-2.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-1">
                        {editingCubeId === prop.id && isIdle ? (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const m = Math.max(1, Math.min(180, parseInt(cubeMinDraft, 10) || 25));
                              await commands.setActivePomodoroDuration(m, 5, 15);
                              await refreshBootstrap();
                              setEditingCubeId(null);
                            }}
                          >
                            <input
                              type="number"
                              min={1}
                              max={180}
                              value={cubeMinDraft}
                              onChange={(e) => setCubeMinDraft(e.target.value)}
                              onBlur={() => setEditingCubeId(null)}
                              autoFocus
                              className="w-14 rounded bg-white px-1 py-0.5 text-center font-mono text-sm font-black text-slate-900 outline-none"
                            />
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (!isIdle) return;
                              setCubeMinDraft(String(settings?.pomodoro.work_minutes ?? 25));
                              setEditingCubeId(prop.id);
                            }}
                            title={isIdle ? 'Klik angka untuk ubah menit fokus' : 'Timer aktif'}
                            className="font-mono text-xl leading-none font-black tabular-nums cursor-pointer hover:underline"
                          >
                            {pomoClock}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={async () => {
                            playSound('swiss_tap_lock');
                            if (pomodoro?.is_running || pomodoro?.is_paused) {
                              await commands.pauseResumePomodoro();
                            } else {
                              await commands.startPomodoro(
                                face.mode,
                                settings?.pomodoro.work_minutes ?? face.mins,
                                null,
                                null,
                              );
                            }
                          }}
                          title={isRunning ? 'Jeda Fokus' : 'Mulai Fokus'}
                          className="p-1.5 rounded-lg bg-white text-slate-900 shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                        >
                          {isRunning ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* 3. ARTICULATED ARCHITECT DESK LAMP 3D */}
              {prop.prop_type === 'desk_lamp_3d' && (
                <button
                  type="button"
                  onClick={async () => {
                    const nextLevel = (lampLevel + 1) % 3;
                    playSound('desk_lamp_click');
                    await updatePropState(prop, { lampLevel: nextLevel });
                  }}
                  title="Klik kap lampu arsitek untuk ganti cahaya (Mati -> Hangat -> Terang)"
                  className="relative flex flex-col items-center cursor-pointer hover:brightness-110"
                >
                  <svg viewBox="0 0 68 74" className="w-16 h-[70px] drop-shadow-xl">
                    {/* Hinged Arm */}
                    <path d="M22 62 L14 34 L34 16" stroke="#334155" strokeWidth="4" strokeLinecap="round" fill="none" />
                    {/* Lamp Head Shade */}
                    <polygon points="28,12 46,6 56,22 32,26" fill="#1E293B" stroke="#94A3B8" strokeWidth="1" />
                    {/* Glowing Bulb */}
                    <ellipse
                      cx="44"
                      cy="24"
                      rx="8"
                      ry="4"
                      fill={lampLevel === 2 ? '#FDE047' : lampLevel === 1 ? '#FBBF24' : '#475569'}
                    />
                    {/* Weighted Base */}
                    <ellipse cx="24" cy="64" rx="16" ry="5" fill="#0F172A" stroke="#64748B" strokeWidth="1" />
                  </svg>
                  <span className=" -mt-1 px-2 py-0.5 rounded-full bg-black/70 text-white text-[8.5px] font-bold">
                    {lampLevel === 2 ? 'Terang' : lampLevel === 1 ? 'Hangat' : 'Mati'}
                  </span>
                </button>
              )}

              {/* 4. STUDIO MONITOR SPEAKER 3D */}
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
                  title="Klik Speaker Studio 3D untuk putar / jeda musik"
                  className="relative w-14 h-[74px] rounded-xl bg-gradient-to-b from-[#452B1A] to-[#23140B] border-2 border-[#7C5236] border-b-[5px] border-b-black shadow-2xl p-1.5 flex flex-col items-center justify-between cursor-pointer"
                >
                  <span className="w-3.5 h-3.5 rounded-full bg-[#111318] border border-zinc-600" />
                  <span
                    className={`w-8 h-8 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#92400E] border-2 border-[#111318] flex items-center justify-center ${
                      musicActive && !ecoPaused ? 'animate-pulse' : ''
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#111318]" />
                  </span>
                  <span className="flex items-center gap-1 text-[7.5px] font-bold text-amber-200">
                    <span className={`w-1.5 h-1.5 rounded-full ${musicActive ? 'bg-emerald-400' : 'bg-zinc-500'}`} />
                    {musicActive ? 'ON' : 'SPK'}
                  </span>
                </button>
              )}

              {/* 5. CERAMIC COFFEE MUG 3D */}
              {prop.prop_type === 'coffee_mug_3d' && (
                <button
                  type="button"
                  onClick={async () => {
                    playSound('water_bloop_8bit');
                    await commands.logWellness('water_ml', 250);
                    await refreshBootstrap();
                  }}
                  title="Klik Mug Keramik 3D (+250ml hidrasi)"
                  className="relative flex flex-col items-center cursor-pointer hover:scale-105 transition-transform"
                >
                  <span className="text-[11px] leading-none opacity-75 animate-bounce">♨️</span>
                  <div className="relative w-12 h-11 rounded-b-2xl rounded-t-md bg-gradient-to-b from-[#FFFDF9] to-[#E2D6C5] border border-amber-900/25 border-b-4 border-b-amber-900/40 shadow-xl flex flex-col items-center justify-center text-[#5C3A21]">
                    <span className="w-3.5 h-5 border-2 border-[#D4C5B2] rounded-r-full absolute -right-3 top-2" />
                    <span className="text-[9.5px] font-black">+250</span>
                    <span className="text-[7.5px] font-bold opacity-70">ml</span>
                  </div>
                </button>
              )}

              {/* 6. TERRACOTTA SUCCULENT 3D */}
              {prop.prop_type === 'succulent_3d' && (
                <div
                  title={`Streak Habit total: ${habitStreakTotal} hari`}
                  className="flex flex-col items-center"
                >
                  <div className="text-2xl leading-none -mb-1 drop-shadow">🪴</div>
                  <div className="px-2 py-0.5 rounded-b-lg bg-[#9A3412] border border-orange-200/25 text-white text-[8.5px] font-bold shadow">
                    {habitStreakTotal}d 🌱
                  </div>
                </div>
              )}

              {/* 7. TACTILE MECHANICAL MACRO PAD 3D */}
              {prop.prop_type === 'macro_pad_3d' && (
                <div className="rounded-xl bg-[#181B24] border border-white/15 border-b-4 border-b-black/70 shadow-2xl px-2 py-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    title="Mulai / Jeda Pomodoro"
                    onClick={async () => {
                      playSound('mechanical_key');
                      if (pomodoro?.is_running || pomodoro?.is_paused) {
                        await commands.pauseResumePomodoro();
                      } else {
                        await commands.startPomodoro(
                          'pomodoro',
                          settings?.pomodoro.work_minutes ?? 25,
                          null,
                          null,
                        );
                      }
                    }}
                    className="w-8 h-8 rounded-lg bg-[#272D3C] border border-white/15 border-b-[3px] border-b-black text-[9px] font-bold text-white flex flex-col items-center justify-center hover:brightness-110 active:translate-y-0.5 cursor-pointer"
                    style={{ boxShadow: `0 0 8px ${theme.accentHex}44` }}
                  >
                    <span>▶</span>
                    <span className="text-[7px] opacity-85">Fokus</span>
                  </button>
                  <button
                    type="button"
                    title="Tambah +250ml Air Minum"
                    onClick={async () => {
                      playSound('water_bloop_8bit');
                      await commands.logWellness('water_ml', 250);
                      await refreshBootstrap();
                    }}
                    className="w-8 h-8 rounded-lg bg-[#272D3C] border border-sky-400/35 border-b-[3px] border-b-black text-[9px] font-bold text-sky-300 flex flex-col items-center justify-center hover:brightness-110 active:translate-y-0.5 cursor-pointer"
                  >
                    <span>💧</span>
                    <span className="text-[7px]">+250</span>
                  </button>
                  <button
                    type="button"
                    title="Buka Jurnal 2 Halaman"
                    onClick={() => {
                      playSound('page_flip');
                      useMochiStore.getState().setJournalOpen(true);
                    }}
                    className="w-8 h-8 rounded-lg bg-[#272D3C] border border-amber-400/35 border-b-[3px] border-b-black text-[9px] font-bold text-amber-300 flex flex-col items-center justify-center hover:brightness-110 active:translate-y-0.5 cursor-pointer"
                  >
                    <span>✎</span>
                    <span className="text-[7px]">Jurnal</span>
                  </button>
                </div>
              )}

              {/* Diagonal Bottom-Right Corner Resize Handle (drag to resize 65%..185%) */}
              <div
                data-resize-handle="true"
                onPointerDown={startPropResize(prop)}
                title="Tarik sudut untuk perbesar / perkecil objek 3D"
                className="opacity-0 group-hover:opacity-100 absolute -bottom-1.5 -right-1.5 w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shadow cursor-nwse-resize z-40 transition-opacity"
              >
                <Maximize2 className="w-2.5 h-2.5" />
              </div>
            </div>
          );
        })}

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
                { id: 'desk_lamp_3d', label: '💡 Lampu Meja Arsitek 3D' },
                { id: 'speaker_3d', label: '🔊 Speaker Studio 3D' },
                { id: 'coffee_mug_3d', label: '☕ Mug Keramik 3D' },
                { id: 'succulent_3d', label: '🪴 Sukulen Habit 3D' },
                { id: 'macro_pad_3d', label: '⌨️ Macro Pad 3D' },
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
