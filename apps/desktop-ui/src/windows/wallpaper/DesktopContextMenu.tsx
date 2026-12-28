import React, { useEffect, useRef } from 'react';
import {
  Camera,
  Check,
  Droplets,
  LayoutGrid,
  Palette,
  PawPrint,
  SlidersHorizontal,
  StickyNote,
  Wand2,
} from 'lucide-react';
import type { WidgetInstance } from '../../bindings';

export const DESKTOP_CARD_CATALOG: { widgetType: string; label: string }[] = [
  { widgetType: 'todo', label: 'To-Do List' },
  { widgetType: 'fokus_fm', label: 'Pomodoro' },
  { widgetType: 'calendar_agenda', label: 'Kalender' },
  { widgetType: 'daily_progress', label: 'Jurnal' },
  { widgetType: 'poster_quote', label: 'Kutipan' },
  { widgetType: 'habits', label: 'Habit' },
  { widgetType: 'wellness', label: 'Wellness' },
  { widgetType: 'sound_mixer', label: 'Konsol Suara' },
  { widgetType: 'media_controls', label: 'Vinyl Musik' },
  { widgetType: 'daily_intention', label: 'Niat Fokus' },
  { widgetType: 'system_monitor', label: 'Telemetri' },
  { widgetType: 'countdown', label: 'Countdown' },
];

interface DesktopContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  widgets: WidgetInstance[];
  visibleMatrix: Record<string, boolean | undefined>;
  onToggleWidget: (widgetType: string) => Promise<void>;
  onSpawnStickyAt: (x: number, y: number) => Promise<void>;
  onQuickAddPhoto: () => Promise<void>;
  onQuickWater: () => Promise<void>;
  onOpenThemePicker: () => void;
  onOpenPetCustomizer?: () => void;
  onTidyLayout: () => Promise<void>;
  onToggleEditMode: () => void;
  editLayoutMode: boolean;
  onOpenStudio: () => void;
}

export const DesktopContextMenu: React.FC<DesktopContextMenuProps> = ({
  x,
  y,
  onClose,
  widgets,
  visibleMatrix,
  onToggleWidget,
  onSpawnStickyAt,
  onQuickAddPhoto,
  onQuickWater,
  onOpenThemePicker,
  onOpenPetCustomizer,
  onTidyLayout,
  onToggleEditMode,
  editLayoutMode,
  onOpenStudio,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const vpW = Math.max(480, window.innerWidth || 1280);
  const vpH = Math.max(420, window.innerHeight || 720);
  const left = Math.max(12, Math.min(x, vpW - 260));
  const top = Math.max(12, Math.min(y, vpH - 400));

  const isCardActive = (wtype: string) => {
    const inst = widgets.find((w) => w.widget_type === wtype);
    const mat = visibleMatrix[wtype];
    return Boolean(inst?.is_visible) && mat !== false;
  };

  return (
    <div
      ref={menuRef}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: `${left}px`, top: `${top}px` }}
      className="fixed z-50 w-[252px] rounded-2xl mochi-widget-surface backdrop-blur-2xl border border-[var(--border-subtle)] shadow-2xl p-2 flex flex-col gap-1.5 text-[var(--text-primary)]"
    >
      <div className="px-2 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
        Tambah Cepat
      </div>
      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          onClick={async () => {
            await onSpawnStickyAt(x, y);
            onClose();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--surface-interactive)] text-xs font-semibold text-left cursor-pointer"
        >
          <StickyNote className="w-3.5 h-3.5 text-amber-500" />
          <span>+ Sticky Note di sini</span>
        </button>
        <button
          type="button"
          onClick={async () => {
            onClose();
            await onQuickAddPhoto();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--surface-interactive)] text-xs font-semibold text-left cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
          <span>+ Foto Polaroid</span>
        </button>
        <button
          type="button"
          onClick={async () => {
            await onQuickWater();
            onClose();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--surface-interactive)] text-xs font-semibold text-left cursor-pointer"
        >
          <Droplets className="w-3.5 h-3.5 text-sky-500" />
          <span>Catat Minum +250ml</span>
        </button>
      </div>

      <div className="h-px bg-[var(--border-subtle)] my-0.5" />

      <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
        Kartu di Desktop
      </div>
      <div className="grid grid-cols-2 gap-1 max-h-40 overflow-y-auto mochi-scroll pr-0.5">
        {DESKTOP_CARD_CATALOG.map((item) => {
          const active = isCardActive(item.widgetType);
          return (
            <button
              key={item.widgetType}
              type="button"
              onClick={() => void onToggleWidget(item.widgetType)}
              className={`flex items-center justify-between gap-1 px-2 py-1 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent-primary)]/14 border-[var(--accent-primary)]/45 text-[var(--accent-primary)]'
                  : 'bg-[var(--surface-interactive)]/50 border-transparent hover:bg-[var(--surface-interactive)] text-[var(--text-secondary)]'
              }`}
            >
              <span className="truncate">{item.label}</span>
              {active && <Check className="w-3 h-3 shrink-0" />}
            </button>
          );
        })}
      </div>

      <div className="h-px bg-[var(--border-subtle)] my-0.5" />

      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenThemePicker();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--surface-interactive)] text-xs font-semibold text-left cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Ganti Tema Cepat</span>
        </button>
        {onOpenPetCustomizer && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPetCustomizer();
            }}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--surface-interactive)] text-xs font-semibold text-left cursor-pointer"
          >
            <PawPrint className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <span>Kustomisasi Kucing &amp; Hewan</span>
          </button>
        )}
        <button
          type="button"
          onClick={async () => {
            await onTidyLayout();
            onClose();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--surface-interactive)] text-xs font-semibold text-left cursor-pointer"
        >
          <Wand2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Rapikan Tata Letak</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleEditMode();
            onClose();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--surface-interactive)] text-xs font-semibold text-left cursor-pointer"
        >
          <LayoutGrid className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
          <span>{editLayoutMode ? 'Selesai Mode Edit' : 'Mode Edit Tata Letak'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenStudio();
          }}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--surface-interactive)] text-xs font-semibold text-left cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Buka Studio & Settings</span>
        </button>
      </div>
    </div>
  );
};
