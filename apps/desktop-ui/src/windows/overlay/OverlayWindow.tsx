import React, { useEffect, useRef } from 'react';
import { commands, type HitboxRect } from '../../bindings';
import { WellnessAndReminderStack } from '../../components/ui/AutoDismissToastCard';
import { RoamingAnimalsLayer } from '../../companions/RoamingAnimalsLayer';
import { applySkinToDocument } from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';
import { resolveEffectiveThemeId } from '../../themes/seasonalResolver';
import { getThemeDef } from '../../themes/themeCatalog';
import { ProPetCanvas } from '../../widgets/roaming-pet/ProPetCanvas';

export const OverlayWindow: React.FC = () => {
  const {
    ready,
    profile,
    settings,
    pomodoro,
    performanceMode,
    activeDistraction,
    activeWellnessReminder,
    activeCalendarReminder,
    roamingPet,
    lastCompletedTaskStamp,
    setCompanionBubble,
  } = useMochiStore();

  const rootRef = useRef<HTMLDivElement>(null);
  const animalBoxesRef = useRef<{ id: string; x: number; y: number; w: number; h: number }[]>([]);
  const roamingPetBoxRef = useRef<{ id: string; x: number; y: number; w: number; h: number } | null>(null);

  const { effectiveThemeId } = resolveEffectiveThemeId(settings);
  const themeDef = getThemeDef(effectiveThemeId);

  useEffect(() => {
    applySkinToDocument(themeDef, settings, profile?.animations_enabled !== false);
  }, [themeDef, settings, profile?.animations_enabled]);

  // Sync exact bounding boxes of compact overlay interactive elements to Rust so empty space stays 100% click-through!
  useEffect(() => {
    const pushHitboxes = () => {
      const root = rootRef.current;
      if (!root) return;
      const boxes: HitboxRect[] = [];
      root.querySelectorAll<HTMLElement>('[data-overlay-hitbox]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          boxes.push({
            widget_id: el.dataset.overlayHitbox || 'overlay_item',
            monitor_id: 'primary',
            x: r.left,
            y: r.top,
            width: r.width,
            height: r.height,
          });
        }
      });
      for (const ab of animalBoxesRef.current) {
        boxes.push({
          widget_id: ab.id,
          monitor_id: 'primary',
          x: ab.x,
          y: ab.y,
          width: ab.w,
          height: ab.h,
        });
      }
      if (roamingPetBoxRef.current) {
        const pb = roamingPetBoxRef.current;
        boxes.push({
          widget_id: pb.id,
          monitor_id: 'primary',
          x: pb.x,
          y: pb.y,
          width: pb.w,
          height: pb.h,
        });
      }
      commands.syncOverlayHitboxes('primary', boxes);
    };

    const timer = setInterval(pushHitboxes, 120);
    const ro = new ResizeObserver(pushHitboxes);
    if (rootRef.current) ro.observe(rootRef.current);
    pushHitboxes();
    return () => {
      clearInterval(timer);
      ro.disconnect();
    };
  }, [
    settings,
    pomodoro,
    activeDistraction,
    activeWellnessReminder,
    activeCalendarReminder,
    roamingPet,
  ]);

  if (!ready || !settings || !settings.overlay.enabled) {
    return <div className="w-full h-full bg-transparent" />;
  }

  if (settings.overlay.hide_on_fullscreen && performanceMode === 'paused_0') {
    return <div className="w-full h-full bg-transparent" />;
  }

  return (
    <div ref={rootRef} className="relative w-full h-full bg-transparent overflow-hidden pointer-events-none">
      {/* Extra ambient animals rendered ONLY if user explicitly enabled optional critters */}
      {settings.animals.show_extra_ambient_animals && (
        <RoamingAnimalsLayer
          animals={settings.animals}
          surface="overlay"
          paused={performanceMode === 'paused_0'}
          calmMode={settings.accessibility.calm_mode}
          onRegisterHitboxes={(rects) => {
            animalBoxesRef.current = rects;
          }}
          onAnimalClick={(kind) => {
            commands.playUiSfx('mascot_purr');
            setCompanionBubble('petted', `${kind.replace('_', ' ')} menyapa!`, 2400);
          }}
        />
      )}

      {/* Single Pro Studio Vector / Pixel-Art Pet grounded cleanly on the Desk Ledge */}
      {roamingPet?.is_enabled && (
        <ProPetCanvas
          config={roamingPet}
          isFocusing={Boolean(pomodoro?.is_running && !pomodoro.is_paused)}
          performanceMode={performanceMode}
          animationsEnabled={profile?.animations_enabled !== false}
          celebrateStamp={lastCompletedTaskStamp}
          language={settings.accessibility.language}
          onOpenCustomize={() => void commands.openDashboardWithView('companions')}
          onReportHitbox={(rect) => {
            roamingPetBoxRef.current = rect;
          }}
        />
      )}

      {/* Top-right [Folder | Utilitas | Layout | ⚙] command pill intentionally lives on WallpaperWindow only so it NEVER covers other apps' titlebar buttons! */}

      {/* Auto-Dismiss Corner Cards (shown when deliveryMode is 'card' or 'both', or if pet is disabled) */}
      <WellnessAndReminderStack className="fixed bottom-16 right-5 z-40" withOverlayHitbox />
    </div>
  );
};
