import React, { useState } from 'react';
import { commands } from '../../bindings';
import { PegboardWallSurface } from '../../engine/pegboard/PegboardWallSurface';
import type { ThemeDef } from '../themeCatalog';
import { KawaiiRoomIllustration } from './KawaiiRoomIllustrations';
import { V7StudioRoomIllustration } from './V7StudioRoomIllustrations';

const V7_CATEGORIES = new Set([
  'pegboard_wall',
  'pegboard_3d_desk',
  'kawaii_pastel',
  'modular_shelf',
  'craft_pixel',
  'aero_scenic',
  'editorial_bento',
]);

export function isV7Theme(theme: ThemeDef): boolean {
  return Boolean(theme.category && V7_CATEGORIES.has(theme.category));
}

function hex(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

export const V7RoomScenes: React.FC<{
  theme: ThemeDef;
  animationsEnabled: boolean;
  paused: boolean;
  onOpenStudio?: () => void;
}> = ({ theme, animationsEnabled, paused, onOpenStudio }) => {
  const [pondVariant, setPondVariant] = useState<'moss' | 'pastel'>('moss');
  const [impastoVariant, setImpastoVariant] = useState<'snowy' | 'valley'>('snowy');
  const [propPop, setPropPop] = useState(false);
  const [kallaxLampOn, setKallaxLampOn] = useState(true);
  const [vinylSpinning, setVinylSpinning] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  if (theme.category === 'pegboard_wall' || theme.category === 'pegboard_3d_desk') {
    return <PegboardWallSurface theme={theme} onOpenStudio={onOpenStudio} />;
  }

  const p = theme.dayPalette;
  const skyTop = hex(p.skyTop);
  const skyBottom = hex(p.skyBottom);
  const desk = hex(p.deskColor);
  const trim = hex(p.deskTrim);
  const anim = animationsEnabled && !paused;

  const fireReaction = (sfx: string, msg: string) => {
    setPropPop(true);
    setTimeout(() => setPropPop(false), 420);
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
    void commands.playDragSfx(sfx);
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[4] overflow-hidden select-none"
      style={{
        background: `linear-gradient(180deg, ${skyTop} 0%, ${skyBottom} 76%, ${desk} 100%)`,
      }}
    >
      {/* Kawaii & Studio Room Illustrations — full-bleed unique architectural artwork per theme */}
      {theme.category === 'kawaii_pastel' ? (
        <div
          className="absolute inset-0 w-full h-full"
          style={{ transform: 'scale(1.012)' }}
        >
          <KawaiiRoomIllustration
            theme={theme}
            vinylSpinning={vinylSpinning}
            anim={anim}
          />
        </div>
      ) : (
        <div
          className="absolute inset-0 w-full h-full"
          style={{ transform: 'scale(1.01)' }}
        >
          <V7StudioRoomIllustration
            theme={theme}
            kallaxLampOn={kallaxLampOn}
            pondVariant={pondVariant}
            impastoVariant={impastoVariant}
          />
        </div>
      )}

      {/* Interactive Theme Center Prop Pill (Zero Overlap along Bottom Center) */}
      <div className="pointer-events-auto fixed left-1/2 bottom-[62px] -translate-x-1/2 z-[14] flex flex-col items-center gap-2">
        {toast && (
          <div
            className="px-3 py-1 rounded-full text-[11px] font-bold shadow-lg border backdrop-blur-md"
            style={{
              background: 'var(--surface-widget-elevated, rgba(24,24,32,0.88))',
              borderColor: `${theme.accentHex}66`,
              color: 'var(--text-primary)',
            }}
          >
            {toast}
          </div>
        )}

        <div className="flex items-center gap-2">
          {theme.id === 'craft_pond_bottle_terrarium' && (
            <button
              type="button"
              onClick={() => {
                const next = pondVariant === 'moss' ? 'pastel' : 'moss';
                setPondVariant(next);
                fireReaction('aero_bubble_pop', next === 'moss' ? 'Mode Terarium Lumut Sage 🌿' : 'Mode Kolam Pastel Bunga 🌸');
              }}
              className="px-3 py-1.5 rounded-2xl border shadow-md backdrop-blur-md text-[11px] font-bold cursor-pointer hover:scale-105 transition-transform"
              style={{
                background: 'var(--surface-widget, rgba(255,255,255,0.86))',
                borderColor: `${theme.accentHex}55`,
              }}
            >
              🫧 Varian: {pondVariant === 'moss' ? 'Terarium Lumut' : 'Kolam Pastel'}
            </button>
          )}

          {theme.id === 'scenic_impasto_winter_valley' && (
            <button
              type="button"
              onClick={() => {
                const next = impastoVariant === 'snowy' ? 'valley' : 'snowy';
                setImpastoVariant(next);
                fireReaction('swiss_tap_lock', next === 'snowy' ? 'Kanvas Pinus Bersalju ❄️' : 'Kanvas Lembah Senja 🌄');
              }}
              className="px-3 py-1.5 rounded-2xl border shadow-md backdrop-blur-md text-[11px] font-bold cursor-pointer hover:scale-105 transition-transform"
              style={{
                background: 'var(--surface-widget, rgba(255,255,255,0.86))',
                borderColor: `${theme.accentHex}55`,
              }}
            >
              🎨 Karya: {impastoVariant === 'snowy' ? 'Pinus Salju' : 'Lembah Senja'}
            </button>
          )}

          {theme.id === 'shelf_kallax_botanical' && (
            <button
              type="button"
              onClick={() => {
                setKallaxLampOn((v) => !v);
                fireReaction('desk_lamp_click', !kallaxLampOn ? 'Lampu Rak Menyala 💡' : 'Lampu Rak Redup');
              }}
              className="px-3 py-1.5 rounded-2xl border shadow-md backdrop-blur-md text-[11px] font-bold cursor-pointer hover:scale-105 transition-transform"
              style={{
                background: 'var(--surface-widget, rgba(255,255,255,0.86))',
                borderColor: `${theme.accentHex}55`,
              }}
            >
              💡 {kallaxLampOn ? 'Matikan Lampu Rak' : 'Nyalakan Lampu Rak'}
            </button>
          )}

          {theme.id === 'aero_aqua_globe_3d' && (
            <button
              type="button"
              onClick={() => fireReaction('aero_bubble_pop', 'Bloop! Gelembung Aqua Globe 3D naik segar 🫧')}
              className={`px-3 py-1.5 rounded-2xl border shadow-md backdrop-blur-md text-[11px] font-bold cursor-pointer transition-transform ${
                propPop ? 'scale-110' : 'hover:scale-105'
              }`}
              style={{
                background: 'var(--surface-widget, rgba(220,248,255,0.88))',
                borderColor: 'rgba(255,255,255,0.9)',
                color: '#093452',
              }}
            >
              🐠 Klik Aqua Globe 3D
            </button>
          )}

          {theme.id === 'kawaii_bunnerflies_lavender' && (
            <button
              type="button"
              onClick={() => fireReaction('sparkle_chime_soft', 'Kepakan sayap kupu-kupu menebarkan kilau bintang ✨')}
              className={`px-3.5 py-1.5 rounded-2xl border shadow-lg backdrop-blur-md text-[11px] font-bold cursor-pointer transition-transform ${
                propPop ? 'scale-110' : 'hover:scale-105'
              }`}
              style={{
                background: 'var(--surface-widget-elevated, #FFFFFF)',
                borderColor: '#EC4899',
                color: 'var(--text-primary, #2D1822)',
              }}
            >
              🦋 Sentuh Sayap Bunnerflies
            </button>
          )}

          {theme.id === 'kawaii_sunny_sofa_room' && (
            <button
              type="button"
              onClick={() => {
                setVinylSpinning((v) => !v);
                fireReaction(
                  'radio_click',
                  !vinylSpinning
                    ? 'Piringan hitam kembali berputar hangat di ruang tamu 🎶'
                    : 'Piringan hitam dijeda — nikmati suara kicau taman 🌿',
                );
              }}
              className={`px-3.5 py-1.5 rounded-2xl border shadow-lg backdrop-blur-md text-[11px] font-bold cursor-pointer transition-transform ${
                propPop ? 'scale-110' : 'hover:scale-105'
              }`}
              style={{
                background: 'var(--surface-widget-elevated, #FFFFFF)',
                borderColor: '#65A30D',
                color: 'var(--text-primary, #1C1714)',
              }}
            >
              📀 {vinylSpinning ? 'Jeda Vinyl Ruang Tamu' : 'Putar Vinyl Ruang Tamu'}
            </button>
          )}

          {theme.id === 'kawaii_cat_plant_gamer' && (
            <button
              type="button"
              onClick={() => fireReaction('mechanical_key', 'Meow! Gamepad pastel menyala — siap tuntaskan quest hari ini! 🎮')}
              className={`px-3.5 py-1.5 rounded-2xl border shadow-lg backdrop-blur-md text-[11px] font-bold cursor-pointer transition-transform ${
                propPop ? 'scale-110' : 'hover:scale-105'
              }`}
              style={{
                background: 'var(--surface-widget-elevated, #FFFFFF)',
                borderColor: '#F43F5E',
                color: 'var(--text-primary, #1C1714)',
              }}
            >
              🎮 Klik Gamepad &amp; Kucing
            </button>
          )}

          {theme.id === 'kawaii_sakura_dragon' && (
            <button
              type="button"
              onClick={() => fireReaction('sparkle_chime_soft', 'Hembusan angin naga Sakura membawa kelopak keberuntungan 🌸')}
              className={`px-3.5 py-1.5 rounded-2xl border shadow-lg backdrop-blur-md text-[11px] font-bold cursor-pointer transition-transform ${
                propPop ? 'scale-110' : 'hover:scale-105'
              }`}
              style={{
                background: 'var(--surface-widget-elevated, #FFFFFF)',
                borderColor: '#F472B6',
                color: 'var(--text-primary, #1C1714)',
              }}
            >
              🐉 Tiup Angin Kelopak Sakura
            </button>
          )}

          {theme.id === 'kawaii_blue_cats_plants' && (
            <button
              type="button"
              onClick={() => fireReaction('water_bloop_8bit', 'Segar! Tanaman gantung tersiram & kucing jendela mendengkur 🪴')}
              className={`px-3.5 py-1.5 rounded-2xl border shadow-lg backdrop-blur-md text-[11px] font-bold cursor-pointer transition-transform ${
                propPop ? 'scale-110' : 'hover:scale-105'
              }`}
              style={{
                background: 'var(--surface-widget-elevated, #FFFFFF)',
                borderColor: '#2563EB',
                color: 'var(--text-primary, #0F2342)',
              }}
            >
              🪴 Siram Tanaman &amp; Sapa Kucing
            </button>
          )}

          {theme.id === 'craft_ducky_frog_pixel_pond' && (
            <button
              type="button"
              onClick={() => fireReaction('water_bloop_8bit', 'Kwek! Kropok! Katak & bebek melompat di kolam 16-bit!')}
              className={`px-3 py-1.5 rounded-2xl border shadow-md backdrop-blur-md text-[11px] font-bold cursor-pointer transition-transform ${
                propPop ? 'scale-110' : 'hover:scale-105'
              }`}
              style={{
                background: 'var(--surface-widget, rgba(255,252,235,0.92))',
                borderColor: '#16A34A',
              }}
            >
              🐸 Sentuh Kolam Piksel
            </button>
          )}
        </div>
      </div>

      {anim && (
        <div
          className="absolute left-1/2 bottom-12 -translate-x-1/2 w-[360px] h-14 rounded-full opacity-20 blur-2xl"
          style={{ background: theme.accentHex }}
        />
      )}

      {/* 44px Grounding Desk Ledge */}
      <div
        className="absolute inset-x-0 bottom-0 h-11 border-t-2"
        style={{
          background: `linear-gradient(180deg, ${trim} 0%, ${desk} 100%)`,
          borderColor: `${theme.accentHex}66`,
        }}
      />
    </div>
  );
};
