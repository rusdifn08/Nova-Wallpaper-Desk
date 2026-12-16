import React, { useState } from 'react';
import {
  Activity,
  Clock,
  Droplets,
  Flame,
  Pin,
  Sparkles,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import { commands } from '../../bindings';
import { resolveNonOverlappingRect, type GridRect } from '../../layout/NovaBentoLayoutEngine';
import { useMochiStore } from '../../store/useMochiStore';
import {
  CountdownWidgetBody,
  HabitGardenWidgetBody,
  SoundMixerWidgetBody,
  SystemMonitorWidgetBody,
  WellnessWidgetBody,
} from '../WallpaperWidgets';

type UtilityTab = 'mixer' | 'wellness' | 'habits' | 'countdown' | 'system';

export const UtilityDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
  onOpenBreathing: () => void;
}> = ({ open, onClose, onOpenBreathing }) => {
  const { widgets, workArea, refreshBootstrap } = useMochiStore();
  const [activeTab, setActiveTab] = useState<UtilityTab>('mixer');
  const [pinMsg, setPinMsg] = useState<string | null>(null);

  if (!open) return null;

  const tabs: { id: UtilityTab; label: string; wtype: string; icon: React.ReactNode }[] = [
    { id: 'mixer', label: 'Mixer', wtype: 'sound_mixer', icon: <Volume2 className="w-3.5 h-3.5" /> },
    { id: 'wellness', label: 'Hydration', wtype: 'wellness', icon: <Droplets className="w-3.5 h-3.5" /> },
    { id: 'habits', label: 'Habits', wtype: 'habits', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'countdown', label: 'Countdown', wtype: 'countdown', icon: <Clock className="w-3.5 h-3.5" /> },
    { id: 'system', label: 'CPU/RAM', wtype: 'system_monitor', icon: <Activity className="w-3.5 h-3.5" /> },
  ];

  const currentMeta = tabs.find((t) => t.id === activeTab)!;

  const handlePinToFreeSlot = async () => {
    const vpW = Math.max(800, workArea?.width ?? window.innerWidth ?? 1280);
    const vpH = Math.max(540, workArea?.height ?? window.innerHeight ?? 720);
    const visibleOthers: GridRect[] = widgets
      .filter((w) => w.is_visible && w.widget_type !== currentMeta.wtype)
      .map((w) => ({ x: w.pos_x, y: w.pos_y, w: w.width, h: w.height }));

    const target = widgets.find((w) => w.widget_type === currentMeta.wtype);
    const desired: GridRect = {
      x: Math.round(vpW * 0.36),
      y: Math.round(vpH * 0.56),
      w: target?.width ?? 256,
      h: target?.height ?? 190,
    };
    const resolved = resolveNonOverlappingRect(desired, visibleOthers, { width: vpW, height: vpH }, 16);

    if (target) {
      await commands.upsertWidgetInstance({
        ...target,
        pos_x: resolved.x,
        pos_y: resolved.y,
        width: resolved.w,
        height: resolved.h,
        is_visible: true,
        updated_at: Math.floor(Date.now() / 1000),
      });
    } else if (widgets[0]?.profile_id) {
      await commands.upsertWidgetInstance({
        id: crypto.randomUUID(),
        profile_id: widgets[0].profile_id,
        monitor_id: 'primary',
        widget_type: currentMeta.wtype,
        pos_x: resolved.x,
        pos_y: resolved.y,
        width: resolved.w,
        height: resolved.h,
        z_index: 16,
        opacity: 0.94,
        is_locked: false,
        is_visible: true,
        config_json: '{}',
        updated_at: Math.floor(Date.now() / 1000),
      });
    }
    await refreshBootstrap();
    setPinMsg(`"${currentMeta.label}" disematkan ke slot kosong bebas tumpang-tindih!`);
    setTimeout(() => setPinMsg(null), 2600);
  };

  return (
    <div
      data-overlay-hitbox="hud_utility_drawer"
      className="pointer-events-auto w-[370px] max-w-[92vw] rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl p-3.5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Laci Utilitas
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenBreathing}
            className="px-2 py-1 rounded-lg bg-[var(--accent-secondary)]/15 text-[var(--accent-secondary)] text-[10px] font-bold flex items-center gap-1 cursor-pointer hover:brightness-110"
            title="Mulai Latihan Napas Box Breathing 4-4-4-4"
          >
            <Wind className="w-3 h-3" /> Breathe
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-1 overflow-x-auto mochi-scroll pb-0.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
              activeTab === t.id
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'bg-[var(--surface-interactive)] hover:opacity-85'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {pinMsg && (
        <div className="px-2.5 py-1 rounded-lg bg-[var(--accent-secondary)]/15 text-[var(--accent-secondary)] text-[10px] font-bold">
          {pinMsg}
        </div>
      )}

      {/* Active Utility Module Body */}
      <div className="min-h-[190px] max-h-64 overflow-y-auto mochi-scroll pr-1">
        {activeTab === 'mixer' && <SoundMixerWidgetBody />}
        {activeTab === 'wellness' && <WellnessWidgetBody />}
        {activeTab === 'habits' && <HabitGardenWidgetBody />}
        {activeTab === 'countdown' && <CountdownWidgetBody />}
        {activeTab === 'system' && <SystemMonitorWidgetBody />}
      </div>

      {/* Footer Pin Action */}
      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)]">
        <span>Disimpan rapi agar kanvas bebas sesak</span>
        <button
          type="button"
          onClick={() => void handlePinToFreeSlot()}
          className="px-2.5 py-1 rounded-lg bg-[var(--surface-interactive)] text-[var(--text-primary)] hover:bg-[var(--accent-primary)] hover:text-white font-bold flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Pin className="w-3 h-3" /> Pin ke Slot Kosong
        </button>
      </div>
    </div>
  );
};
