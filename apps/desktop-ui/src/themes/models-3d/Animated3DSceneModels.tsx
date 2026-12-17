import React, { useState } from 'react';
import { commands } from '../../bindings';
import type { ThemeDef } from '../themeCatalog';

interface Animated3DSceneModelsProps {
  theme: ThemeDef;
  animationsEnabled: boolean;
  calmMode: boolean;
  performanceMode: 'high_60' | 'balanced_30' | 'eco_15' | 'occluded_5' | 'paused_0';
  onModelInteract?: (message: string) => void;
}

type ModelArchetype =
  | 'holo_cube'
  | 'chochin_lantern'
  | 'collectible_orb'
  | 'astrolabe_crystal'
  | 'aero_sphere';

function resolveArchetype(theme: ThemeDef): ModelArchetype {
  if (theme.id === 'kawaii_cat_plant_gamer') return 'holo_cube';
  if (theme.id === 'kawaii_sakura_dragon') return 'collectible_orb';
  if (theme.id === 'kawaii_blue_cats_plants') return 'aero_sphere';
  if (theme.id === 'kawaii_bunnerflies_lavender' || theme.id === 'kawaii_sunny_sofa_room') {
    return 'astrolabe_crystal';
  }
  if (theme.animeUiFamily === 'cyber-holo-system') return 'holo_cube';
  if (theme.animeUiFamily === 'ukiyo-e-scroll') return 'chochin_lantern';
  if (theme.animeUiFamily === 'shonen-manga-pop') return 'collectible_orb';
  if (
    theme.animeUiFamily === 'ghibli-watercolor' ||
    theme.animeUiFamily === 'vintage-analog-noir'
  ) {
    return 'astrolabe_crystal';
  }
  if (theme.category === 'aero_scenic') return 'aero_sphere';
  if (theme.dayPalette.isDark || theme.category === 'minimal_dark') return 'holo_cube';
  return 'astrolabe_crystal';
}

function getModelTooltip(theme: ThemeDef, kind: ModelArchetype): { title: string; reaction: string } {
  if (theme.id === 'kawaii_bunnerflies_lavender') {
    return { title: 'Prisma Kristal Kupu-kupu 3D', reaction: 'Kristal lavender berkilau lembut bersama sayap Bunnerflies ✨' };
  }
  if (theme.id === 'kawaii_sunny_sofa_room') {
    return { title: 'Prisma Emas Ruang Tamu 3D', reaction: 'Pantulan hangat sinar pagi menari di ruang tamu pastel ☀️' };
  }
  if (theme.id === 'kawaii_cat_plant_gamer') {
    return { title: 'Kubus Hati Piksel 3D', reaction: 'Power-Up! Kubus gamer pastel berputar mengisi energi fokus 🎮' };
  }
  if (theme.id === 'kawaii_sakura_dragon') {
    return { title: 'Bola Mutiara Sakura 3D', reaction: 'Bola mutiara naga musim semi menebarkan kelopak sakura 🌸' };
  }
  if (theme.id === 'kawaii_blue_cats_plants') {
    return { title: 'Bola Kaca Porselen 3D', reaction: 'Bola kaca biru sejuk menjaga kejernihan suasana belajar 🫧' };
  }
  if (theme.id === 'anime_kame_island') {
    return { title: 'Bola Bintang 4 3D', reaction: 'Kilau Bola Naga bintang 4 berputar memberi semangat!' };
  }
  if (theme.id === 'anime_pallet_lab') {
    return { title: 'Kapsul Energi 3D', reaction: 'Kapsul lab berputar siap menangkap target hari ini!' };
  }
  if (theme.id === 'anime_grand_line_cabin') {
    return { title: 'Kompas Log Pose 3D', reaction: 'Giroskop Log Pose menunjuk ke tujuan fokusmu!' };
  }
  if (theme.id === 'anime_alchemy_library') {
    return { title: 'Astrolabe Alkemis 3D', reaction: 'Cincin alkimia keemasan berputar selaras!' };
  }
  if (kind === 'holo_cube') {
    return { title: 'Kubus Hologram 3D', reaction: '[SYSTEM] Kubus energi berputar — sinkronisasi fokus aktif!' };
  }
  if (kind === 'chochin_lantern') {
    return { title: 'Lentera 3D Jepang', reaction: 'Cahaya lentera hangat menjaga ketenangan ruang kerja!' };
  }
  if (kind === 'aero_sphere') {
    return { title: 'Bola Kaca Aqua 3D', reaction: 'Gelembung kaca Frutiger Aero berkilau segar!' };
  }
  return { title: 'Kristal Prisma 3D', reaction: 'Prisma 3D memantulkan kilau fokus yang jernih!' };
}

/**
 * Lightweight GPU-accelerated 3D interactive model centerpiece using pure CSS 3D transforms.
 * Automatically pauses animations in Calm Mode, Eco/Paused 0 FPS mode, or reduced motion.
 */
