import React, { useState } from 'react';
import { commands } from '../../bindings';
import type { ThemeDef } from '../themeCatalog';

/**
 * Renders clickable anime signature props safely inside the Protected Center Art Zone
 * so users can trigger tactile micro-animations + signature procedural chimes directly on the desktop.
 */
export const AnimeInteractivePropsLayer: React.FC<{
  theme: ThemeDef;
  onPropFeedback?: (message: string) => void;
}> = ({ theme, onPropFeedback }) => {
  const [popped, setPopped] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  if (theme.category !== 'anime' || theme.hotspots.length === 0) return null;
  const spot = theme.hotspots[0];

  const triggerProp = async () => {
    setPopped(true);
    setTimeout(() => setPopped(false), 380);
    setToast(spot.reaction);
    setTimeout(() => setToast(null), 3200);
    onPropFeedback?.(spot.reaction);
    await commands.playAnimeCue(theme.id, 'prop_interact');
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-[14]">
      <div className="absolute left-1/2 bottom-[66px] -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-auto">
        {toast && (
          <div
            className="px-3 py-1 rounded-full text-[11px] font-bold shadow-lg border backdrop-blur-md animate-bounce"
            style={{
              background: 'var(--surface-widget-elevated, rgba(20,24,34,0.88))',
              borderColor: `${theme.accentHex}66`,
              color: 'var(--text-primary)',
            }}
          >
            {spot.emoji} {toast}
          </div>
        )}

        <button
          type="button"
          data-hitbox-id={`anime_prop_${theme.id}`}
          onClick={() => void triggerProp()}
          title={`Klik: ${spot.label} (${theme.animeVibe ?? theme.name})`}
          className={`group flex items-center gap-2 px-3.5 py-1.5 rounded-2xl border shadow-lg backdrop-blur-md transition-all cursor-pointer ${
            popped ? 'scale-110 ring-2' : 'hover:scale-105 opacity-95 hover:opacity-100'
          }`}
          style={{
            background: 'var(--surface-widget-elevated, rgba(20,24,34,0.92))',
            borderColor: `${theme.accentHex}88`,
            color: 'var(--text-primary)',
          }}
        >
          <span className={`text-base leading-none transition-transform ${popped ? 'rotate-12 scale-125' : ''}`}>
            {spot.emoji}
          </span>
          <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
            {spot.label}
          </span>
        </button>
      </div>
    </div>
  );
};
