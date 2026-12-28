import React from 'react';
import type {
  PetAuraId,
  PetHeadwearId,
  PetNeckwearId,
  PetSpeciesId,
  ResolvedPetColors,
} from './petCustomization';

export type StudioPetState =
  | 'walk'
  | 'trot'
  | 'zoomies'
  | 'idle'
  | 'sit'
  | 'groom'
  | 'stretch'
  | 'loaf'
  | 'sleep'
  | 'pounce'
  | 'yawn'
  | 'play_ball'
  | 'chase_butterfly'
  | 'sniff'
  | 'celebrate';

interface StudioVectorPetSvgProps {
  speciesId: PetSpeciesId;
  colors: ResolvedPetColors;
  headwear: PetHeadwearId;
  neckwear: PetNeckwearId;
  aura: PetAuraId;
  state: StudioPetState;
  phase: number;
  blinking?: boolean;
  lookOffset?: { x: number; y: number };
  className?: string;
}

/**
 * High-craft articulated SVG illustration (`viewBox="0 0 96 96"`) for all 16
 * customizable companion species (cats, dogs, mammals, birds, axolotl & mini dragon),
 * accessories, vector auras, and 15 lifelike animation states & interactive props.
 */
export const StudioVectorPetSvg: React.FC<StudioVectorPetSvgProps> = ({
  speciesId,
  colors,
  headwear,
  neckwear,
  aura,
  state,
  phase,
  blinking = false,
  lookOffset = { x: 0, y: 0 },
  className = '',
}) => {
  const isCat =
    speciesId === 'mochi_cat' ||
    speciesId === 'ginger_tabby' ||
    speciesId === 'calico_cat' ||
    speciesId === 'midnight_void' ||
    speciesId === 'siamese_cat';
  const isAvian =
    speciesId === 'snow_owl' || speciesId === 'penguin_chick' || speciesId === 'golden_duck';
  const isAxolotl = speciesId === 'axolotl';
  const isDragon = speciesId === 'baby_dragon';
  const isCorgi = speciesId === 'corgi_pup';

  const sleeping = state === 'sleep';
  const loafing = state === 'loaf';
  const stretching = state === 'stretch';
  const pouncing = state === 'pounce';
  const yawning = state === 'yawn';
  const sniffing = state === 'sniff';
  const playingBall = state === 'play_ball';
  const chasingButterfly = state === 'chase_butterfly';
  const zoomies = state === 'zoomies';
  const sitting = state === 'sit' || state === 'groom' || yawning || playingBall;
  const celebrating = state === 'celebrate';
  const trotting = state === 'trot' || zoomies;
  const walking = state === 'walk' || trotting;

  const walkFreq = zoomies ? 9.5 : trotting ? 6.4 : 4.2;
  const breath = Math.sin(phase * (sleeping ? 1.0 : 1.45)) * (sleeping || loafing ? 1.45 : 1.0);
  const walkBob = walking
    ? Math.abs(Math.sin(phase * walkFreq)) * (zoomies ? -6.5 : trotting ? -4.8 : -3.2)
    : 0;
  const chaseHop = chasingButterfly ? Math.abs(Math.sin(phase * 5.2)) * -7.5 : 0;
  const pounceHop = pouncing ? Math.sin(Math.max(0, Math.sin(phase * 3.6)) * Math.PI) * -11.5 : 0;
  const celebJump = celebrating ? Math.abs(Math.sin(phase * 6.5)) * -10.5 : 0;
  const flutterLift =
    (speciesId === 'snow_owl' || isDragon) && walking
      ? Math.sin(phase * walkFreq) * -4.5 - 3
      : 0;
  const bodyY = walkBob + celebJump + pounceHop + chaseHop + flutterLift;

  const bodyTilt = zoomies
    ? 6.5
    : pouncing
    ? -8
    : stretching
    ? 9
    : sniffing
    ? 5
    : trotting
    ? Math.sin(phase * walkFreq) * 2.8
    : isAvian && walking
    ? Math.sin(phase * walkFreq) * 5.5
    : 0;

  const tailSwing = sleeping
    ? Math.sin(phase * 0.9) * 3.2
    : stretching
    ? Math.sin(phase * 3.4) * 11
    : Math.sin(phase * (zoomies ? 10 : celebrating ? 7.4 : trotting ? 5.6 : walking ? 4.3 : 2.1)) *
      (zoomies ? 15 : celebrating ? 13 : trotting ? 11 : 8);

  const strideAmp = zoomies ? 9.0 : trotting ? 7.2 : 5.4;
  const strideA = walking ? Math.sin(phase * walkFreq) * strideAmp : 0;
  const strideB = walking ? -Math.sin(phase * walkFreq) * strideAmp : 0;
  const wingFlap = Math.sin(phase * (walking || pouncing || celebrating || chasingButterfly ? 9.0 : 2.6)) *
    (walking || pouncing || celebrating || chasingButterfly ? 24 : 5);
  const earTwitch = Math.sin(phase * 2.1) > 0.9 ? -5.5 : 0;
  const groomPaw = state === 'groom' ? Math.sin(phase * 5.8) * 4.5 : 0;
  const ballPaw = playingBall ? Math.sin(phase * 6.5) * 6 : 0;
  const gillSway = Math.sin(phase * 2.8) * 3.5;

  const lx = chasingButterfly
    ? 1.8
    : sniffing
    ? 1.4
    : playingBall
    ? 1.9
    : Math.max(-2.2, Math.min(2.2, lookOffset.x * 2.2));
  const ly = chasingButterfly
    ? -1.9
    : sniffing
    ? 1.8
    : playingBall
    ? 1.4
    : Math.max(-1.6, Math.min(1.6, lookOffset.y * 1.6));

  const gradId = `petGrad-${speciesId}`;
  const headCenter = sleeping
    ? { x: 56, y: 58 }
    : loafing
    ? { x: 54, y: 51 }
    : stretching
    ? { x: 64, y: 54 }
    : sniffing
    ? { x: 61, y: 54 + Math.sin(phase * 8) * 1.2 }
    : yawning
    ? { x: 51, y: 35 }
    : sitting
    ? { x: 51, y: 38 }
    : { x: 57, y: 40 };

  const renderHeadwear = () => (
    <>
      {headwear === 'round_glasses' && (
        <g stroke="#B45309" strokeWidth="1.8" fill="rgba(255,255,255,0.22)">
          <circle cx="-3.5" cy="0.5" r="5.6" />
          <circle cx="10.2" cy="0.5" r="5.6" />
          <line x1="2.1" y1="0.5" x2="4.6" y2="0.5" />
        </g>
      )}
      {headwear === 'headphones' && (
        <g>
          <path d="M-19 -2 C-19 -24 19 -24 19 -2" stroke={colors.accessoryAccent} strokeWidth="4.2" fill="none" strokeLinecap="round" />
          <rect x="-22" y="-5" width="7" height="12" rx="3.5" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.6" />
          <rect x="15" y="-5" width="7" height="12" rx="3.5" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.6" />
        </g>
      )}
      {headwear === 'beret' && (
        <g transform="translate(-1 -14) rotate(-8)">
          <ellipse cx="0" cy="0" rx="14.5" ry="6" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.8" />
          <circle cx="0" cy="-6" r="2.1" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.5" />
        </g>
      )}
      {headwear === 'wizard_hat' && (
        <g transform="translate(0 -12) rotate(-6)">
          <ellipse cx="0" cy="1" rx="18" ry="4.6" fill="#4C1D95" stroke={colors.outline} strokeWidth="1.8" />
          <path d="M-10 0 L-2 -20 L10 0 Z" fill="#5B21B6" stroke={colors.outline} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M-8 -3 L8 -3" stroke="#FACC15" strokeWidth="2.4" />
        </g>
      )}
      {headwear === 'leaf_sprout' && (
        <g transform="translate(0 -15)">
          <path d="M0 2 C0 -5 1 -8 1 -10" stroke="#15803D" strokeWidth="2" strokeLinecap="round" fill="none" />
          <ellipse cx="-4.5" cy="-9" rx="5.2" ry="2.8" transform="rotate(-24 -4.5 -9)" fill="#4ADE80" stroke="#166534" strokeWidth="1.2" />
          <ellipse cx="5.5" cy="-8" rx="4.6" ry="2.5" transform="rotate(22 5.5 -8)" fill="#22C55E" stroke="#166534" strokeWidth="1.2" />
        </g>
      )}
      {headwear === 'yuzu_citrus' && (
        <g transform="translate(0 -16)">
          <ellipse cx="0" cy="-2" rx="6.8" ry="5.5" fill="#FB923C" stroke="#9A3412" strokeWidth="1.5" />
          <ellipse cx="4.5" cy="-7" rx="3.4" ry="1.8" transform="rotate(-18 4.5 -7)" fill="#4ADE80" stroke="#166534" strokeWidth="1" />
        </g>
      )}
      {headwear === 'mini_crown' && (
        <g transform="translate(0 -16) rotate(-5)">
          <path d="M-9 2 L-10 -8 L-4 -3 L0 -10 L4 -3 L10 -8 L9 2 Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="0" cy="-4.5" r="1.4" fill="#EF4444" />
        </g>
      )}
    </>
  );

  const renderEyes = (eyeL = -3.5, eyeR = 10.2, eyeY = 0.5) =>
    sleeping || blinking ? (
      <g stroke={colors.outline} strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d={`M${eyeL - 3.5} ${eyeY + 0.5} Q${eyeL} ${eyeY + 3.7} ${eyeL + 3.5} ${eyeY + 0.5}`} />
        <path d={`M${eyeR - 3.7} ${eyeY + 0.5} Q${eyeR - 0.2} ${eyeY + 3.7} ${eyeR + 3.3} ${eyeY + 0.5}`} />
      </g>
    ) : yawning || celebrating ? (
      <g stroke={colors.outline} strokeWidth="2.3" strokeLinecap="round" fill="none">
        <path d={`M${eyeL - 4} ${eyeY + 1.5} Q${eyeL} ${eyeY - 4} ${eyeL + 4} ${eyeY + 1.5}`} />
        <path d={`M${eyeR - 4.2} ${eyeY + 1.5} Q${eyeR - 0.2} ${eyeY - 4} ${eyeR + 3.8} ${eyeY + 1.5}`} />
      </g>
    ) : (
      <g>
        <circle cx={eyeL + lx} cy={eyeY + ly} r="3.4" fill={colors.eye} />
        <circle cx={eyeR + lx} cy={eyeY + ly} r="3.4" fill={colors.eye} />
        <circle cx={eyeL - 0.9 + lx} cy={eyeY - 1.1 + ly} r="1.2" fill="#FFFFFF" />
        <circle cx={eyeR - 0.9 + lx} cy={eyeY - 1.1 + ly} r="1.2" fill="#FFFFFF" />
      </g>
    );

  const renderNeckwear = (tx: number, ty: number) =>
    !sleeping && !loafing && neckwear !== 'none' ? (
      <g transform={`translate(${tx} ${ty})`}>
        {neckwear === 'bell_collar' && (
          <>
            <path d="M-12 0 Q0 6 12 0" stroke={colors.accessoryAccent} strokeWidth="4.8" strokeLinecap="round" fill="none" />
            <circle cx="5" cy="6.2" r="4.2" fill="#FACC15" stroke={colors.outline} strokeWidth="1.5" />
            <circle cx="5" cy="6.8" r="1" fill="#78350F" />
          </>
        )}
        {neckwear === 'knitted_scarf' && (
          <>
            <rect x="-15" y="-2" width="30" height="8" rx="4" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.8" />
            <path d="M5 4 L12 16 L4 18 L-1 6 Z" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.8" strokeLinejoin="round" />
            <line x1="2" y1="12" x2="9" y2="11" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
          </>
        )}
        {neckwear === 'bowtie' && (
          <g transform="translate(4 3)">
            <polygon points="0,0 -8,-4.5 -8,4.5" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="0,0 8,-4.5 8,4.5" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="0" cy="0" r="2.6" fill="#FFFFFF" stroke={colors.outline} strokeWidth="1.2" />
          </g>
        )}
        {neckwear === 'explorer_bandana' && (
          <g>
            <path d="M-14 -1 Q0 4 14 -1 L4 15 Z" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.7" strokeLinejoin="round" />
            <path d="M-11 0 Q0 4.5 11 0" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" fill="none" strokeDasharray="3 2" />
          </g>
        )}
      </g>
    ) : null;

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.coat} />
          <stop offset="100%" stopColor={colors.coatShade} />
        </linearGradient>
      </defs>

      {/* === VECTOR AURA LAYER === */}
      {aura === 'starlight' && (
        <g>
          {[
            { cx: 18, cy: 26, s: 1.0, p: 0 },
            { cx: 78, cy: 22, s: 0.85, p: 1.7 },
            { cx: 83, cy: 52, s: 0.65, p: 3.1 },
          ].map((st, idx) => {
            const sc = st.s * (0.7 + 0.35 * Math.sin(phase * 2.6 + st.p));
            const dy = Math.sin(phase * 1.8 + st.p) * 3;
            return (
              <path
                key={idx}
                d="M0 -6 L1.7 -1.7 L6 0 L1.7 1.7 L0 6 L-1.7 1.7 L-6 0 L-1.7 -1.7 Z"
                fill="#FDE047"
                stroke="#F59E0B"
                strokeWidth="0.6"
                transform={`translate(${st.cx} ${st.cy + dy}) scale(${sc.toFixed(2)})`}
              />
            );
          })}
        </g>
      )}
      {aura === 'music_notes' && (
        <g>
          {[
            { x: 18, y: 30, p: 0 },
            { x: 78, y: 26, p: 2.1 },
          ].map((n, idx) => {
            const dy = Math.sin(phase * 2.2 + n.p) * 5;
            return (
              <g key={idx} transform={`translate(${n.x} ${n.y + dy})`} opacity="0.9">
                <circle cx="0" cy="6" r="2.6" fill={colors.accessoryAccent} />
                <path d="M2.3 6 L2.3 -3 L8 -4.8 L8 3.5" stroke={colors.accessoryAccent} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                <circle cx="5.8" cy="4.2" r="2.2" fill={colors.accessoryAccent} />
              </g>
            );
          })}
        </g>
      )}
      {aura === 'hearts' && (
        <g>
          {[
            { x: 20, y: 26, p: 0 },
            { x: 78, y: 28, p: 2.4 },
          ].map((h, idx) => {
            const dy = -((phase * 10 + idx * 14) % 18);
            const op = 1 - Math.abs(dy) / 18;
            return (
              <path
                key={idx}
                d="M0 3 C-5 -1 -6 -5 -3 -6.5 C-1 -7.5 0 -5.5 0 -4.5 C0 -5.5 1 -7.5 3 -6.5 C6 -5 5 -1 0 3 Z"
                fill="#FB7185"
                transform={`translate(${h.x} ${h.y + dy}) scale(0.95)`}
                opacity={op.toFixed(2)}
              />
            );
          })}
        </g>
      )}
      {aura === 'sakura_petals' && (
        <g>
          {[
            { x: 16, y: 22, p: 0 },
            { x: 80, y: 30, p: 1.5 },
            { x: 48, y: 12, p: 2.8 },
          ].map((pt, idx) => {
            const dx = Math.sin(phase * 1.6 + pt.p) * 5;
            const dy = Math.cos(phase * 1.3 + pt.p) * 3;
            const rot = (phase * 40 + idx * 60) % 360;
            return (
              <ellipse
                key={idx}
                cx="0"
                cy="0"
                rx="4"
                ry="2.2"
                fill="#FBCFE8"
                stroke="#F472B6"
                strokeWidth="0.6"
                transform={`translate(${pt.x + dx} ${pt.y + dy}) rotate(${rot.toFixed(0)})`}
              />
            );
          })}
        </g>
      )}

      {/* === ZOOMIES DUST PUFFS === */}
      {zoomies && (
        <g>
          {[0, 1, 2].map((i) => {
            const prog = (phase * 3.5 + i * 0.33) % 1;
            const cx = 18 - prog * 24;
            const cy = 78 - prog * 8 - i * 3;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={5 - prog * 3}
                fill="#FFFFFF"
                opacity={(1 - prog) * 0.72}
              />
            );
          })}
        </g>
      )}

      {/* === SLEEP FLOATING VECTOR Zz === */}
      {sleeping && (
        <g fill={colors.accessoryAccent} fontFamily="var(--font-display, sans-serif)" fontWeight="900">
          <text
            x={72 + Math.sin(phase * 1.1) * 2}
            y={38 - ((phase * 7) % 16)}
            fontSize="10"
            opacity={0.9 - ((phase * 7) % 16) / 20}
          >
            z
          </text>
          <text
            x={79 + Math.cos(phase * 1.3) * 2}
            y={28 - (((phase * 7) + 8) % 18)}
            fontSize="13"
            opacity={0.85 - (((phase * 7) + 8) % 18) / 22}
          >
            Z
          </text>
        </g>
      )}

      {/* === INTERACTIVE ANTIC PROPS === */}
      {playingBall && (
        <g transform={`translate(${81 + Math.sin(phase * 3.2) * 3} ${75 - Math.abs(Math.sin(phase * 5.2)) * 12})`}>
          <circle cx="0" cy="0" r="6.5" fill={colors.accessoryAccent} stroke={colors.outline} strokeWidth="1.6" />
          <path d="M-5 -2 Q0 2 5 -2 M-4 3 Q0 -1 4 3" stroke="rgba(255,255,255,0.68)" strokeWidth="1.3" fill="none" />
        </g>
      )}
      {chasingButterfly && (
        <g transform={`translate(${79 + Math.sin(phase * 2.8) * 5} ${22 + Math.cos(phase * 3.6) * 6})`}>
          <ellipse cx="-4.5" cy="-1.5" rx={4.5 * (0.5 + 0.5 * Math.sin(phase * 14))} ry="3.5" fill="#F9A8D4" stroke="#3A2821" strokeWidth="1" />
          <ellipse cx="4.5" cy="-1.5" rx={4.5 * (0.5 + 0.5 * Math.sin(phase * 14))} ry="3.5" fill="#F9A8D4" stroke="#3A2821" strokeWidth="1" />
          <ellipse cx="-3" cy="3" rx={3 * (0.5 + 0.5 * Math.sin(phase * 14))} ry="2.4" fill="#FDE68A" stroke="#3A2821" strokeWidth="0.9" />
          <ellipse cx="3" cy="3" rx={3 * (0.5 + 0.5 * Math.sin(phase * 14))} ry="2.4" fill="#FDE68A" stroke="#3A2821" strokeWidth="0.9" />
          <rect x="-1" y="-4" width="2" height="8" rx="1" fill="#3A2821" />
        </g>
      )}

      {/* === SOFT GROUND SHADOW === */}
      <ellipse
        cx={sleeping ? 49 : 48}
        cy="83"
        rx={sleeping ? 28 : sitting ? 21 : Math.max(15, 25 - Math.abs(bodyY) * 0.45)}
        ry={sleeping ? 5.5 : 5}
        fill="rgba(28, 19, 15, 0.22)"
      />

      {/* === BESPOKE BODY BRANCHES === */}
      {isAvian ? (
        /* ---------- AVIAN (Snow Owl, Penguin Chick, Golden Duck) ---------- */
        <g transform={`translate(0 ${bodyY.toFixed(2)}) rotate(${bodyTilt.toFixed(1)} 48 64)`}>
          {/* Feet */}
          {!sleeping && (
            <g>
              <ellipse
                cx={40 + strideB * 0.65}
                cy="80"
                rx={speciesId === 'golden_duck' ? 7 : 5.5}
                ry="3.2"
                fill={speciesId === 'snow_owl' ? '#D97706' : '#F97316'}
                stroke={colors.outline}
                strokeWidth="1.6"
              />
              <ellipse
                cx={56 + strideA * 0.65}
                cy="80"
                rx={speciesId === 'golden_duck' ? 7 : 5.5}
                ry="3.2"
                fill={speciesId === 'snow_owl' ? '#D97706' : '#F97316'}
                stroke={colors.outline}
                strokeWidth="1.6"
              />
            </g>
          )}

          {/* Rear Wing */}
          <ellipse
            cx={speciesId === 'penguin_chick' ? 28 : 26}
            cy={57}
            rx={speciesId === 'snow_owl' ? 12 : 8.5}
            ry={speciesId === 'snow_owl' ? 17 : 13}
            transform={`rotate(${-24 - wingFlap} 34 52)`}
            fill={colors.coatShade}
            stroke={colors.outline}
            strokeWidth="2.1"
          />

          {/* Plump Body */}
          {speciesId === 'golden_duck' ? (
            <g>
              <ellipse cx="44" cy={61 + breath * 0.4} rx="22" ry={18 - breath * 0.25} fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.3" />
              <path d="M23 56 L15 50 L24 64 Z" fill={colors.coatShade} stroke={colors.outline} strokeWidth="1.8" strokeLinejoin="round" />
              <ellipse cx="46" cy="64" rx="14" ry="10" fill={colors.belly} opacity="0.7" />
            </g>
          ) : (
            <g>
              <ellipse cx="48" cy={55 + breath * 0.5} rx="22" ry={26 - breath * 0.3} fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.3" />
              <ellipse cx="50" cy="61" rx="14.5" ry="17.5" fill={colors.belly} />
              {speciesId === 'snow_owl' && (
                <g stroke={colors.markings} strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.65">
                  <path d="M40 58 Q44 62 48 58 M48 58 Q52 62 56 58" />
                  <path d="M42 66 Q46 70 50 66 M50 66 Q54 70 58 66" />
                </g>
              )}
            </g>
          )}

          {/* Front Wing */}
          <ellipse
            cx={speciesId === 'golden_duck' ? 40 : 68}
            cy={speciesId === 'golden_duck' ? 60 : 57}
            rx={speciesId === 'snow_owl' ? 11 : 8}
            ry={speciesId === 'snow_owl' ? 16 : 12.5}
            transform={`rotate(${(speciesId === 'golden_duck' ? 12 : 22) + wingFlap} ${speciesId === 'golden_duck' ? 40 : 62} 52)`}
            fill={colors.coatShade}
            stroke={colors.outline}
            strokeWidth="2.1"
          />

          {renderNeckwear(speciesId === 'golden_duck' ? 50 : 48, speciesId === 'golden_duck' ? 49 : 51)}

          {/* Avian Head */}
          <g transform={`translate(${speciesId === 'golden_duck' ? 54 : 49} ${speciesId === 'golden_duck' ? 37 + breath * 0.5 : 36 + breath * 0.5})`}>
            {speciesId === 'snow_owl' && (
              <>
                <path d="M-15 -10 L-19 -21 L-7 -14 Z" fill={colors.coatShade} stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round" />
                <path d="M15 -10 L19 -21 L7 -14 Z" fill={colors.coatShade} stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round" />
              </>
            )}
            {speciesId === 'golden_duck' && (
              <path d="M-2 -15 Q-6 -24 2 -21 Q5 -26 7 -15" fill={colors.coat} stroke={colors.outline} strokeWidth="1.8" strokeLinejoin="round" />
            )}
            <ellipse cx="0" cy="0" rx={speciesId === 'golden_duck' ? 16 : 18.5} ry={speciesId === 'golden_duck' ? 14.5 : 16} fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.2" />
            {speciesId === 'penguin_chick' && (
              <path d="M-14 4 C-14 -10 -2 -12 0 -4 C2 -12 14 -10 14 4 C14 13 -14 13 -14 4 Z" fill={colors.belly} />
            )}
            <ellipse cx="-8" cy="4.5" rx="3.8" ry="2.3" fill={colors.cheek} opacity="0.65" />
            <ellipse cx="11" cy="4.5" rx="3.8" ry="2.3" fill={colors.cheek} opacity="0.65" />
            {speciesId === 'snow_owl' && (
              <>
                <circle cx="-4.5" cy="-0.5" r="6.4" fill="#FEF3C7" stroke={colors.outline} strokeWidth="1.4" />
                <circle cx="9.5" cy="-0.5" r="6.4" fill="#FEF3C7" stroke={colors.outline} strokeWidth="1.4" />
              </>
            )}
            {renderEyes(-4.5, 9.5, -0.5)}
            {/* Beak */}
            {speciesId === 'golden_duck' ? (
              <ellipse cx="14" cy="4.5" rx="7.5" ry={yawning ? 5.2 : 3.6} fill="#F97316" stroke={colors.outline} strokeWidth="1.7" />
            ) : (
              <path d="M0 3 L6 3 L3 10.5 Z" fill="#F59E0B" stroke={colors.outline} strokeWidth="1.5" strokeLinejoin="round" />
            )}
            {renderHeadwear()}
          </g>
        </g>
      ) : isAxolotl ? (
        /* ---------- SAKURA AXOLOTL ---------- */
        <g transform={`translate(0 ${bodyY.toFixed(2)}) rotate(${bodyTilt.toFixed(1)} 48 64)`}>
          {/* Swimming Finned Tail */}
          <g transform={`rotate(${tailSwing * 0.6} 28 66)`}>
            <path d="M30 62 C12 56, 4 62, 6 70 C8 76, 18 76, 30 72 Z" fill={colors.markings} opacity="0.65" stroke={colors.outline} strokeWidth="1.8" />
            <path d="M29 64 C16 60, 10 65, 11 69 C13 73, 21 72, 29 70 Z" fill={colors.coat} />
          </g>
          {/* Legs */}
          {!sleeping && (
            <g>
              <rect x={31 + strideB * 0.6} y="68" width="7" height="12" rx="3.5" fill={colors.coatShade} stroke={colors.outline} strokeWidth="1.8" />
              <rect x={53 + strideA * 0.6} y="68" width="7" height="12" rx="3.5" fill={colors.coat} stroke={colors.outline} strokeWidth="1.8" />
            </g>
          )}
          {/* Sleek Body */}
          <rect x="24" y={53 + breath * 0.4} width="44" height="20" rx="10" fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.2" />
          <ellipse cx="47" cy="69" rx="16" ry="4.5" fill={colors.belly} />
          {renderNeckwear(54, 54)}
          {/* Axolotl Head & Feathery Gills */}
          <g transform={`translate(${headCenter.x} ${headCenter.y + 4 + breath * 0.4})`}>
            {/* 3 Left Swaying Gills */}
            {[-12, -2, 8].map((gy, i) => (
              <path
                key={`gl-${i}`}
                d={`M-16 ${gy} L${-29 + gillSway * 0.4} ${gy - 4 + i * 2}`}
                stroke={colors.markings}
                strokeWidth="4.6"
                strokeLinecap="round"
              />
            ))}
            {/* 3 Right Swaying Gills */}
            {[-12, -2, 8].map((gy, i) => (
              <path
                key={`gr-${i}`}
                d={`M16 ${gy} L${29 - gillSway * 0.4} ${gy - 4 + i * 2}`}
                stroke={colors.markings}
                strokeWidth="4.6"
                strokeLinecap="round"
              />
            ))}
            <ellipse cx="0" cy="0" rx="20" ry="15" fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.2" />
            <ellipse cx="-8" cy="5.5" rx="4" ry="2.4" fill={colors.markings} opacity="0.5" />
            <ellipse cx="12" cy="5.5" rx="4" ry="2.4" fill={colors.markings} opacity="0.5" />
            {renderEyes(-4.5, 10.5, 0)}
            <path d={yawning ? 'M0 5 Q3.5 11 7 5 Z' : 'M-2 6 Q4 11 10 6'} stroke={colors.outline} strokeWidth="1.7" fill={yawning ? '#FB7185' : 'none'} strokeLinecap="round" />
            {renderHeadwear()}
          </g>
        </g>
      ) : (
        /* ---------- QUADRUPEDS (5 Cats, Shiba, Corgi, Capybara, Red Panda, Bunny, Fox, Baby Dragon) ---------- */
        <g transform={`translate(0 ${bodyY.toFixed(2)}) rotate(${bodyTilt.toFixed(1)} 48 64)`}>
          {/* Dragon Mini Wings */}
          {isDragon && !sleeping && (
            <g>
              <path
                d="M36 51 C26 30, 14 29, 17 44 C21 44, 24 49, 28 49 C30 52, 33 54, 36 55 Z"
                transform={`rotate(${-wingFlap * 0.85} 36 52)`}
                fill={colors.belly}
                stroke={colors.outline}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* === TAIL === */}
          {speciesId === 'pastel_bunny' || isCorgi ? (
            <circle
              cx={sitting ? 26 : 21}
              cy={sleeping ? 66 : sitting ? 68 : 59}
              r={isCorgi ? 5.8 : 6.5}
              fill={isCorgi ? colors.coat : '#FFFFFF'}
              stroke={colors.outline}
              strokeWidth="2.1"
            />
          ) : speciesId === 'capybara' ? null : isDragon ? (
            <g>
              <path
                d={`M26 60 C10 58, 7 ${44 + tailSwing * 0.4}, 14 ${36 + tailSwing * 0.4}`}
                stroke={colors.outline}
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M26 60 C10 58, 7 ${44 + tailSwing * 0.4}, 14 ${36 + tailSwing * 0.4}`}
                stroke={colors.coat}
                strokeWidth="5.2"
                strokeLinecap="round"
                fill="none"
              />
              <polygon
                points={`${14},${36 + tailSwing * 0.4 - 6} ${8},${36 + tailSwing * 0.4 + 2} ${20},${36 + tailSwing * 0.4 + 2}`}
                fill={colors.markings}
                stroke={colors.outline}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </g>
          ) : speciesId === 'shiba_inu' ? (
            <>
              <path
                d={`M28 56 C14 52, 12 36, ${25 + tailSwing * 0.3} ${38 + tailSwing * 0.15} C31 40, 29 48, 25 49`}
                stroke={colors.outline}
                strokeWidth="11"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M28 56 C14 52, 12 36, ${25 + tailSwing * 0.3} ${38 + tailSwing * 0.15} C31 40, 29 48, 25 49`}
                stroke={colors.coat}
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : speciesId === 'red_panda' || speciesId === 'woodland_fox' ? (
            <g>
              <path
                d={`M29 60 C12 58, 7 ${42 + tailSwing * 0.5}, 18 ${33 + tailSwing * 0.6}`}
                stroke={colors.outline}
                strokeWidth="14"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M29 60 C12 58, 7 ${42 + tailSwing * 0.5}, 18 ${33 + tailSwing * 0.6}`}
                stroke={colors.coat}
                strokeWidth="9.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="18" cy={33 + tailSwing * 0.6} r="4.6" fill={speciesId === 'woodland_fox' ? '#FFFFFF' : '#4A2C22'} />
              {speciesId === 'red_panda' && (
                <>
                  <circle cx="15" cy={45 + tailSwing * 0.3} r="3.4" fill="#4A2C22" />
                  <circle cx="21" cy={54 + tailSwing * 0.15} r="3.6" fill="#4A2C22" />
                </>
              )}
            </g>
          ) : (
            <g>
              <path
                d={
                  sleeping
                    ? `M24 68 C14 66, 13 54, ${26 + tailSwing * 0.4} 58`
                    : `M27 59 C11 55, 10 ${38 + tailSwing * 0.5}, ${19 + tailSwing * 0.6} ${29 + tailSwing * 0.35}`
                }
                stroke={colors.outline}
                strokeWidth="9.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={
                  sleeping
                    ? `M24 68 C14 66, 13 54, ${26 + tailSwing * 0.4} 58`
                    : `M27 59 C11 55, 10 ${38 + tailSwing * 0.5}, ${19 + tailSwing * 0.6} ${29 + tailSwing * 0.35}`
                }
                stroke={speciesId === 'siamese_cat' || speciesId === 'calico_cat' ? colors.markings : colors.coat}
                strokeWidth="5.6"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          )}

          {/* === BACK LEGS === */}
          {!sleeping && !loafing && !sitting && (
            <g>
              <rect x={30 + strideB} y={66} width="9" height={isCorgi ? 13 : 15} rx="4.5" fill={colors.coatShade} stroke={colors.outline} strokeWidth="2.1" />
              <rect x={52 + strideA} y={66} width="9" height={isCorgi ? 13 : 15} rx="4.5" fill={colors.coatShade} stroke={colors.outline} strokeWidth="2.1" />
            </g>
          )}

          {/* === TORSO BODY === */}
          {sleeping || loafing ? (
            <ellipse
              cx="46"
              cy={loafing ? 65 + breath * 0.35 : 68 + breath * 0.4}
              rx={loafing ? 23 : 24}
              ry={loafing ? 15 - breath * 0.25 : 14 - breath * 0.3}
              fill={`url(#${gradId})`}
              stroke={colors.outline}
              strokeWidth="2.3"
            />
          ) : stretching ? (
            <path
              d={`M23 50 C34 45, 48 62, 66 64 L66 74 C49 74, 34 66, 22 65 Z`}
              fill={`url(#${gradId})`}
              stroke={colors.outline}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
          ) : sitting ? (
            <path
              d={`M29 79 C26 60, 30 48, 46 48 C62 48, 67 60, 64 79 Z`}
              fill={`url(#${gradId})`}
              stroke={colors.outline}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
          ) : (
            <rect
              x={isCorgi ? 21 : 25}
              y={50 + breath * 0.5}
              width={isCorgi ? 49 : 43}
              height={isCorgi ? 22 - breath * 0.3 : 23 - breath * 0.3}
              rx="11.5"
              fill={`url(#${gradId})`}
              stroke={colors.outline}
              strokeWidth="2.3"
            />
          )}

          {/* Belly / Chest Patch */}
          {!sleeping && (
            <ellipse
              cx={50}
              cy={66}
              rx={sitting ? 10 : 12}
              ry={sitting ? 9 : 5.5}
              fill={colors.belly}
              opacity="0.92"
            />
          )}

          {/* Coat Markings */}
          {speciesId === 'ginger_tabby' && !sleeping && (
            <g fill={colors.markings} opacity="0.5">
              <rect x="35" y="51" width="3.5" height="8" rx="1.7" />
              <rect x="42" y="51" width="3.5" height="9" rx="1.7" />
            </g>
          )}
          {speciesId === 'calico_cat' && (
            <g>
              <ellipse cx="36" cy={sleeping ? 63 : 56} rx="8" ry="6" fill={colors.markings} opacity="0.9" />
              <circle cx="47" cy={sleeping ? 67 : 55} r="5.5" fill="#2B2830" opacity="0.88" />
            </g>
          )}
          {isCorgi && !sleeping && (
            <rect x="53" y="52" width="12" height="19" rx="6" fill="#FFFFFF" opacity="0.95" />
          )}

          {/* === FRONT LEGS / PAWS === */}
          {!sleeping && !loafing && !sitting && (
            <g>
              <rect x={33 + strideA} y={67} width="9.5" height={isCorgi ? 13 : 15.5} rx="4.8" fill={speciesId === 'siamese_cat' ? colors.markings : colors.coat} stroke={colors.outline} strokeWidth="2.1" />
              <rect x={55 + strideB} y={67} width="9.5" height={isCorgi ? 13 : 15.5} rx="4.8" fill={speciesId === 'siamese_cat' ? colors.markings : colors.coat} stroke={colors.outline} strokeWidth="2.1" />
              <ellipse cx={37.7 + strideA} cy={isCorgi ? 78.5 : 80.5} rx="3.4" ry="2" fill={colors.belly} />
              <ellipse cx={59.7 + strideB} cy={isCorgi ? 78.5 : 80.5} rx="3.4" ry="2" fill={colors.belly} />
            </g>
          )}
          {loafing && (
            <g>
              <ellipse cx="44" cy="77" rx="5.5" ry="3.2" fill={colors.belly} stroke={colors.outline} strokeWidth="1.9" />
              <ellipse cx="56" cy="77" rx="5.5" ry="3.2" fill={colors.belly} stroke={colors.outline} strokeWidth="1.9" />
            </g>
          )}
          {sitting && (
            <g>
              <ellipse cx="42" cy="80" rx="5.5" ry="4" fill={speciesId === 'siamese_cat' ? colors.markings : colors.belly} stroke={colors.outline} strokeWidth="2.1" />
              {state === 'groom' ? (
                <ellipse cx="61" cy={49 + groomPaw} rx="4.8" ry="5.5" fill={colors.belly} stroke={colors.outline} strokeWidth="2.1" />
              ) : playingBall ? (
                <ellipse cx={66 + ballPaw * 0.6} cy={70 - Math.abs(ballPaw) * 0.6} rx="5.2" ry="4.5" fill={colors.belly} stroke={colors.outline} strokeWidth="2.1" />
              ) : (
                <ellipse cx="56" cy="80" rx="5.5" ry="4" fill={speciesId === 'siamese_cat' ? colors.markings : colors.belly} stroke={colors.outline} strokeWidth="2.1" />
              )}
            </g>
          )}

          {renderNeckwear(sitting ? 48 : 53, sitting ? 52 : 53)}

          {/* === HEAD GROUP === */}
          <g transform={`translate(${headCenter.x} ${headCenter.y + breath * 0.5})`}>
            {/* Ears / Horns */}
            {isDragon ? (
              <g>
                <path d="M-12 -10 L-16 -24 L-4 -14 Z" fill={colors.belly} stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round" />
                <path d="M12 -10 L16 -24 L4 -14 Z" fill={colors.belly} stroke={colors.outline} strokeWidth="1.9" strokeLinejoin="round" />
              </g>
            ) : speciesId === 'pastel_bunny' ? (
              <g>
                <ellipse cx="-8" cy="-21" rx="5.5" ry="14" transform={`rotate(${-14 + earTwitch} -8 -21)`} fill={colors.coat} stroke={colors.outline} strokeWidth="2.2" />
                <ellipse cx="-8" cy="-21" rx="2.8" ry="9" transform={`rotate(${-14 + earTwitch} -8 -21)`} fill={colors.earInner} />
                <ellipse cx="8" cy="-21" rx="5.5" ry="14" transform={`rotate(${14 - earTwitch * 0.6} 8 -21)`} fill={colors.coat} stroke={colors.outline} strokeWidth="2.2" />
                <ellipse cx="8" cy="-21" rx="2.8" ry="9" transform={`rotate(${14 - earTwitch * 0.6} 8 -21)`} fill={colors.earInner} />
              </g>
            ) : speciesId === 'capybara' ? (
              <g>
                <circle cx="-12" cy="-12" r="5" fill={colors.coatShade} stroke={colors.outline} strokeWidth="2.1" />
                <circle cx="10" cy="-12" r="5" fill={colors.coatShade} stroke={colors.outline} strokeWidth="2.1" />
              </g>
            ) : isCorgi ? (
              <g>
                <path d="M-18 -5 L-23 -25 Q-16 -28 -8 -16 Z" transform={`rotate(${earTwitch} -14 -12)`} fill={colors.coat} stroke={colors.outline} strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M-16 -7 L-19 -20 L-10 -13 Z" fill={colors.earInner} />
                <path d="M18 -5 L23 -25 Q16 -28 8 -16 Z" fill={colors.coat} stroke={colors.outline} strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M16 -7 L19 -20 L10 -13 Z" fill={colors.earInner} />
              </g>
            ) : (
              <g>
                <path d="M-16 -6 L-18 -21 Q-16 -24 -12 -22 L-4 -14 Z" transform={`rotate(${earTwitch} -12 -12)`} fill={speciesId === 'siamese_cat' || speciesId === 'woodland_fox' ? colors.markings : colors.coat} stroke={colors.outline} strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M-14 -8 L-15 -17 L-8 -12 Z" transform={`rotate(${earTwitch} -12 -12)`} fill={colors.earInner} />
                <path d="M16 -6 L18 -21 Q16 -24 12 -22 L4 -14 Z" fill={speciesId === 'siamese_cat' || speciesId === 'calico_cat' || speciesId === 'woodland_fox' ? colors.markings : colors.coat} stroke={colors.outline} strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M14 -8 L15 -17 L8 -12 Z" fill={colors.earInner} />
              </g>
            )}

            {/* Head Silhouette */}
            {speciesId === 'capybara' ? (
              <rect x="-18" y="-14" width="38" height="28" rx="13" fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.3" />
            ) : (
              <ellipse cx="0" cy="0" rx="20" ry="16.5" fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.3" />
            )}

            {/* Facial Masks & Markings */}
            {speciesId === 'ginger_tabby' && (
              <g fill={colors.markings} opacity="0.58">
                <rect x="-6" y="-14" width="2.8" height="7" rx="1.4" />
                <rect x="-1.4" y="-15" width="2.8" height="8" rx="1.4" />
                <rect x="3.2" y="-14" width="2.8" height="7" rx="1.4" />
              </g>
            )}
            {speciesId === 'calico_cat' && (
              <path d="M-17 -6 C-12 -16 -2 -16 -2 -6 C-7 -1 -12 -2 -17 -6 Z" fill={colors.markings} opacity="0.92" />
            )}
            {speciesId === 'siamese_cat' && (
              <ellipse cx="4" cy="4" rx="11.5" ry="9" fill={colors.markings} opacity="0.88" />
            )}
            {(speciesId === 'shiba_inu' || isCorgi || speciesId === 'woodland_fox' || speciesId === 'red_panda') && (
              <>
                <ellipse cx="2" cy="7" rx="13" ry="7.5" fill={colors.belly === '#3D2620' ? '#FFF8F0' : colors.belly} opacity="0.95" />
                {isCorgi && <rect x="-1" y="-14" width="7" height="16" rx="3.5" fill="#FFFFFF" opacity="0.95" />}
                {speciesId === 'shiba_inu' && (
                  <>
                    <circle cx="-3" cy="-7" r="2.1" fill="#FFF6E8" />
                    <circle cx="9" cy="-7" r="2.1" fill="#FFF6E8" />
                  </>
                )}
                {speciesId === 'red_panda' && (
                  <>
                    <ellipse cx="-6" cy="4" rx="4.5" ry="3" fill="#FFF8F0" />
                    <ellipse cx="12" cy="4" rx="4.5" ry="3" fill="#FFF8F0" />
                  </>
                )}
              </>
            )}
            {speciesId === 'capybara' && (
              <rect x="4" y="-1" width="16" height="12" rx="6" fill={colors.coatShade} opacity="0.6" />
            )}

            {/* Blush Cheeks */}
            <ellipse cx="-7.5" cy="5.5" rx="4.2" ry="2.5" fill={colors.cheek} opacity="0.68" />
            <ellipse cx="12.5" cy="5.5" rx="4.2" ry="2.5" fill={colors.cheek} opacity="0.68" />

            {renderEyes()}

            {/* Nose & Mouth (with wide yawn!) */}
            <ellipse cx="4.8" cy="4.8" rx="2.6" ry="1.8" fill={colors.nose} />
            {yawning ? (
              <ellipse cx="4.8" cy="9.2" rx="4.2" ry="3.4" fill="#FB7185" stroke={colors.outline} strokeWidth="1.5" />
            ) : (
              <path d="M1.2 8 Q4.8 10.6 8.4 8" stroke={colors.outline} strokeWidth="1.6" strokeLinecap="round" fill="none" />
            )}

            {/* Whiskers for cats */}
            {isCat && (
              <g stroke={colors.outline} strokeWidth="1.1" strokeLinecap="round" opacity="0.55">
                <line x1="-11" y1="5" x2="-21" y2="3.5" />
                <line x1="-11" y1="7.5" x2="-21" y2="8.5" />
                <line x1="15" y1="5" x2="24" y2="3.5" />
                <line x1="15" y1="7.5" x2="24" y2="8.5" />
              </g>
            )}

            {renderHeadwear()}
          </g>
        </g>
      )}
    </svg>
  );
};

function pRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Refined 32x32 crisp pixel-art sprite renderer supporting all 16 species
 * and 15 lifelike animation states.
 */
export function drawRefined32PixelPet(
  ctx: CanvasRenderingContext2D,
  colors: ResolvedPetColors,
  speciesId: PetSpeciesId,
  headwear: PetHeadwearId,
  neckwear: PetNeckwearId,
  state: StudioPetState,
  frameIdx: number,
) {
  ctx.clearRect(0, 0, 32, 32);
  const f = frameIdx % 4;
  const sleeping = state === 'sleep';
  const loafing = state === 'loaf';
  const stretching = state === 'stretch';
  const sitting = state === 'sit' || state === 'groom' || state === 'yawn' || state === 'play_ball';
  const walking = state === 'walk' || state === 'trot' || state === 'zoomies';
  const tailWag = sleeping ? 0 : f % 2 === 0 ? 0 : -2;
  const bob =
    walking && f % 2 === 1
      ? -1
      : state === 'celebrate' || state === 'pounce' || state === 'chase_butterfly'
      ? f % 2 === 0
        ? -3
        : -1
      : 0;

  const isAvian =
    speciesId === 'snow_owl' || speciesId === 'penguin_chick' || speciesId === 'golden_duck';

  if (isAvian) {
    pRect(ctx, 10, 14 + bob, 12, 13, colors.coat);
    pRect(ctx, 12, 17 + bob, 8, 9, colors.belly);
    pRect(ctx, 7, 17 + bob + (f % 2 === 0 ? -1 : 1), 3, 7, colors.coatShade);
    pRect(ctx, 22, 17 + bob + (f % 2 === 0 ? 1 : -1), 3, 7, colors.coatShade);
    pRect(ctx, 11, 27, 4, 2, '#F97316');
    pRect(ctx, 17, 27, 4, 2, '#F97316');
    pRect(ctx, 11, 8 + bob, 10, 8, colors.coat);
    pRect(ctx, 13, 11 + bob, 2, 2, colors.eye);
    pRect(ctx, 18, 11 + bob, 2, 2, colors.eye);
    pRect(ctx, 15, 13 + bob, 3, 2, '#F59E0B');
    return;
  }

  // Tail
  if (speciesId === 'pastel_bunny' || speciesId === 'corgi_pup') {
    pRect(ctx, 5, 21 + bob, 3, 3, speciesId === 'corgi_pup' ? colors.coat : '#FFFFFF');
  } else if (speciesId !== 'capybara') {
    pRect(ctx, 4, (stretching ? 11 : 15) + bob + tailWag, 3, 6, colors.coatShade);
    pRect(ctx, 3, (stretching ? 9 : 13) + bob + tailWag, 3, 3, speciesId === 'woodland_fox' ? '#FFFFFF' : colors.markings);
  }

  // Body
  if (sleeping || loafing) {
    pRect(ctx, 7, 20, 17, 7, colors.coat);
    pRect(ctx, 8, 19, 15, 2, colors.coatShade);
    pRect(ctx, 11, 25, 9, 2, colors.belly);
  } else if (stretching) {
    pRect(ctx, 7, 15, 9, 7, colors.coat);
    pRect(ctx, 14, 19, 11, 6, colors.coat);
    pRect(ctx, 8, 22, 3, 6, colors.coatShade);
    pRect(ctx, 21, 24, 5, 3, colors.belly);
  } else if (sitting) {
    pRect(ctx, 9, 17 + bob, 12, 10, colors.coat);
    pRect(ctx, 13, 19 + bob, 7, 7, colors.belly);
  } else {
    pRect(ctx, 8, 17 + bob, 15, 8, colors.coat);
    pRect(ctx, 10, 23 + bob, 9, 2, colors.belly);
    if (speciesId === 'calico_cat') {
      pRect(ctx, 10, 17 + bob, 5, 4, colors.markings);
      pRect(ctx, 16, 18 + bob, 4, 3, '#27272E');
    }
  }

  // Legs
  if (!sleeping && !loafing && !stretching) {
    if (sitting) {
      pRect(ctx, 10, 27, 4, 2, colors.belly);
      pRect(ctx, 16, 27, 4, 2, colors.belly);
    } else {
      const a = walking && f < 2 ? -1 : 0;
      const b = walking && f >= 2 ? -1 : 0;
      pRect(ctx, 9, 25 + a, 3, 4, colors.coatShade);
      pRect(ctx, 13, 25 + b, 3, 4, colors.belly);
      pRect(ctx, 17, 25 + a, 3, 4, colors.coatShade);
      pRect(ctx, 20, 25 + b, 3, 4, colors.belly);
    }
  }

  // Neckwear
  if (!sleeping && !loafing && neckwear !== 'none') {
    pRect(ctx, 12, 17 + bob, 12, 2, colors.accessoryAccent);
    if (neckwear === 'bell_collar') pRect(ctx, 19, 19 + bob, 2, 2, '#FACC15');
    if (neckwear === 'knitted_scarf') pRect(ctx, 18, 19 + bob, 3, 5, colors.accessoryAccent);
    if (neckwear === 'bowtie') pRect(ctx, 17, 18 + bob, 4, 2, colors.accessoryAccent);
  }

  // Head
  const hx = 14;
  const hy = (sleeping ? 15 : state === 'sniff' ? 12 : 8) + bob;
  pRect(ctx, hx, hy, 12, 10, colors.coat);
  pRect(ctx, hx + 2, hy + 6, 8, 4, colors.belly);

  // Ears / Axolotl Gills / Dragon Horns
  if (speciesId === 'axolotl') {
    pRect(ctx, hx - 3, hy + 1, 3, 2, colors.markings);
    pRect(ctx, hx - 3, hy + 5, 3, 2, colors.markings);
    pRect(ctx, hx + 12, hy + 1, 3, 2, colors.markings);
    pRect(ctx, hx + 12, hy + 5, 3, 2, colors.markings);
  } else if (speciesId === 'baby_dragon') {
    pRect(ctx, hx + 2, hy - 4, 2, 4, colors.belly);
    pRect(ctx, hx + 8, hy - 4, 2, 4, colors.belly);
  } else if (speciesId === 'pastel_bunny') {
    pRect(ctx, hx + 2, hy - 6, 3, 6, colors.coat);
    pRect(ctx, hx + 3, hy - 5, 1, 4, colors.earInner);
    pRect(ctx, hx + 7, hy - 6, 3, 6, colors.coat);
    pRect(ctx, hx + 8, hy - 5, 1, 4, colors.earInner);
  } else if (speciesId === 'capybara') {
    pRect(ctx, hx + 1, hy - 2, 3, 2, colors.coatShade);
    pRect(ctx, hx + 8, hy - 2, 3, 2, colors.coatShade);
  } else {
    pRect(ctx, hx + 1, hy - 3, 3, 3, colors.coatShade);
    pRect(ctx, hx + 2, hy - 2, 1, 2, colors.earInner);
    pRect(ctx, hx + 8, hy - 3, 3, 3, colors.coatShade);
    pRect(ctx, hx + 9, hy - 2, 1, 2, colors.earInner);
  }

  // Eyes & cheeks
  if (sleeping || state === 'yawn' || (state === 'idle' && f === 3)) {
    pRect(ctx, hx + 3, hy + 4, 2, 1, colors.eye);
    pRect(ctx, hx + 8, hy + 4, 2, 1, colors.eye);
  } else {
    pRect(ctx, hx + 3, hy + 3, 2, 2, colors.eye);
    pRect(ctx, hx + 8, hy + 3, 2, 2, colors.eye);
    pRect(ctx, hx + 3, hy + 3, 1, 1, '#FFFFFF');
    pRect(ctx, hx + 8, hy + 3, 1, 1, '#FFFFFF');
  }
  pRect(ctx, hx + 1, hy + 6, 2, 1, colors.cheek);
  pRect(ctx, hx + 9, hy + 6, 2, 1, colors.cheek);
  pRect(ctx, hx + 5, hy + 6, 2, 1, state === 'yawn' ? '#FB7185' : colors.nose);

  // Interactive prop in pixel mode
  if (state === 'play_ball') {
    pRect(ctx, 27, 25 - (f % 2 === 0 ? 2 : 0), 4, 4, colors.accessoryAccent);
  } else if (state === 'chase_butterfly') {
    pRect(ctx, 26, 4 + (f % 2 === 0 ? 2 : 0), 4, 3, '#F9A8D4');
  }

  // Headwear
  if (headwear === 'headphones') {
    pRect(ctx, hx, hy - 2, 12, 2, colors.accessoryAccent);
    pRect(ctx, hx - 2, hy + 2, 2, 5, colors.accessoryAccent);
    pRect(ctx, hx + 12, hy + 2, 2, 5, colors.accessoryAccent);
  } else if (headwear === 'mini_crown') {
    pRect(ctx, hx + 3, hy - 4, 6, 2, '#FACC15');
    pRect(ctx, hx + 3, hy - 6, 1, 2, '#FACC15');
    pRect(ctx, hx + 6, hy - 6, 1, 2, '#FACC15');
    pRect(ctx, hx + 8, hy - 6, 1, 2, '#FACC15');
  } else if (headwear === 'leaf_sprout') {
    pRect(ctx, hx + 6, hy - 3, 1, 3, '#15803D');
    pRect(ctx, hx + 3, hy - 4, 3, 2, '#4ADE80');
    pRect(ctx, hx + 7, hy - 4, 3, 2, '#22C55E');
  } else if (headwear === 'yuzu_citrus') {
    pRect(ctx, hx + 4, hy - 4, 4, 3, '#FB923C');
    pRect(ctx, hx + 6, hy - 5, 2, 1, '#4ADE80');
  } else if (headwear === 'beret') {
    pRect(ctx, hx + 2, hy - 3, 8, 3, colors.accessoryAccent);
  } else if (headwear === 'round_glasses') {
    pRect(ctx, hx + 2, hy + 2, 4, 4, 'rgba(255,255,255,0.3)');
    pRect(ctx, hx + 7, hy + 2, 4, 4, 'rgba(255,255,255,0.3)');
  }
}
