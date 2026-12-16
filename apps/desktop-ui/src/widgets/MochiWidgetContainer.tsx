import React, { useEffect, useRef } from 'react';
import { EyeOff, GripVertical, Lock, Unlock } from 'lucide-react';
import type { WidgetInstance } from '../bindings';

interface MochiWidgetContainerProps {
  widget: WidgetInstance;
  title: string;
  editing: boolean;
  dimmed: boolean;
  globalOpacity: number;
  onUpdateWidget: (updated: WidgetInstance) => void;
  children: React.ReactNode;
}

export const MochiWidgetContainer: React.FC<MochiWidgetContainerProps> = ({
  widget,
  title,
  editing,
  dimmed,
  globalOpacity,
  onUpdateWidget,
  children,
}) => {
  const dragState = useRef<{
    mode: 'drag' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const ds = dragState.current;
      if (!ds) return;
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      const snap = (v: number) => Math.round(v / 16) * 16;

      if (ds.mode === 'drag') {
        const nx = Math.max(24, Math.min(window.innerWidth - ds.origW - 24, snap(ds.origX + dx)));
        const ny = Math.max(24, Math.min(window.innerHeight - ds.origH - 56, snap(ds.origY + dy)));
        onUpdateWidget({ ...widget, pos_x: nx, pos_y: ny });
      } else {
        const nw = Math.max(200, Math.min(640, snap(ds.origW + dx)));
        const nh = Math.max(110, Math.min(540, snap(ds.origH + dy)));
        onUpdateWidget({ ...widget, width: nw, height: nh });
      }
    };
    const onUp = () => {
      dragState.current = null;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [widget, onUpdateWidget]);

  const effectiveOpacity = Math.max(0.25, Math.min(1, widget.opacity * globalOpacity * (dimmed ? 0.72 : 1)));

  return (
    <div
      data-hitbox-id={`widget_${widget.id}`}
      data-editing={editing ? 'true' : 'false'}
      className={`mochi-widget-container mochi-widget-surface absolute flex flex-col overflow-hidden transition-opacity duration-200 ${
        editing ? 'ring-2 ring-[var(--accent-primary)]' : ''
      }`}
      style={{
        left: `${widget.pos_x}px`,
        top: `${widget.pos_y}px`,
        width: `${widget.width}px`,
        height: `${widget.height}px`,
        zIndex: widget.z_index,
        opacity: effectiveOpacity,
      }}
    >
      {/* Hover-Reveal Chrome Header */}
      <div
        className="mochi-widget-chrome flex items-center justify-between px-3 py-1.5 border-b border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]"
        onMouseDown={(e) => {
          if (widget.is_locked && !editing) return;
          dragState.current = {
            mode: 'drag',
            startX: e.clientX,
            startY: e.clientY,
            origX: widget.pos_x,
            origY: widget.pos_y,
            origW: widget.width,
            origH: widget.height,
          };
        }}
        style={{ cursor: widget.is_locked && !editing ? 'default' : 'grab' }}
      >
        <div className="flex items-center gap-1.5">
          <GripVertical className="w-3.5 h-3.5 opacity-60" />
          <span className="tracking-wide uppercase">{title}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title={widget.is_locked ? 'Unlock position' : 'Lock position'}
            onClick={(e) => {
              e.stopPropagation();
              onUpdateWidget({ ...widget, is_locked: !widget.is_locked });
            }}
            className="p-1 rounded-md hover:bg-[var(--surface-interactive)]"
          >
            {widget.is_locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
          </button>
          <button
            type="button"
            title="Hide widget"
            onClick={(e) => {
              e.stopPropagation();
              onUpdateWidget({ ...widget, is_visible: false });
            }}
            className="p-1 rounded-md hover:bg-[var(--surface-interactive)]"
          >
            <EyeOff className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 p-3 overflow-y-auto mochi-scroll">{children}</div>

      {/* Resize Handle in Edit Mode */}
      {editing && (
        <div
          title="Drag to resize"
          onMouseDown={(e) => {
            e.stopPropagation();
            dragState.current = {
              mode: 'resize',
              startX: e.clientX,
              startY: e.clientY,
              origX: widget.pos_x,
              origY: widget.pos_y,
              origW: widget.width,
              origH: widget.height,
            };
          }}
          className="absolute bottom-1 right-1 w-4 h-4 cursor-nwse-resize rounded-br-lg bg-[var(--accent-primary)] opacity-80 hover:opacity-100"
        />
      )}
    </div>
  );
};
