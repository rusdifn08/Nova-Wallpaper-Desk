import React, { useEffect, useRef, useState } from 'react';
import { GripVertical, Layers, Lock, Maximize2, SunMedium, Unlock, X } from 'lucide-react';
import { commands, type WidgetInstance } from '../bindings';
import { RedBinderClipSvg, StarPushPinSvg } from '../components/craft/CraftHardware';
import { snapToPegboard } from '../engine/pegboard/PegboardSnapSolver';
import { PEG_PREVIEW_EVENT, type PegPreviewEventDetail } from '../engine/pegboard/PegboardWallSurface';
import { resolveDragPhysicsStrategy, type DropFxKind } from '../engine/physics/DragPhysicsEngine';
import {
  DEFAULT_WIDGET_SIZES,
  clampDragAgainstObstacles,
  clampResizeAgainstObstacles,
  findFirstCollision,
  getMinSizeForWidgetType,
  resolveNonOverlappingRect,
  type GridRect,
} from '../layout/NovaBentoLayoutEngine';
import { useMochiStore } from '../store/useMochiStore';
import { resolveEffectiveThemeId } from '../themes/seasonalResolver';
import { getThemeDef } from '../themes/themeCatalog';
import { type ThemeDesignKit } from '../themes/themeDesignKits';

