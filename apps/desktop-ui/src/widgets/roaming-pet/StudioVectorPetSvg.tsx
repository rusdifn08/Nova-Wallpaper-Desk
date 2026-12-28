import React from 'react';
import type {
  PetAuraId,
  PetHeadwearId,
  PetNeckwearId,
  PetSpeciesId,
  ResolvedPetColors,
} from './petCustomization';

export type StudioPetState = 'walk' | 'idle' | 'sit' | 'sleep' | 'groom' | 'celebrate';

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
 * High-craft articulated SVG illustration (`viewBox="0 0 96 96"`) for all 10
 * customizable companion species, headwear, neckwear, and animated vector auras.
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
  const sleeping = state === 'sleep';
  const sitting = state === 'sit' || state === 'groom';
  const celebrating = state === 'celebrate';
  const walking = state === 'walk';

  const breath = Math.sin(phase * 1.4) * (sleeping ? 1.3 : 1.0);
  const walkBob = walking ? Math.abs(Math.sin(phase * 4.2)) * -3.5 : 0;
  const celebJump = celebrating ? Math.abs(Math.sin(phase * 6.5)) * -10 : 0;
  const bodyY = walkBob + celebJump;
  const tailSwing = sleeping
    ? Math.sin(phase * 0.9) * 3
    : Math.sin(phase * (celebrating ? 7 : walking ? 4.4 : 2.1)) * (celebrating ? 12 : 8);
  const strideA = walking ? Math.sin(phase * 4.2) * 5.5 : 0;
  const strideB = walking ? -Math.sin(phase * 4.2) * 5.5 : 0;
  const earTwitch = Math.sin(phase * 1.8) > 0.92 ? -4 : 0;
  const groomPaw = state === 'groom' ? Math.sin(phase * 5.5) * 4 : 0;

  const lx = Math.max(-2.2, Math.min(2.2, lookOffset.x * 2.2));
  const ly = Math.max(-1.6, Math.min(1.6, lookOffset.y * 1.6));

  const gradId = `petGrad-${speciesId}`;
  const headCenter = sleeping ? { x: 56, y: 58 } : sitting ? { x: 51, y: 38 } : { x: 57, y: 40 };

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

      {/* === SOFT GROUND SHADOW === */}
      <ellipse
        cx={sleeping ? 49 : 48}
        cy="83"
        rx={sleeping ? 28 : sitting ? 21 : 25 - Math.min(5, Math.abs(celebJump) * 0.45)}
        ry={sleeping ? 5.5 : 5}
        fill="rgba(28, 19, 15, 0.2)"
      />

      {/* === MAIN BODY GROUP === */}
      <g transform={`translate(0 ${bodyY.toFixed(2)})`}>
        {/* === TAIL === */}
        {speciesId === 'pastel_bunny' ? (
          <circle
            cx={sitting ? 26 : 21}
            cy={sleeping ? 66 : sitting ? 68 : 60}
            r="6.5"
            fill="#FFFFFF"
            stroke={colors.outline}
            strokeWidth="2.1"
          />
        ) : speciesId === 'capybara' ? null : speciesId === 'shiba_inu' ? (
          <path
            d={`M28 56 C14 52, 12 36, ${25 + tailSwing * 0.3} ${38 + tailSwing * 0.15} C31 40, 29 48, 25 49`}
            stroke={colors.outline}
            strokeWidth="11"
            strokeLinecap="round"
            fill="none"
          />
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
          /* Plush feline wagging tail */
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
        {speciesId === 'shiba_inu' && (
          <path
            d={`M28 56 C14 52, 12 36, ${25 + tailSwing * 0.3} ${38 + tailSwing * 0.15} C31 40, 29 48, 25 49`}
            stroke={colors.coat}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* === BACK LEGS (walk stride) === */}
        {!sleeping && !sitting && (
          <g>
            <rect
              x={30 + strideB}
              y={66}
              width="9"
              height="15"
              rx="4.5"
              fill={colors.coatShade}
              stroke={colors.outline}
              strokeWidth="2.1"
            />
            <rect
              x={52 + strideA}
              y={66}
              width="9"
              height="15"
              rx="4.5"
              fill={colors.coatShade}
              stroke={colors.outline}
              strokeWidth="2.1"
            />
          </g>
        )}

        {/* === TORSO BODY === */}
        {sleeping ? (
          <ellipse
            cx="46"
            cy={68 + breath * 0.4}
            rx="24"
            ry={14 - breath * 0.3}
            fill={`url(#${gradId})`}
            stroke={colors.outline}
            strokeWidth="2.3"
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
            x="25"
            y={50 + breath * 0.5}
            width="43"
            height={23 - breath * 0.3}
            rx="11.5"
            fill={`url(#${gradId})`}
            stroke={colors.outline}
            strokeWidth="2.3"
          />
        )}

        {/* Belly / Chest Patch */}
        {!sleeping && (
          <ellipse
            cx={sitting ? 50 : 50}
            cy={sitting ? 66 : 66}
            rx={sitting ? 10 : 12}
            ry={sitting ? 9 : 5.5}
            fill={colors.belly}
            opacity="0.92"
          />
        )}

        {/* Coat Markings on Body */}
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

        {/* === FRONT LEGS / PAWS === */}
        {!sleeping && !sitting && (
          <g>
            <rect
              x={33 + strideA}
              y={67}
              width="9.5"
              height="15.5"
              rx="4.8"
              fill={speciesId === 'siamese_cat' ? colors.markings : colors.coat}
              stroke={colors.outline}
              strokeWidth="2.1"
            />
            <rect
              x={55 + strideB}
              y={67}
              width="9.5"
              height="15.5"
              rx="4.8"
              fill={speciesId === 'siamese_cat' ? colors.markings : colors.coat}
              stroke={colors.outline}
              strokeWidth="2.1"
            />
            <ellipse cx={37.7 + strideA} cy="80.5" rx="3.4" ry="2" fill={colors.belly} />
            <ellipse cx={59.7 + strideB} cy="80.5" rx="3.4" ry="2" fill={colors.belly} />
          </g>
        )}
        {sitting && (
          <g>
            <ellipse cx="42" cy="80" rx="5.5" ry="4" fill={speciesId === 'siamese_cat' ? colors.markings : colors.belly} stroke={colors.outline} strokeWidth="2.1" />
            {state === 'groom' ? (
              <ellipse
                cx="61"
                cy={49 + groomPaw}
                rx="4.8"
                ry="5.5"
                fill={colors.belly}
                stroke={colors.outline}
                strokeWidth="2.1"
              />
            ) : (
              <ellipse cx="56" cy="80" rx="5.5" ry="4" fill={speciesId === 'siamese_cat' ? colors.markings : colors.belly} stroke={colors.outline} strokeWidth="2.1" />
            )}
          </g>
        )}

        {/* === NECKWEAR (drawn cleanly under head) === */}
        {!sleeping && neckwear !== 'none' && (
          <g transform={`translate(${sitting ? 48 : 53} ${sitting ? 52 : 53})`}>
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
        )}

        {/* === HEAD GROUP === */}
        <g transform={`translate(${headCenter.x} ${headCenter.y + breath * 0.5})`}>
          {/* Ears */}
          {speciesId === 'pastel_bunny' ? (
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
          ) : (
            <g>
              <path
                d="M-16 -6 L-18 -21 Q-16 -24 -12 -22 L-4 -14 Z"
                transform={`rotate(${earTwitch} -12 -12)`}
                fill={speciesId === 'siamese_cat' || speciesId === 'woodland_fox' ? colors.markings : colors.coat}
                stroke={colors.outline}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path d="M-14 -8 L-15 -17 L-8 -12 Z" transform={`rotate(${earTwitch} -12 -12)`} fill={colors.earInner} />
              <path
                d="M16 -6 L18 -21 Q16 -24 12 -22 L4 -14 Z"
                fill={speciesId === 'siamese_cat' || speciesId === 'calico_cat' || speciesId === 'woodland_fox' ? colors.markings : colors.coat}
                stroke={colors.outline}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path d="M14 -8 L15 -17 L8 -12 Z" fill={colors.earInner} />
            </g>
          )}

          {/* Head Silhouette */}
          {speciesId === 'capybara' ? (
            <rect x="-18" y="-14" width="38" height="28" rx="13" fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.3" />
          ) : (
            <ellipse cx="0" cy="0" rx="20" ry="16.5" fill={`url(#${gradId})`} stroke={colors.outline} strokeWidth="2.3" />
          )}

          {/* Species Facial Masks & Markings */}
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
          {(speciesId === 'shiba_inu' || speciesId === 'woodland_fox' || speciesId === 'red_panda') && (
            <>
              <ellipse cx="2" cy="7" rx="13" ry="7.5" fill={colors.belly === '#3D2620' ? '#FFF8F0' : colors.belly} opacity="0.95" />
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

          {/* Soft Blush Cheeks */}
          <ellipse cx="-7.5" cy="5.5" rx="4.2" ry="2.5" fill={colors.cheek} opacity="0.68" />
          <ellipse cx="12.5" cy="5.5" rx="4.2" ry="2.5" fill={colors.cheek} opacity="0.68" />

          {/* Eyes */}
          {sleeping || blinking ? (
            <g stroke={colors.outline} strokeWidth="2.2" strokeLinecap="round" fill="none">
              <path d="M-7 1 Q-3.5 4.2 0 1" />
              <path d="M6.5 1 Q10 4.2 13.5 1" />
            </g>
          ) : celebrating ? (
            <g stroke={colors.outline} strokeWidth="2.3" strokeLinecap="round" fill="none">
              <path d="M-7.5 2 Q-3.5 -3.5 0.5 2" />
              <path d="M6 2 Q10 -3.5 14 2" />
            </g>
          ) : (
            <g>
              <circle cx={-3.5 + lx} cy={0.5 + ly} r="3.4" fill={colors.eye} />
              <circle cx={10.2 + lx} cy={0.5 + ly} r="3.4" fill={colors.eye} />
              <circle cx={-4.4 + lx} cy={-0.6 + ly} r="1.2" fill="#FFFFFF" />
              <circle cx={9.3 + lx} cy={-0.6 + ly} r="1.2" fill="#FFFFFF" />
            </g>
          )}

          {/* Nose & Mouth */}
          <ellipse cx="4.8" cy="4.8" rx="2.6" ry="1.8" fill={colors.nose} />
          <path d="M1.2 8 Q4.8 10.6 8.4 8" stroke={colors.outline} strokeWidth="1.6" strokeLinecap="round" fill="none" />

          {/* Fine Feline Whiskers */}
          {isCat && (
            <g stroke={colors.outline} strokeWidth="1.1" strokeLinecap="round" opacity="0.55">
              <line x1="-11" y1="5" x2="-21" y2="3.5" />
              <line x1="-11" y1="7.5" x2="-21" y2="8.5" />
              <line x1="15" y1="5" x2="24" y2="3.5" />
              <line x1="15" y1="7.5" x2="24" y2="8.5" />
            </g>
          )}

          {/* === HEADWEAR ACCESSORIES === */}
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
        </g>
      </g>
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
 * Refined 32x32 crisp pixel-art sprite renderer with customizable coat palette,
 * accessories (headphones, beret, crown, sprout, glasses), and collar/scarf.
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
  const bob = state === 'walk' && f % 2 === 1 ? -1 : state === 'celebrate' ? (f % 2 === 0 ? -3 : -1) : 0;
  const sleeping = state === 'sleep';
  const sitting = state === 'sit' || state === 'groom';
  const tailWag = sleeping ? 0 : f % 2 === 0 ? 0 : -2;

  // Tail
  if (speciesId === 'pastel_bunny') {
    pRect(ctx, 5, 21 + bob, 3, 3, '#FFFFFF');
  } else if (speciesId !== 'capybara') {
    pRect(ctx, 4, 15 + bob + tailWag, 3, 6, colors.coatShade);
    pRect(ctx, 3, 13 + bob + tailWag, 3, 3, speciesId === 'woodland_fox' ? '#FFFFFF' : colors.markings);
  }

  // Body
  if (sleeping) {
    pRect(ctx, 7, 20, 17, 7, colors.coat);
    pRect(ctx, 8, 19, 15, 2, colors.coatShade);
    pRect(ctx, 11, 25, 9, 2, colors.belly);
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
  if (!sleeping) {
    if (sitting) {
      pRect(ctx, 10, 27, 4, 2, colors.belly);
      pRect(ctx, 16, 27, 4, 2, colors.belly);
    } else {
      const a = state === 'walk' && f < 2 ? -1 : 0;
      const b = state === 'walk' && f >= 2 ? -1 : 0;
      pRect(ctx, 9, 25 + a, 3, 4, colors.coatShade);
      pRect(ctx, 13, 25 + b, 3, 4, colors.belly);
      pRect(ctx, 17, 25 + a, 3, 4, colors.coatShade);
      pRect(ctx, 20, 25 + b, 3, 4, colors.belly);
    }
  }

  // Neckwear
  if (!sleeping && neckwear !== 'none') {
    pRect(ctx, 12, 17 + bob, 12, 2, colors.accessoryAccent);
    if (neckwear === 'bell_collar') pRect(ctx, 19, 19 + bob, 2, 2, '#FACC15');
    if (neckwear === 'knitted_scarf') pRect(ctx, 18, 19 + bob, 3, 5, colors.accessoryAccent);
    if (neckwear === 'bowtie') pRect(ctx, 17, 18 + bob, 4, 2, colors.accessoryAccent);
  }

  // Head
  const hx = 14;
  const hy = (sleeping ? 15 : 8) + bob;
  pRect(ctx, hx, hy, 12, 10, colors.coat);
  pRect(ctx, hx + 2, hy + 6, 8, 4, colors.belly);

  // Ears
  if (speciesId === 'pastel_bunny') {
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
  if (sleeping || (state === 'idle' && f === 3)) {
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
  pRect(ctx, hx + 5, hy + 6, 2, 1, colors.nose);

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
