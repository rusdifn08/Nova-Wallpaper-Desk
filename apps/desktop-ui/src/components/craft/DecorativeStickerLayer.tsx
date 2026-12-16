import React, { useRef, useState } from 'react';
import { Plus, RotateCw, Trash2, ZoomIn } from 'lucide-react';
import { commands, type DecorativeSticker } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

export const STICKER_CATALOG: { key: string; label: string; emoji: string }[] = [
  { key: 'plush_bear', label: 'Beruang Plush', emoji: '🧸' },
  { key: 'cupcake_cherry', label: 'Cupcake Ceri', emoji: '🧁' },
  { key: 'clover_4', label: 'Semanggi 4 Daun', emoji: '🍀' },
  { key: 'strawberry', label: 'Stroberi', emoji: '🍓' },
  { key: 'coquette_bow', label: 'Pita Coquette', emoji: '🎀' },
  { key: 'denim_star', label: 'Bintang Denim', emoji: '⭐' },
  { key: 'wax_seal_red', label: 'Segel Lilin', emoji: '🔴' },
  { key: 'mini_cat', label: 'Kucing Mini', emoji: '🐱' },
];

const StickerArtwork: React.FC<{ assetKey: string }> = ({ assetKey }) => {
  switch (assetKey) {
    case 'plush_bear':
      return (
        <svg width="52" height="52" viewBox="0 0 64 64" className="drop-shadow-md">
          <circle cx="19" cy="18" r="8" fill="#B08968" stroke="#5C3E24" strokeWidth="2" />
          <circle cx="45" cy="18" r="8" fill="#B08968" stroke="#5C3E24" strokeWidth="2" />
          <ellipse cx="32" cy="44" rx="16" ry="15" fill="#C89B6E" stroke="#5C3E24" strokeWidth="2" />
          <circle cx="32" cy="27" r="14" fill="#C89B6E" stroke="#5C3E24" strokeWidth="2" />
          <ellipse cx="32" cy="31" rx="6.5" ry="5" fill="#F5E6D3" />
          <circle cx="27" cy="24" r="2" fill="#2E2118" />
          <circle cx="37" cy="24" r="2" fill="#2E2118" />
          <circle cx="32" cy="29.5" r="2" fill="#5C3E24" />
        </svg>
      );
    case 'cupcake_cherry':
      return (
        <svg width="48" height="48" viewBox="0 0 64 64" className="drop-shadow-md">
          <polygon points="18,36 46,36 41,56 23,56" fill="#F4A261" stroke="#5C3E24" strokeWidth="2" />
          <path d="M14 36 C12 24, 24 18, 32 18 C40 18, 52 24, 50 36 Z" fill="#FFB3C6" stroke="#5C3E24" strokeWidth="2" />
          <circle cx="32" cy="13" r="5" fill="#D9383A" stroke="#5C3E24" strokeWidth="1.8" />
        </svg>
      );
    case 'clover_4':
      return (
        <svg width="44" height="44" viewBox="0 0 64 64" className="drop-shadow-md">
          <circle cx="23" cy="23" r="10" fill="#52B788" stroke="#1B4332" strokeWidth="2" />
          <circle cx="41" cy="23" r="10" fill="#52B788" stroke="#1B4332" strokeWidth="2" />
          <circle cx="23" cy="41" r="10" fill="#40916C" stroke="#1B4332" strokeWidth="2" />
          <circle cx="41" cy="41" r="10" fill="#40916C" stroke="#1B4332" strokeWidth="2" />
          <path d="M32 42 Q32 54 27 59" stroke="#1B4332" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'strawberry':
      return (
        <svg width="44" height="44" viewBox="0 0 64 64" className="drop-shadow-md">
          <path d="M32 54 C16 44, 14 24, 22 20 C28 18, 36 18, 42 20 C50 24, 48 44, 32 54 Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
          <path d="M22 20 Q32 10 42 20 Q32 23 22 20 Z" fill="#4ADE80" stroke="#14532D" strokeWidth="1.8" />
          <circle cx="26" cy="30" r="1.4" fill="#FEF08A" />
          <circle cx="36" cy="32" r="1.4" fill="#FEF08A" />
          <circle cx="31" cy="41" r="1.4" fill="#FEF08A" />
        </svg>
      );
    case 'coquette_bow':
      return (
        <svg width="48" height="44" viewBox="0 0 64 56" className="drop-shadow-md">
          <path d="M32 26 C18 10, 6 16, 10 30 C13 38, 24 34, 32 28 Z" fill="#FF8FAB" stroke="#9D174D" strokeWidth="2" />
          <path d="M32 26 C46 10, 58 16, 54 30 C51 38, 40 34, 32 28 Z" fill="#FF8FAB" stroke="#9D174D" strokeWidth="2" />
          <circle cx="32" cy="27" r="5.5" fill="#FB6F92" stroke="#9D174D" strokeWidth="2" />
        </svg>
      );
    case 'denim_star':
      return (
        <svg width="46" height="46" viewBox="0 0 64 64" className="drop-shadow-md">
          <polygon
            points="32,6 39,23 58,24 43,36 48,54 32,44 16,54 21,36 6,24 25,23"
            fill="#3B5578"
            stroke="#E8C07D"
            strokeWidth="2.5"
            strokeDasharray="4 2"
          />
        </svg>
      );
    case 'wax_seal_red':
      return (
        <svg width="44" height="44" viewBox="0 0 64 64" className="drop-shadow-md">
          <circle cx="32" cy="32" r="22" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="15" fill="none" stroke="#FCA5A5" strokeWidth="1.4" />
          <text x="32" y="38" textAnchor="middle" fill="#FEF2F2" fontSize="18" fontWeight="bold">★</text>
        </svg>
      );
    default: // mini_cat
      return (
        <svg width="46" height="46" viewBox="0 0 64 64" className="drop-shadow-md">
          <polygon points="18,24 22,10 30,20" fill="#FFFDF7" stroke="#2E2118" strokeWidth="2" />
          <polygon points="46,24 42,10 34,20" fill="#F4A261" stroke="#2E2118" strokeWidth="2" />
          <circle cx="32" cy="34" r="16" fill="#FFFDF7" stroke="#2E2118" strokeWidth="2" />
          <circle cx="26" cy="33" r="2" fill="#2E2118" />
          <circle cx="38" cy="33" r="2" fill="#2E2118" />
          <ellipse cx="32" cy="38" rx="3" ry="2" fill="#FF9EBB" />
        </svg>
      );
  }
};

export const DecorativeStickerLayer: React.FC<{
  themeId: string;
  editing: boolean;
}> = ({ themeId, editing }) => {
  const { settings, decorativeStickers, refreshBootstrap } = useMochiStore();
  const [trayOpen, setTrayOpen] = useState(false);

  if (!settings?.visibility.wallpaper.stickers) return null;

  const themeStickers = decorativeStickers.filter(
    (s) => s.theme_id === themeId && s.is_visible,
  );

  const handleAddSticker = async (assetKey: string) => {
    const idx = themeStickers.length % 5;
    await commands.upsertDecorativeSticker({
      id: null,
      theme_id: themeId,
      sticker_asset_key: assetKey,
      pos_x_norm: 0.42 + idx * 0.05,
      pos_y_norm: 0.56 + (idx % 2) * 0.06,
      scale: 1.0,
      rotation_deg: ((idx % 3) - 1) * 8,
      z_index: 18,
      is_visible: true,
    });
    await commands.playUiSfx('sticky_peel');
    await refreshBootstrap();
  };

  return (
    <>
      {themeStickers.map((st) => (
        <StickerItem key={st.id} sticker={st} editing={editing} />
      ))}

      {editing && (
        <div className="fixed bottom-14 right-3 z-40 flex flex-col items-end gap-2">
          {trayOpen && (
            <div className="mochi-widget-surface p-2.5 rounded-2xl flex flex-wrap gap-1.5 max-w-[260px]">
              {STICKER_CATALOG.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => void handleAddSticker(item.key)}
                  className="px-2 py-1 rounded-xl bg-[var(--surface-interactive)] hover:bg-[var(--accent-primary)] hover:text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>{item.emoji}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            data-hitbox-id="wallpaper_sticker_tray_btn"
            onClick={() => setTrayOpen((v) => !v)}
            className="mochi-tactile-btn px-3 py-1.5 rounded-full bg-[var(--accent-secondary)] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Stiker Craft
          </button>
        </div>
      )}
    </>
  );
};

const StickerItem: React.FC<{ sticker: DecorativeSticker; editing: boolean }> = ({
  sticker,
  editing,
}) => {
  const { refreshBootstrap } = useMochiStore();
  const [dragDelta, setDragDelta] = useState({ dx: 0, dy: 0 });
  const startRef = useRef<{ x: number; y: number } | null>(null);

  const onMouseDown = (e: React.MouseEvent) => {
    if (!editing || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    startRef.current = { x: e.clientX, y: e.clientY };

    const onMove = (ev: MouseEvent) => {
      if (!startRef.current) return;
      setDragDelta({
        dx: ev.clientX - startRef.current.x,
        dy: ev.clientY - startRef.current.y,
      });
    };

    const onUp = async (ev: MouseEvent) => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const start = startRef.current;
      startRef.current = null;
      setDragDelta({ dx: 0, dy: 0 });
      if (!start) return;
      const vw = Math.max(320, window.innerWidth);
      const vh = Math.max(240, window.innerHeight);
      const nextX = sticker.pos_x_norm + (ev.clientX - start.x) / vw;
      const nextY = sticker.pos_y_norm + (ev.clientY - start.y) / vh;
      await commands.upsertDecorativeSticker({
        id: sticker.id,
        theme_id: sticker.theme_id,
        sticker_asset_key: sticker.sticker_asset_key,
        pos_x_norm: nextX,
        pos_y_norm: nextY,
        scale: sticker.scale,
        rotation_deg: sticker.rotation_deg,
        z_index: sticker.z_index,
        is_visible: sticker.is_visible,
      });
      await refreshBootstrap();
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div
      data-hitbox-id={`sticker_${sticker.id}`}
      onMouseDown={onMouseDown}
      className={`group fixed select-none ${
        editing ? 'cursor-grab active:cursor-grabbing z-30' : 'pointer-events-none z-[15]'
      }`}
      style={{
        left: `${Math.round(sticker.pos_x_norm * 100)}%`,
        top: `${Math.round(sticker.pos_y_norm * 100)}%`,
        transform: `translate(${dragDelta.dx}px, ${dragDelta.dy}px) rotate(${sticker.rotation_deg}deg) scale(${sticker.scale})`,
      }}
    >
      <StickerArtwork assetKey={sticker.sticker_asset_key} />
      {editing && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center gap-0.5 bg-black/75 text-white rounded-full px-1.5 py-0.5 shadow-md">
          <button
            type="button"
            title="Putar +15°"
            onClick={async (e) => {
              e.stopPropagation();
              await commands.upsertDecorativeSticker({
                id: sticker.id,
                theme_id: sticker.theme_id,
                sticker_asset_key: sticker.sticker_asset_key,
                pos_x_norm: sticker.pos_x_norm,
                pos_y_norm: sticker.pos_y_norm,
                scale: sticker.scale,
                rotation_deg: ((sticker.rotation_deg + 15 + 45) % 90) - 45,
                z_index: sticker.z_index,
                is_visible: true,
              });
              await refreshBootstrap();
            }}
            className="p-0.5 hover:text-amber-300 cursor-pointer"
          >
            <RotateCw className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Ubah Ukuran"
            onClick={async (e) => {
              e.stopPropagation();
              const nextScale = sticker.scale >= 1.5 ? 0.85 : Number((sticker.scale + 0.2).toFixed(2));
              await commands.upsertDecorativeSticker({
                id: sticker.id,
                theme_id: sticker.theme_id,
                sticker_asset_key: sticker.sticker_asset_key,
                pos_x_norm: sticker.pos_x_norm,
                pos_y_norm: sticker.pos_y_norm,
                scale: nextScale,
                rotation_deg: sticker.rotation_deg,
                z_index: sticker.z_index,
                is_visible: true,
              });
              await refreshBootstrap();
            }}
            className="p-0.5 hover:text-sky-300 cursor-pointer"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Hapus Stiker"
            onClick={async (e) => {
              e.stopPropagation();
              await commands.deleteDecorativeSticker(sticker.id);
              await refreshBootstrap();
            }}
            className="p-0.5 hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};