export const Animated3DSceneModels: React.FC<Animated3DSceneModelsProps> = ({
  theme,
  animationsEnabled,
  calmMode,
  performanceMode,
  onModelInteract,
}) => {
  const [bursting, setBursting] = useState(false);

  const kind = resolveArchetype(theme);
  const accent = theme.accentHex || '#38BDF8';
  const isAnimated =
    animationsEnabled &&
    !calmMode &&
    performanceMode !== 'paused_0' &&
    performanceMode !== 'occluded_5';
  const { title, reaction } = getModelTooltip(theme, kind);

  const handleClick = async () => {
    setBursting(true);
    setTimeout(() => setBursting(false), 620);
    onModelInteract?.(reaction);
    if (theme.category === 'anime') {
      await commands.playAnimeCue(theme.id, 'prop_interact');
    } else {
      await commands.playUiSfx('radio_click');
    }
  };

  // Keep center showcase clear: on 3D desk themes place gently higher in upper-center wall zone
  const anchorClass = theme.has3dDeskPlane
    ? 'top-[13%] left-1/2 -translate-x-1/2'
    : theme.category === 'anime' || theme.category === 'kawaii_pastel'
    ? 'bottom-[114px] left-1/2 -translate-x-1/2'
    : 'bottom-[68px] left-1/2 -translate-x-1/2';

  return (
    <div className="pointer-events-none fixed inset-0 z-[13] overflow-hidden select-none">
      <div
        className={`absolute ${anchorClass} pointer-events-auto flex flex-col items-center`}
        style={{ perspective: '680px' }}
      >
        <button
          type="button"
          data-hitbox-id={`scene_3d_${theme.id}`}
          onClick={() => void handleClick()}
          title={`${title} — Klik untuk animasi & efek suara`}
          className={`group relative w-20 h-20 flex items-center justify-center cursor-pointer transition-transform duration-500 ${
            bursting ? 'scale-125' : 'hover:scale-110'
          } ${isAnimated ? 'nova-3d-float' : ''}`}
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Ground reflection halo */}
          <div
            className="pointer-events-none absolute -bottom-2 w-14 h-3 rounded-full blur-md opacity-55"
            style={{ background: accent }}
          />

          {/* 1. HOLOGRAPHIC SYSTEM CUBE + ORBITAL RING */}
          {kind === 'holo_cube' && (
            <div className="relative w-12 h-12 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
              <div
                className={`absolute -inset-4 rounded-full border-2 ${isAnimated ? 'nova-3d-orbit' : ''}`}
                style={{
                  borderColor: `${accent}AA`,
                  boxShadow: `0 0 12px ${accent}66`,
                }}
              />
              <div
                className={`relative w-10 h-10 transition-transform duration-500 ${
                  isAnimated ? 'nova-3d-spin-y' : ''
                }`}
                style={{
                  transformStyle: 'preserve-3d',
                  transform: bursting ? 'rotateX(22deg) rotateY(225deg)' : undefined,
                }}
              >
                {(theme.id === 'kawaii_cat_plant_gamer'
                  ? [
                      { tf: 'translateZ(20px)', label: '♥' },
                      { tf: 'rotateY(180deg) translateZ(20px)', label: '★' },
                      { tf: 'rotateY(90deg) translateZ(20px)', label: '🐾' },
                      { tf: 'rotateY(-90deg) translateZ(20px)', label: '🌱' },
                      { tf: 'rotateX(90deg) translateZ(20px)', label: '✦' },
                      { tf: 'rotateX(-90deg) translateZ(20px)', label: '' },
                    ]
                  : [
                      { tf: 'translateZ(20px)', label: '◈' },
                      { tf: 'rotateY(180deg) translateZ(20px)', label: 'SYS' },
                      { tf: 'rotateY(90deg) translateZ(20px)', label: '⚡' },
                      { tf: 'rotateY(-90deg) translateZ(20px)', label: '◆' },
                      { tf: 'rotateX(90deg) translateZ(20px)', label: '✦' },
                      { tf: 'rotateX(-90deg) translateZ(20px)', label: '' },
                    ]
                ).map((f, idx) => (
                  <div
                    key={idx}
                    className={`absolute inset-0 rounded-lg border flex items-center justify-center text-[10px] font-mono font-black backdrop-blur-xs ${
                      theme.id === 'kawaii_cat_plant_gamer' ? 'text-rose-700' : 'text-white'
                    }`}
                    style={{
                      transform: f.tf,
                      background:
                        theme.id === 'kawaii_cat_plant_gamer'
                          ? 'linear-gradient(145deg, rgba(255, 241, 242, 0.92), rgba(253, 224, 234, 0.88))'
                          : `color-mix(in srgb, ${accent} 24%, rgba(12, 16, 30, 0.72))`,
                      borderColor: `${accent}CC`,
                      boxShadow: `inset 0 0 10px ${accent}55`,
                    }}
                  >
                    {f.label}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. ROTATING 3D JAPANESE CHOCHIN PAPER LANTERN */}
          {kind === 'chochin_lantern' && (
            <div
              className={`relative w-10 h-14 flex items-center justify-center ${
                isAnimated ? 'nova-3d-lantern-sway' : ''
              }`}
              style={{ transformStyle: 'preserve-3d' }}
            >
              {/* Brass cap & tassel */}
              <div className="absolute -top-1.5 w-6 h-2 rounded-sm bg-amber-950 border border-amber-500/60" />
              <div className="relative w-9 h-12" style={{ transformStyle: 'preserve-3d' }}>
                {[0, 90, 180, 270].map((deg) => (
                  <div
                    key={deg}
                    className="absolute inset-0 rounded-xl border border-amber-200/70 flex items-center justify-center text-xs font-bold text-amber-950"
                    style={{
                      transform: `rotateY(${deg}deg) translateZ(18px)`,
                      background: `radial-gradient(circle at 50% 45%, #FEF3C7 0%, ${accent} 85%)`,
                      boxShadow: `inset 0 -3px 6px rgba(120,30,10,0.35), 0 0 14px ${accent}77`,
                    }}
                  >
                    福
                  </div>
                ))}
              </div>
              <div className="absolute -bottom-1.5 w-6 h-2 rounded-sm bg-amber-950 border border-amber-500/60" />
            </div>
          )}

          {/* 3. ROTATING 3D COLLECTIBLE ORB (Dragon Ball / Capsule / Log Pose / Gyro) */}
          {kind === 'collectible_orb' && (
            <div className="relative w-14 h-14 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
              <div
                className={`absolute -inset-1 rounded-full border-2 border-dashed ${
                  isAnimated ? 'nova-3d-orbit' : ''
                }`}
                style={{ borderColor: `${accent}AA` }}
              />
              <div
                className={`relative w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-xl ${
                  isAnimated ? 'nova-3d-spin-y' : ''
                }`}
                style={{
                  borderColor: 'rgba(255,255,255,0.75)',
                  background:
                    theme.id === 'anime_pallet_lab'
                      ? 'linear-gradient(180deg, #EF4444 0%, #EF4444 46%, #0F172A 46%, #0F172A 54%, #FFFFFF 54%, #FFFFFF 100%)'
                      : theme.id === 'anime_kame_island'
                      ? 'radial-gradient(circle at 34% 30%, #FEF08A 0%, #F59E0B 52%, #B45309 100%)'
                      : `radial-gradient(circle at 34% 30%, #FFFFFF 0%, ${accent} 58%, #0F172A 100%)`,
                  boxShadow: `0 0 18px ${accent}66, inset -4px -5px 10px rgba(0,0,0,0.35)`,
                }}
              >
                {theme.id === 'anime_kame_island' ? (
                  <span className="text-[11px] font-black text-red-600 drop-shadow">★★★★</span>
                ) : theme.id === 'anime_pallet_lab' ? (
                  <span className="w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-900 shadow" />
                ) : (
                  <span className="w-3 h-3 rounded-full bg-white/80 blur-[0.5px]" />
                )}
              </div>
            </div>
          )}

          {/* 4. ROTATING 3D GOLDEN ASTROLABE / SPIRIT CRYSTAL */}
          {kind === 'astrolabe_crystal' && (
            <div className="relative w-14 h-14 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
              <div
                className={`absolute inset-0 rounded-full border-2 ${isAnimated ? 'nova-3d-orbit' : ''}`}
                style={{
                  borderColor: `${accent}BB`,
                  boxShadow: `0 0 12px ${accent}55`,
                }}
              />
              <div
                className={`relative w-8 h-11 ${isAnimated ? 'nova-3d-spin-y' : ''}`}
                style={{ transformStyle: 'preserve-3d' }}
              >
                {[0, 90, 180, 270].map((deg) => (
                  <div
                    key={deg}
                    className="absolute inset-0 rounded-md border border-white/70"
                    style={{
                      transform: `rotateY(${deg}deg) translateZ(14px) skewY(-8deg)`,
                      background: `linear-gradient(155deg, rgba(255,255,255,0.85) 0%, ${accent}CC 65%, rgba(15,23,42,0.45) 100%)`,
                      boxShadow: `inset 0 0 8px rgba(255,255,255,0.6), 0 0 10px ${accent}55`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* 5. FRUTIGER AERO 3D GLOSSY AQUA SPHERE */}
          {kind === 'aero_sphere' && (
            <div className="relative w-14 h-14 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
              <div
                className={`absolute -inset-1 rounded-full border ${isAnimated ? 'nova-3d-orbit' : ''}`}
                style={{ borderColor: 'rgba(255,255,255,0.8)' }}
              />
              <div
                className="relative w-12 h-12 rounded-full border border-white/85 overflow-hidden shadow-xl"
                style={{
                  background:
                    'radial-gradient(circle at 32% 28%, #FFFFFF 0%, #BAE6FD 24%, #0EA5E9 70%, #0369A1 100%)',
                  boxShadow: '0 8px 20px rgba(2,132,199,0.45), inset 0 -6px 10px rgba(255,255,255,0.45)',
                }}
              >
                <div className="absolute top-1.5 left-2.5 w-5 h-2.5 rounded-full bg-white/75 -rotate-12" />
              </div>
            </div>
          )}
        </button>
      </div>
    </div>
  );
};
