import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type CompanionSpecies =
  | 'mochi_cat'
  | 'shiba_inu'
  | 'capybara'
  | 'axolotl'
  | 'red_panda'
  | 'little_ghost';

export type CompanionMoodState =
  | 'idle'
  | 'focusing'
  | 'break'
  | 'celebrate'
  | 'petted'
  | 'sleepy'
  | 'nudging';

interface CompanionAvatarProps {
  species: string;
  moodState: CompanionMoodState;
  equippedItems: string[];
  pointerNorm: { x: number; y: number };
  speechBubble?: string | null;
  scale?: number;
  calmMode?: boolean;
  onPet?: () => void;
}

export const CompanionAvatar: React.FC<CompanionAvatarProps> = ({
  species,
  moodState,
  equippedItems,
  pointerNorm,
  speechBubble,
  scale = 1,
  calmMode = false,
  onPet,
}) => {
  const [blinking, setBlinking] = useState(false);
  const [hearts, setHearts] = useState<number[]>([]);

  useEffect(() => {
    const id = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 140);
    }, 3600 + Math.random() * 1400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (moodState === 'petted') {
      const stamp = Date.now();
      setHearts((prev) => [...prev.slice(-4), stamp]);
      const t = setTimeout(() => {
        setHearts((prev) => prev.filter((x) => x !== stamp));
      }, 1300);
      return () => clearTimeout(t);
    }
  }, [moodState]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const stamp = Date.now();
    setHearts((prev) => [...prev.slice(-4), stamp]);
    setTimeout(() => {
      setHearts((prev) => prev.filter((x) => x !== stamp));
    }, 1200);
    onPet?.();
  };

  const lookDx = calmMode ? 0 : (pointerNorm.x - 0.5) * 4.5;
  const lookDy = calmMode ? 0 : (pointerNorm.y - 0.5) * 3.0;

  const has = (k: string) => equippedItems.includes(k);

  const palette = (() => {
    switch (species) {
      case 'shiba_inu':
        return { body: '#F4A261', belly: '#FFF3E0', earInner: '#E76F51', cheek: '#FF9EBB' };
      case 'capybara':
        return { body: '#B07D56', belly: '#D8B294', earInner: '#7F5539', cheek: '#FFADAD' };
      case 'axolotl':
        return { body: '#FFB3C6', belly: '#FFE5EC', earInner: '#FF4D6D', cheek: '#FF758F' };
      case 'red_panda':
        return { body: '#E76F51', belly: '#FFF8F0', earInner: '#3D2B24', cheek: '#FF9EBB' };
      case 'little_ghost':
        return { body: '#F8FAFC', belly: '#E2E8F0', earInner: '#A5D8FF', cheek: '#FFA8C5' };
      default: // mochi_cat
        return { body: '#FFF6EE', belly: '#FFFFFF', earInner: '#FFB3C6', cheek: '#FF9EBB' };
    }
  })();

  const animProps = calmMode
    ? {}
    : moodState === 'celebrate'
    ? { y: [0, -16, 0, -10, 0], scale: [1, 1.08, 0.96, 1.05, 1] }
    : moodState === 'petted'
    ? { scale: [1, 1.1, 0.94, 1.04, 1] }
    : { y: [0, -3, 0], scaleY: [1, 0.97, 1] };

  return (
    <div
      className="relative inline-flex flex-col items-center select-none cursor-pointer"
      style={{ transform: `scale(${scale})`, transformOrigin: 'bottom center' }}
      onClick={handleClick}
    >
      {/* Speech Bubble */}
      <AnimatePresence>
        {speechBubble && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.92 }}
            className="mb-2 px-3.5 py-2 rounded-[20px] mochi-widget-surface text-xs font-medium max-w-[210px] text-center shadow-md relative pointer-events-none"
          >
            <span>{speechBubble}</span>
            <div
              className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45"
              style={{ background: 'var(--surface-widget)', borderRight: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Petting Hearts */}
      <div className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2">
        <AnimatePresence>
          {hearts.map((id, i) => (
            <motion.span
              key={id}
              initial={{ opacity: 1, y: 0, x: (i % 2 === 0 ? -10 : 10), scale: 0.7 }}
              animate={{ opacity: 0, y: -38, scale: 1.25 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1 }}
              className="absolute text-sm"
            >
              💗
            </motion.span>
          ))}
        </AnimatePresence>
      </div>

      {/* Articulated SVG Character */}
      <motion.div
        animate={animProps}
        transition={{
          repeat: moodState === 'idle' || moodState === 'focusing' || moodState === 'break' ? Infinity : 1,
          duration: moodState === 'celebrate' || moodState === 'petted' ? 0.75 : 2.8,
          ease: 'easeInOut',
        }}
      >
        <svg width="112" height="106" viewBox="0 0 112 106" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Soft ground shadow */}
          <ellipse cx="56" cy="98" rx="34" ry="6" fill="rgba(59, 43, 37, 0.18)" />

          {/* Species-specific ears / gills / tail */}
          {species === 'axolotl' ? (
            <>
              <path d="M22 46 C8 40, 8 34, 22 36 M20 54 C6 54, 6 48, 20 48 M22 62 C10 66, 12 70, 24 66" stroke={palette.earInner} strokeWidth="5" strokeLinecap="round" />
              <path d="M90 46 C104 40, 104 34, 90 36 M92 54 C106 54, 106 48, 92 48 M90 62 C102 66, 100 70, 88 66" stroke={palette.earInner} strokeWidth="5" strokeLinecap="round" />
            </>
          ) : species === 'little_ghost' ? (
            <circle cx="94" cy="70" r="9" fill="#FFE066" fillOpacity="0.35" />
          ) : (
            <>
              {/* Left & Right Ears */}
              <ellipse cx="32" cy="30" rx={species === 'capybara' ? 7 : 10} ry={species === 'capybara' ? 8 : 14} transform="rotate(-14 32 30)" fill={palette.body} stroke="#4A352D" strokeWidth="2.6" />
              <ellipse cx="80" cy="30" rx={species === 'capybara' ? 7 : 10} ry={species === 'capybara' ? 8 : 14} transform="rotate(14 80 30)" fill={palette.body} stroke="#4A352D" strokeWidth="2.6" />
              <ellipse cx="32" cy="31" rx="5" ry="7" transform="rotate(-14 32 31)" fill={palette.earInner} />
              <ellipse cx="80" cy="31" rx="5" ry="7" transform="rotate(14 80 31)" fill={palette.earInner} />
            </>
          )}

          {/* Wagging tail */}
          {species !== 'little_ghost' && (
            <path d="M84 78 Q103 74 98 58" stroke="#4A352D" strokeWidth="6" strokeLinecap="round" fill="none" />
          )}

          {/* Chubby Mochi Body */}
          {species === 'little_ghost' ? (
            <path
              d="M24 62 C24 34, 88 34, 88 62 L88 90 Q80 96 72 90 Q64 96 56 90 Q48 96 40 90 Q32 96 24 90 Z"
              fill={palette.body}
              stroke="#4A352D"
              strokeWidth="2.6"
            />
          ) : (
            <rect x="22" y="28" width="68" height="66" rx="33" fill={palette.body} stroke="#4A352D" strokeWidth="2.6" />
          )}

          {/* Belly / Muzzle patch */}
          <ellipse cx="56" cy="72" rx="22" ry="16" fill={palette.belly} />

          {/* Red Panda dark eye mask */}
          {species === 'red_panda' && (
            <>
              <ellipse cx="41" cy="54" rx="9" ry="7" fill="#4A2C23" opacity="0.85" />
              <ellipse cx="71" cy="54" rx="9" ry="7" fill="#4A2C23" opacity="0.85" />
            </>
          )}

          {/* Cheeks */}
          <ellipse cx="34" cy="61" rx="6.5" ry="4" fill={palette.cheek} opacity="0.72" />
          <ellipse cx="78" cy="61" rx="6.5" ry="4" fill={palette.cheek} opacity="0.72" />

          {/* Eyes (Blink / Sleepy / Petted Happy Arcs / Cursor-tracking Pupils) */}
          {blinking || moodState === 'sleepy' ? (
            <>
              <path d="M36 53 Q41 57 46 53" stroke="#3B2B25" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <path d="M66 53 Q71 57 76 53" stroke="#3B2B25" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            </>
          ) : moodState === 'petted' || moodState === 'celebrate' ? (
            <>
              <path d="M36 55 Q41 49 46 55" stroke="#3B2B25" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <path d="M66 55 Q71 49 76 55" stroke="#3B2B25" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx={41 + lookDx * 0.4} cy={53 + lookDy * 0.4} r="4.6" fill="#3B2B25" />
              <circle cx={71 + lookDx * 0.4} cy={53 + lookDy * 0.4} r="4.6" fill="#3B2B25" />
              <circle cx={42.4 + lookDx * 0.5} cy={51.4 + lookDy * 0.5} r="1.6" fill="#FFFFFF" />
              <circle cx={72.4 + lookDx * 0.5} cy={51.4 + lookDy * 0.5} r="1.6" fill="#FFFFFF" />
            </>
          )}

          {/* Cute Nose & Mouth */}
          <ellipse cx="56" cy="58" rx="3.2" ry="2.2" fill={species === 'capybara' ? '#4A352D' : '#FF7B9C'} />
          <path d="M51 62 Q56 66 61 62" stroke="#4A352D" strokeWidth="2.2" strokeLinecap="round" fill="none" />

          {/* === EQUIPPED COZY SHOP ACCESSORIES === */}
          {(has('acc_round_glasses') || moodState === 'focusing') && (
            <g stroke="#E89611" strokeWidth="2.2" fill="rgba(255,255,255,0.2)">
              <circle cx="41" cy="53" r="8.5" />
              <circle cx="71" cy="53" r="8.5" />
              <line x1="49.5" y1="53" x2="62.5" y2="53" />
            </g>
          )}

          {has('acc_matcha_scarf') && (
            <g>
              <rect x="30" y="72" width="52" height="10" rx="5" fill="#74C69D" stroke="#4A352D" strokeWidth="2" />
              <rect x="64" y="77" width="11" height="16" rx="4" fill="#52B788" stroke="#4A352D" strokeWidth="2" />
            </g>
          )}

          {has('acc_star_pin') && (
            <polygon points="40,77 42,81 46,81 43,84 44,88 40,85 36,88 37,84 34,81 38,81" fill="#FFD43B" stroke="#4A352D" strokeWidth="1.2" />
          )}

          {has('acc_headphones') && (
            <g>
              <path d="M24 52 C24 22, 88 22, 88 52" stroke="#52B788" strokeWidth="5" fill="none" strokeLinecap="round" />
              <rect x="16" y="46" width="10" height="18" rx="5" fill="#74C69D" stroke="#4A352D" strokeWidth="2" />
              <rect x="86" y="46" width="10" height="18" rx="5" fill="#74C69D" stroke="#4A352D" strokeWidth="2" />
            </g>
          )}

          {has('acc_cozy_beret') && (
            <g>
              <ellipse cx="56" cy="25" rx="22" ry="9" transform="rotate(-8 56 25)" fill="#FF7B9C" stroke="#4A352D" strokeWidth="2.2" />
              <line x1="56" y1="16" x2="58" y2="12" stroke="#4A352D" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          )}

          {has('acc_flower_crown') && (
            <g>
              <circle cx="40" cy="27" r="5" fill="#FF94B2" stroke="#4A352D" strokeWidth="1.4" />
              <circle cx="56" cy="24" r="5.5" fill="#FFD43B" stroke="#4A352D" strokeWidth="1.4" />
              <circle cx="72" cy="27" r="5" fill="#FF94B2" stroke="#4A352D" strokeWidth="1.4" />
            </g>
          )}

          {has('acc_wizard_hat') && (
            <g>
              <ellipse cx="56" cy="27" rx="28" ry="6" fill="#5F3DC4" stroke="#4A352D" strokeWidth="2" />
              <polygon points="36,26 56,2 76,26" fill="#7950F2" stroke="#4A352D" strokeWidth="2" />
              <rect x="44" y="20" width="24" height="5" fill="#FFD43B" />
            </g>
          )}

          {(has('acc_yuzu_citrus') || species === 'capybara') && (
            <g>
              <circle cx="56" cy="21" r="8" fill="#FF9F1C" stroke="#4A352D" strokeWidth="1.8" />
              <ellipse cx="59" cy="13" rx="4" ry="2.2" transform="rotate(-20 59 13)" fill="#52B788" />
            </g>
          )}

          {/* Contextual props for Focusing / Break / Sleepy */}
          {moodState === 'focusing' && (
            <g>
              <rect x="35" y="79" width="42" height="20" rx="4" fill="#A5D8FF" stroke="#4A352D" strokeWidth="2" />
              <circle cx="56" cy="89" r="3" fill="#FFFFFF" />
            </g>
          )}
          {moodState === 'break' && (
            <g>
              <rect x="66" y="75" width="16" height="14" rx="4" fill="#FFFFFF" stroke="#4A352D" strokeWidth="2" />
              <rect x="68" y="76" width="12" height="4" rx="2" fill="#74C69D" />
            </g>
          )}
          {moodState === 'sleepy' && (
            <text x="82" y="34" fontSize="14" fontWeight="bold" fill="#74C0FC">
              Zzz
            </text>
          )}
        </svg>
      </motion.div>
    </div>
  );
};