function getArtifactClass(widgetType: string): string {
  switch (widgetType) {
    case 'poster_quote':
    case 'quote':
      return 'nova-card-editorial-quote';
    case 'fokus_fm':
    case 'pomodoro':
      return 'nova-card-pomodoro-braun';
    case 'wellness':
      return 'nova-card-wellness-organic';
    case 'daily_intention':
      return 'nova-card-intention-ribbon';
    case 'media_controls':
      return 'nova-card-vinyl-deck';
    case 'system_monitor':
      return 'nova-card-telemetry';
    case 'habits':
      return 'nova-card-botanical-habit';
    case 'sound_mixer':
      return 'nova-card-analog-mixer';
    case 'daily_progress':
      return 'nova-card-pocket-journal';
    default:
      return '';
  }
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface MochiWidgetContainerProps {
  widget: WidgetInstance;
  title: string;
  designKit: ThemeDesignKit;
  editing: boolean;
  dimmed: boolean;
  globalOpacity: number;
  siblingWidgets?: WidgetInstance[];
  extraObstacles?: GridRect[];
  onUpdateWidget: (updated: WidgetInstance) => void;
  onBringToFront?: (id: string) => void;
  children: React.ReactNode;
}

export const MochiWidgetContainer: React.FC<MochiWidgetContainerProps> = ({
  widget,
  title,
  designKit,
  editing,
  dimmed,
  globalOpacity,
  siblingWidgets = [],
  extraObstacles = [],
  onUpdateWidget,
  onBringToFront,
  children,
}) => {
  const [liveRect, setLiveRect] = useState<Rect | null>(null);
  const [activeOp, setActiveOp] = useState<'drag' | 'resize' | null>(null);
  const [isColliding, setIsColliding] = useState(false);
  const [isAutoFitted, setIsAutoFitted] = useState(false);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [dropFxActive, setDropFxActive] = useState<{ kind: DropFxKind; animClass: string } | null>(null);
  const lastPointerRef = useRef<{ x: number; t: number }>({ x: 0, t: 0 });
  const liveRectRef = useRef<Rect | null>(null);

  const settings = useMochiStore((s) => s.settings);
  const performanceMode = useMochiStore((s) => s.performanceMode);
  const dragPrefs = useMochiStore((s) => s.dragPhysicsPrefs);
  const { effectiveThemeId } = resolveEffectiveThemeId(settings);
  const activeTheme = getThemeDef(effectiveThemeId);
  const dragStrategy = resolveDragPhysicsStrategy(
    activeTheme,
    dragPrefs?.drag_physics_intensity,
    performanceMode === 'paused_0',
  );
  const strategyRef = useRef(dragStrategy);
  strategyRef.current = dragStrategy;
  const themeRef = useRef(activeTheme);
  themeRef.current = activeTheme;
  const sfxEnabledRef = useRef(dragPrefs?.drag_physics_sfx_enabled !== false);
  sfxEnabledRef.current = dragPrefs?.drag_physics_sfx_enabled !== false;
  const siblingsRef = useRef<WidgetInstance[]>(siblingWidgets);
  siblingsRef.current = siblingWidgets;
  const extraObstaclesRef = useRef<GridRect[]>(extraObstacles);
  extraObstaclesRef.current = extraObstacles;
  const dragState = useRef<{
    mode: 'drag' | 'resize';
    dir?: ResizeDir;
    startX: number;
    startY: number;
    orig: Rect;
  } | null>(null);

  const widgetRef = useRef(widget);
  widgetRef.current = widget;
  const onUpdateRef = useRef(onUpdateWidget);
  onUpdateRef.current = onUpdateWidget;

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const ds = dragState.current;
      if (!ds) return;
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      const strat = strategyRef.current;
      const curTheme = themeRef.current;
      const gridStep = strat.snapMode === 'pixel_4px' ? 4 : 8;
      const snap = (v: number) => (e.altKey ? Math.round(v) : Math.round(v / gridStep) * gridStep);

      const vpW = Math.max(400, window.innerWidth);
      const vpH = Math.max(300, window.innerHeight);
      const wallBottomY = curTheme.has3dDeskPlane
        ? Math.round(vpH * (1 - (curTheme.deskPlaneHeightPct ?? 28) / 100))
        : vpH - 44;
      const minSize = getMinSizeForWidgetType(widgetRef.current.widget_type);
      const minW = minSize.w;
      const minH = minSize.h;
      const maxW = Math.max(320, vpW - 24);
      const maxH = Math.max(240, wallBottomY - 24);

      if (ds.mode === 'drag') {
        const nowMs = performance.now();
        const dt = Math.max(8, nowMs - (lastPointerRef.current.t || nowMs - 16));
        const vx = ((e.clientX - lastPointerRef.current.x) / dt) * 16;
        lastPointerRef.current = { x: e.clientX, t: nowMs };
        setTiltDeg(strat.computeTilt(vx));
      }

      let next: Rect;
      if (ds.mode === 'drag') {
        const nx = Math.max(8, Math.min(vpW - Math.min(ds.orig.w, 60) - 8, snap(ds.orig.x + dx)));
        const ny = Math.max(8, Math.min(Math.max(20, wallBottomY - ds.orig.h - 6), snap(ds.orig.y + dy)));
        next = { ...ds.orig, x: nx, y: ny };
      } else {
        const dir = ds.dir ?? 'se';
        let { x, y, w, h } = ds.orig;

        if (dir.includes('e')) {
          w = Math.max(minW, Math.min(maxW, snap(ds.orig.w + dx)));
        }
        if (dir.includes('s')) {
          h = Math.max(minH, Math.min(maxH, snap(ds.orig.h + dy)));
        }
        if (dir.includes('w')) {
          const right = ds.orig.x + ds.orig.w;
          const nx = Math.max(8, Math.min(right - minW, snap(ds.orig.x + dx)));
          w = Math.min(maxW, right - nx);
          x = right - w;
        }
        if (dir.includes('n')) {
          const bottom = ds.orig.y + ds.orig.h;
          const ny = Math.max(8, Math.min(bottom - minH, snap(ds.orig.y + dy)));
          h = Math.min(maxH, bottom - ny);
          y = bottom - h;
        }
        next = { x, y, w, h };
      }

      const otherRects = [
        ...siblingsRef.current
          .filter((s) => s.id !== widgetRef.current.id && s.is_visible)
          .map((s) => ({ x: s.pos_x, y: s.pos_y, w: s.width, h: s.height })),
        ...extraObstaclesRef.current,
      ];
      const prevRect = liveRectRef.current ?? ds.orig;
      const outcome =
        ds.mode === 'drag'
          ? clampDragAgainstObstacles(
              prevRect,
              next,
              otherRects,
              { width: vpW, height: wallBottomY + 50 },
              12,
              minSize,
              { w: ds.orig.w, h: ds.orig.h },
            )
          : clampResizeAgainstObstacles(prevRect, next, ds.dir ?? 'se', otherRects, 12);

      liveRectRef.current = outcome.rect;
      setLiveRect(outcome.rect);
      setIsColliding(outcome.blocked);
      setIsAutoFitted(Boolean('autoFitted' in outcome && outcome.autoFitted));

      if (ds.mode === 'drag' && curTheme.hasPegboardSnap) {
        const peg = snapToPegboard(
          outcome.rect.x,
          outcome.rect.y,
          outcome.rect.w,
          outcome.rect.h,
          curTheme.pegPattern ?? 'skadis_staggered',
          curTheme.pegStepX ?? 32,
          curTheme.pegStepY ?? 48,
          otherRects,
          { width: vpW, height: vpH, wallBottomY },
        );
        const detail: PegPreviewEventDetail = {
          active: true,
          rect: { x: peg.x, y: peg.y, w: outcome.rect.w, h: outcome.rect.h },
          holes: peg.holePoints,
        };
        window.dispatchEvent(new CustomEvent(PEG_PREVIEW_EVENT, { detail }));
      }
    };

    const onUp = () => {
      if (!dragState.current) return;
      const mode = dragState.current.mode;
      const finalRect = liveRectRef.current;
      dragState.current = null;
      liveRectRef.current = null;
      setActiveOp(null);
      setLiveRect(null);
      setIsColliding(false);
      setIsAutoFitted(false);
      setTiltDeg(0);
      window.dispatchEvent(new CustomEvent(PEG_PREVIEW_EVENT, { detail: null }));

      if (finalRect) {
        const strat = strategyRef.current;
        const curTheme = themeRef.current;
        const vpW = Math.max(640, window.innerWidth);
        const vpH = Math.max(480, window.innerHeight);
        const wallBottomY = curTheme.has3dDeskPlane
          ? Math.round(vpH * (1 - (curTheme.deskPlaneHeightPct ?? 28) / 100))
          : vpH - 44;
        const otherRects = [
          ...siblingsRef.current
            .filter((s) => s.id !== widgetRef.current.id && s.is_visible)
            .map((s) => ({ x: s.pos_x, y: s.pos_y, w: s.width, h: s.height })),
          ...extraObstaclesRef.current,
        ];

        let committed = finalRect;
        if (mode === 'drag' && curTheme.hasPegboardSnap) {
          const peg = snapToPegboard(
            finalRect.x,
            finalRect.y,
            finalRect.w,
            finalRect.h,
            curTheme.pegPattern ?? 'skadis_staggered',
            curTheme.pegStepX ?? 32,
            curTheme.pegStepY ?? 48,
            otherRects,
            { width: vpW, height: vpH, wallBottomY },
          );
          committed = { ...finalRect, x: peg.x, y: peg.y };
        } else if (findFirstCollision(finalRect, otherRects, 10)) {
          committed = resolveNonOverlappingRect(
            finalRect,
            otherRects,
            { width: vpW, height: vpH },
            12,
          );
        }

        if (mode === 'drag') {
          if (sfxEnabledRef.current) {
            void commands.playDragSfx(strat.dropSfx);
          }
          if (strat.dropFx !== 'none' || strat.dropAnimClass) {
            setDropFxActive({ kind: strat.dropFx, animClass: strat.dropAnimClass });
            setTimeout(() => setDropFxActive(null), 460);
          }
        }

        onUpdateRef.current({
          ...widgetRef.current,
          pos_x: Math.round(committed.x),
          pos_y: Math.round(committed.y),
          width: Math.round(committed.w),
          height: Math.round(committed.h),
          updated_at: Math.floor(Date.now() / 1000),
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

  const startDrag = (e: React.PointerEvent) => {
    if (widget.is_locked && !editing) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    const orig: Rect = {
      x: widget.pos_x,
      y: widget.pos_y,
      w: widget.width,
      h: widget.height,
    };
    lastPointerRef.current = { x: e.clientX, t: performance.now() };
    dragState.current = { mode: 'drag', startX: e.clientX, startY: e.clientY, orig };
    liveRectRef.current = orig;
    setActiveOp('drag');
    setLiveRect(orig);
    if (sfxEnabledRef.current) {
      void commands.playDragSfx(strategyRef.current.liftSfx);
    }
  };

  const startResize = (dir: ResizeDir) => (e: React.PointerEvent) => {
    if (widget.is_locked && !editing) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    const orig: Rect = {
      x: widget.pos_x,
      y: widget.pos_y,
      w: widget.width,
      h: widget.height,
    };
    dragState.current = { mode: 'resize', dir, startX: e.clientX, startY: e.clientY, orig };
    liveRectRef.current = orig;
    setActiveOp('resize');
    setLiveRect(orig);
  };

  const r = liveRect ?? {
    x: widget.pos_x,
    y: widget.pos_y,
    w: widget.width,
    h: widget.height,
  };

  const effectiveOpacity = Math.max(
    0.25,
    Math.min(1, widget.opacity * globalOpacity * (dimmed ? 0.72 : 1)),
  );
  const canManipulate = editing || !widget.is_locked;
  const artifactClass = getArtifactClass(widget.widget_type);

  return (
    <div
      data-hitbox-id={`widget_${widget.id}`}
      data-editing={editing ? 'true' : 'false'}
      data-dragging={activeOp === 'drag' ? 'true' : 'false'}
      onPointerDown={() => onBringToFront?.(widget.id)}
      className={`nova-artifact mochi-widget-container mochi-widget-surface ${artifactClass} ${
        dropFxActive?.animClass ?? ''
      } absolute flex flex-col overflow-visible transition-opacity duration-150 ${
        isColliding
          ? 'ring-2 ring-rose-500 shadow-2xl'
          : isAutoFitted
          ? 'ring-2 ring-[var(--accent-secondary)] shadow-2xl'
          : editing
          ? 'ring-2 ring-[var(--accent-primary)] shadow-2xl'
          : ''
      }`}
      style={{
        position: 'absolute',
        left: `${r.x}px`,
        top: `${r.y}px`,
        width: `${r.w}px`,
        height: `${r.h}px`,
        zIndex: activeOp ? 45 : Math.min(38, Math.max(20, widget.z_index)),
        opacity: effectiveOpacity,
        transform:
          activeOp === 'drag'
            ? `scale(${dragStrategy.liftScale}) rotate(${tiltDeg}deg)`
            : undefined,
        transition: activeOp ? 'box-shadow 120ms ease' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease',
      }}
    >
      {/* Pegboard Mounting Hardware (J-Hook / Wooden Dowel) */}
      {activeTheme.hasPegboardSnap && (
        <div
          className={`pointer-events-none absolute -top-2 inset-x-7 flex justify-between z-20 transition-transform duration-150 ${
            activeOp === 'drag' ? '-translate-y-1' : ''
          }`}
        >
          {[0, 1].map((idx) => (
            <span
              key={idx}
              className="w-3.5 h-3.5 rounded-full border shadow-sm"
              style={{
                background:
                  activeTheme.hookStyle === 'wood_dowel'
                    ? 'linear-gradient(135deg, #E2B887, #A87442)'
                    : 'linear-gradient(135deg, #D1D5DB, #4B5563)',
                borderColor: 'rgba(0,0,0,0.35)',
              }}
            />
          ))}
        </div>
      )}

      {/* Drop Visual FX Layer (16-bit water ripple / Aero rising glass bubbles) */}
      {dropFxActive?.kind === 'pixel_ripple' && (
        <div className="pointer-events-none absolute -inset-2 rounded-2xl border-2 border-sky-400 nova-drop-pixel-ripple z-30" />
      )}
      {dropFxActive?.kind === 'aero_bubbles' && (
        <div className="pointer-events-none absolute -top-4 right-4 flex gap-1.5 z-30">
          {[8, 12, 6].map((sz, idx) => (
            <span
              key={idx}
              className="rounded-full border border-white/90 bg-sky-200/70 nova-drop-aero-bubble"
              style={{ width: `${sz}px`, height: `${sz}px`, animationDelay: `${idx * 65}ms` }}
            />
          ))}
        </div>
      )}

      {/* Theme-Specific Card Hardware & Decorative Props */}
      {designKit.cardHardware === 'binder_or_pin' && (
        <div className="pointer-events-none absolute -top-4 right-5 z-20 scale-75">
          {widget.widget_type === 'todo' || widget.widget_type === 'calendar_agenda' ? (
            <RedBinderClipSvg />
          ) : (
            <StarPushPinSvg color="var(--accent-primary)" />
          )}
        </div>
      )}
      {designKit.cardHardware === 'neon_led_bar' && (
        <div
          className="pointer-events-none absolute -top-[1px] inset-x-4 h-[3px] rounded-full z-20"
          style={{
            background:
              'linear-gradient(90deg, transparent, var(--accent-primary), var(--accent-secondary, #50FA7B), transparent)',
            boxShadow: '0 0 10px var(--accent-primary)',
          }}
        />
      )}
      {designKit.cardHardware === 'bauhaus_stripe' && (
        <div className="pointer-events-none absolute top-0 inset-x-0 h-1.5 flex overflow-hidden rounded-t-[8px] z-20">
          <span className="flex-1 bg-[#E11D48]" />
          <span className="flex-1 bg-[#2563EB]" />
          <span className="flex-1 bg-[#EAB308]" />
        </div>
      )}
      {designKit.cardHardware === 'crt_brackets' && (
        <>
          <span className="pointer-events-none absolute -top-0.5 -left-0.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[var(--accent-primary)] z-20" />
          <span className="pointer-events-none absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[var(--accent-primary)] z-20" />
          <span className="pointer-events-none absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[var(--accent-primary)] z-20" />
          <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[var(--accent-primary)] z-20" />
        </>
      )}
      {designKit.cardHardware === 'satin_ribbon' && (
        <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[var(--surface-widget-elevated,#FFFDF9)] border border-[var(--accent-primary)]/50 text-[10px] shadow-xs z-20">
          🎀
        </div>
      )}

      {/* Live Drag / Resize Coordinate Pill */}
      {activeOp && (
        <div className="pointer-events-none absolute -top-6 left-2 z-50 px-2 py-0.5 rounded-md bg-black/85 text-white text-[10px] font-mono tabular-nums shadow">
          {activeOp === 'resize'
            ? `${Math.round(r.w)} × ${Math.round(r.h)} px`
            : isAutoFitted
            ? `Auto-Fit ${Math.round(r.w)} × ${Math.round(r.h)} px`
            : `${Math.round(r.x)}, ${Math.round(r.y)}`}
        </div>
      )}

      {/* Zero-Chrome Idle Floating Control Pill (reveals on hover, drag, or Edit Mode) */}
      <div
        className="nova-artifact-chrome"
        onPointerDown={(e) => e.stopPropagation()}
        title={title}
      >
        <button
          type="button"
          onPointerDown={startDrag}
          title={`Geser ${title}`}
          className="px-1 py-0.5 rounded-full hover:bg-[var(--surface-interactive)] flex items-center gap-1"
          style={{ cursor: canManipulate ? 'grab' : 'default' }}
        >
          <GripVertical className="w-3 h-3 opacity-80 shrink-0" />
          <span className="text-[10px] font-bold max-w-[96px] truncate text-[var(--text-primary)]">
            {title}
          </span>
        </button>
        {canManipulate && (
          <button
            type="button"
            title="Kembalikan ke ukuran ideal (Fit)"
            onClick={(e) => {
              e.stopPropagation();
              const ideal = DEFAULT_WIDGET_SIZES[widget.widget_type] ?? { w: 280, h: 204 };
              const vpW = Math.max(640, window.innerWidth || 1280);
              const vpH = Math.max(480, window.innerHeight || 720);
              const others: GridRect[] = [
                ...siblingWidgets
                  .filter((s) => s.id !== widget.id)
                  .map((s) => ({ x: s.pos_x, y: s.pos_y, w: s.width, h: s.height })),
                ...extraObstacles,
              ];
              const fitted = resolveNonOverlappingRect(
                { x: widget.pos_x, y: widget.pos_y, w: ideal.w, h: ideal.h },
                others,
                { width: vpW, height: vpH },
                12,
              );
              onUpdateWidget({
                ...widget,
                pos_x: fitted.x,
                pos_y: fitted.y,
                width: fitted.w,
                height: fitted.h,
                updated_at: Math.floor(Date.now() / 1000),
              });
            }}
            className="p-1 rounded-full hover:bg-[var(--surface-interactive)] cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          title={`Ubah transparansi kartu (${Math.round(widget.opacity * 100)}%)`}
          onClick={(e) => {
            e.stopPropagation();
            const nextOpacity =
              widget.opacity >= 0.94 ? 0.86 : widget.opacity >= 0.8 ? 0.72 : 0.98;
            onUpdateWidget({
              ...widget,
              opacity: nextOpacity,
              updated_at: Math.floor(Date.now() / 1000),
            });
          }}
          className="p-1 rounded-full hover:bg-[var(--surface-interactive)] cursor-pointer"
        >
          <SunMedium className="w-3 h-3" />
        </button>
        {onBringToFront && (
          <button
            type="button"
            title="Taruh di depan kartu lain"
            onClick={(e) => {
              e.stopPropagation();
              onBringToFront(widget.id);
            }}
            className="p-1 rounded-full hover:bg-[var(--surface-interactive)] cursor-pointer"
          >
            <Layers className="w-3 h-3" />
          </button>
        )}
        <button
          type="button"
          title={widget.is_locked ? 'Buka kunci posisi & ukuran' : 'Kunci posisi & ukuran'}
          onClick={(e) => {
            e.stopPropagation();
            onUpdateWidget({ ...widget, is_locked: !widget.is_locked });
          }}
          className="p-1 rounded-full hover:bg-[var(--surface-interactive)] cursor-pointer"
        >
          {widget.is_locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
        </button>
        <button
          type="button"
          title={`Tutup ${title}`}
          onClick={(e) => {
            e.stopPropagation();
            onUpdateWidget({ ...widget, is_visible: false });
          }}
          className="p-1 rounded-full hover:bg-rose-500/20 hover:text-rose-400 cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Inner clipped content frame */}
      <div
        className="w-full h-full flex flex-col overflow-hidden relative"
        style={{ borderRadius: 'inherit' }}
      >
        {/* Invisible top 18px drag strip so cards can always be repositioned effortlessly */}
        {canManipulate && (
          <div
            onPointerDown={startDrag}
            title={`Geser ${title}`}
            className="absolute top-0 inset-x-0 h-[18px] z-20"
            style={{ cursor: 'grab' }}
          />
        )}

        {/* Body */}
        <div className="flex-1 min-h-0 p-2.5 overflow-y-auto mochi-scroll">{children}</div>
      </div>

      {/* Multi-Edge & 4-Corner Resize Handles (always enabled when unlocked or in Edit Mode) */}
      {canManipulate && (
        <>
          <div
            onPointerDown={startResize('n')}
            className="absolute -top-1 inset-x-3 h-2 cursor-ns-resize z-30"
          />
          <div
            onPointerDown={startResize('s')}
            className="absolute -bottom-1 inset-x-3 h-2 cursor-ns-resize z-30"
          />
          <div
            onPointerDown={startResize('e')}
            className="absolute inset-y-3 -right-1 w-2 cursor-ew-resize z-30"
          />
          <div
            onPointerDown={startResize('w')}
            className="absolute inset-y-3 -left-1 w-2 cursor-ew-resize z-30"
          />
          <div
            onPointerDown={startResize('nw')}
            className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 cursor-nwse-resize z-40"
          />
          <div
            onPointerDown={startResize('ne')}
            className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 cursor-nesw-resize z-40"
          />
          <div
            onPointerDown={startResize('sw')}
            className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 cursor-nesw-resize z-40"
          />
          <div
            title="Tarik untuk perbesar / perkecil kartu (tahan Alt untuk presisi 1px)"
            onPointerDown={startResize('se')}
            className={`absolute -bottom-1 -right-1 w-5 h-5 cursor-nwse-resize z-40 flex items-end justify-end p-0.5 transition-opacity ${
              editing ? 'opacity-100' : 'opacity-0 hover:opacity-100'
            }`}
          >
            <span className="w-3 h-3 rounded-br-lg border-r-[3px] border-b-[3px] border-[var(--accent-primary)] block" />
          </div>
        </>
      )}
    </div>
  );
};
