import React, { useState } from 'react';
import { commands } from '../../bindings';
import { PegboardWallSurface } from '../../engine/pegboard/PegboardWallSurface';
import type { ThemeDef } from '../themeCatalog';
import { KawaiiRoomIllustration } from './KawaiiRoomIllustrations';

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
      {/* Subtle Gingham Check Background on Felt & Pixel Pond Themes */}
      {(theme.id === 'craft_handmade_felt_world' || theme.id === 'craft_ducky_frog_pixel_pond') && (
        <div
          className="absolute inset-0 opacity-22"
          style={{
            backgroundImage:
              theme.id === 'craft_ducky_frog_pixel_pond'
                ? 'linear-gradient(90deg, rgba(245,158,11,0.35) 50%, transparent 50%), linear-gradient(rgba(245,158,11,0.35) 50%, transparent 50%)'
                : 'linear-gradient(90deg, rgba(96,165,250,0.35) 50%, transparent 50%), linear-gradient(rgba(96,165,250,0.35) 50%, transparent 50%)',
            backgroundSize: '28px 28px',
          }}
        />
      )}

      {/* Kawaii & Pastel Rooms — 5 bespoke full-bleed architectural room illustrations */}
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
        /* Center Illustrated World SVG for Shelf, Felt, Pixel Pond & Frutiger Aero */
        <svg
          viewBox="0 0 800 460"
          preserveAspectRatio="xMidYMid meet"
          className="hidden md:block absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[min(680px,60vw)] h-[min(410px,56vh)] opacity-92"
        >
        {theme.id === 'aero_aqua_globe_3d' && (
          <g>
            {/* Sunny Hills + Glossy Frutiger Aero Glass Aquarium Orb */}
            <path d="M80 370 Q280 270 460 325 T740 315 V420 H80Z" fill="#4ADE80" opacity="0.82" />
            <ellipse cx="400" cy="345" rx="135" ry="20" fill="rgba(2,132,199,0.28)" />
            <circle cx="400" cy="210" r="128" fill="url(#aquaOrbGrad)" stroke="#FFFFFF" strokeWidth="4" />
            <defs>
              <radialGradient id="aquaOrbGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                <stop offset="38%" stopColor="#7DD3FC" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#0284C7" stopOpacity="0.86" />
              </radialGradient>
            </defs>
            <ellipse cx="362" cy="148" rx="48" ry="22" transform="rotate(-18 362 148)" fill="#FFFFFF" opacity="0.65" />
            {/* Goldfish inside orb */}
            <ellipse cx="395" cy="224" rx="22" ry="12" fill="#F97316" />
            <polygon points="415,224 434,212 434,236" fill="#FB923C" />
            <circle cx="383" cy="221" r="2.5" fill="#1E293B" />
            <circle cx="348" cy="186" r="7" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.8" />
            <circle cx="436" cy="168" r="5" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
          </g>
        )}

        {theme.id === 'craft_handmade_felt_world' && (
          <g>
            {/* Fluffy Clouds + Stitched Felt Rolling Hills & Cottages */}
            <path d="M120 350 Q270 250 420 315 T700 290 V420 H120Z" fill="#4ADE80" stroke="#FFFBEB" strokeWidth="4" strokeDasharray="10 6" />
            <rect x="330" y="216" width="140" height="106" rx="14" fill="#FDE68A" stroke="#92400E" strokeWidth="3.5" strokeDasharray="9 5" />
            <path d="M312 224 L400 156 L488 224Z" fill="#E11D48" stroke="#FFFBEB" strokeWidth="3.5" strokeDasharray="8 5" />
            <rect x="382" y="260" width="36" height="62" rx="12" fill="#9A3412" />
            <ellipse cx="220" cy="126" rx="48" ry="26" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="3" strokeDasharray="7 5" />
            <ellipse cx="560" cy="112" rx="54" ry="28" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="3" strokeDasharray="7 5" />
          </g>
        )}

        {theme.id === 'craft_ducky_frog_pixel_pond' && (
          <g>
            {/* Crisp 16-bit Pixel Lily Pond + Frog & Ducky */}
            <rect x="170" y="120" width="460" height="240" rx="22" fill="#38BDF8" stroke="#F59E0B" strokeWidth="10" />
            <rect x="240" y="176" width="84" height="48" rx="8" fill="#16A34A" />
            <rect x="440" y="236" width="96" height="52" rx="8" fill="#22C55E" />
            {/* Cute Frog */}
            <rect x="264" y="156" width="36" height="28" rx="6" fill="#4ADE80" stroke="#14532D" strokeWidth="2" />
            <circle cx="272" cy="154" r="5" fill="#FFFFFF" />
            <circle cx="292" cy="154" r="5" fill="#FFFFFF" />
            {/* Cute Ducky */}
            <rect x="470" y="206" width="36" height="26" rx="6" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
            <rect x="502" y="214" width="12" height="8" rx="2" fill="#F97316" />
          </g>
        )}

        {theme.id === 'shelf_kallax_botanical' && (
          <g>
            {/* Stepped Wooden Kallax Cube Shelf */}
            <rect x="210" y="90" width="380" height="270" rx="8" fill="#B07D4F" stroke="#784E28" strokeWidth="6" />
            <rect x="230" y="110" width="105" height="105" fill="#F5EBE0" />
            <rect x="348" y="110" width="105" height="105" fill="#F5EBE0" />
            <rect x="466" y="110" width="105" height="105" fill="#F5EBE0" />
            <rect x="230" y="230" width="164" height="110" fill="#F5EBE0" />
            <rect x="406" y="230" width="165" height="110" fill="#F5EBE0" />
            <ellipse cx="282" cy="176" rx="24" ry="28" fill="#2D6A4F" />
            <rect x="268" y="185" width="28" height="22" rx="3" fill="#E07A5F" />
            <circle cx="518" cy="166" r="24" fill="#A7F3D0" stroke="#059669" strokeWidth="2" />
            {kallaxLampOn && <circle cx="400" cy="70" r="65" fill="#FDE68A" opacity="0.28" />}
          </g>
        )}

        {![
          'aero_aqua_globe_3d',
          'craft_handmade_felt_world',
          'craft_ducky_frog_pixel_pond',
          'shelf_kallax_botanical',
        ].includes(theme.id) && (
            <g>
              {/* Crisp Framed Window / Gallery Canvas for remaining shelf/scenic/bento rooms */}
              <rect
                x="190"
                y="78"
                width="420"
                height="252"
                rx="20"
                fill={
                  theme.id === 'craft_pond_bottle_terrarium' && pondVariant === 'pastel'
                    ? '#E0F2FE'
                    : theme.id === 'scenic_impasto_winter_valley' && impastoVariant === 'valley'
                    ? '#FDE68A'
                    : skyBottom
                }
                fillOpacity="0.62"
                stroke={trim}
                strokeWidth="8"
              />
              <circle cx="465" cy="155" r="34" fill={theme.accentHex} opacity="0.72" />
              <path d="M210 318 Q340 245 450 286 T595 274 V324 H210Z" fill={hex(p.midLayer)} opacity="0.8" />
            </g>
          )}
        </svg>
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
