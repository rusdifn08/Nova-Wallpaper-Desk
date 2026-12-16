import React, { useEffect, useMemo, useState } from 'react';
import type { PhotoFrameSlot, UserPhoto } from '../../bindings';
import { StarPushPinSvg } from '../../components/craft/CraftHardware';
import type { SafeBounds } from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';
import type { ThemeDef } from '../../themes/themeCatalog';
import { InteractivePhotoFrame } from './InteractivePhotoFrame';

export interface PhotoSlotSpec {
  slotKey: string;
  frameStyle: string;
  rotationDeg: number;
  xRatio: number;
  yRatio: number;
  widthPx: number;
  heightPx: number;
  defaultCaption?: string;
}

/**
 * Returns deterministic curated photo frame positions for a given theme so both
 * `PhotoWallBoardLayer` and `shuffleThemePhotoSlots` stay aligned.
 * Themes without a specialized gallery layout still display a clean 2-frame
 * personal Polaroid showcase in the protected center breathing room!
 */
export function getThemePhotoSlotSpecs(theme: ThemeDef): PhotoSlotSpec[] {
  const layout = theme.photoLayout ?? 'none';
  switch (layout) {
    case 'strip_plus_twine7':
      return [
        // Vertical 3-photo strip anchored left-center
        { slotKey: 'strip_1', frameStyle: 'photobooth_strip_cell', rotationDeg: -2, xRatio: 0.28, yRatio: 0.14, widthPx: 108, heightPx: 88 },
        { slotKey: 'strip_2', frameStyle: 'photobooth_strip_cell', rotationDeg: -2, xRatio: 0.28, yRatio: 0.31, widthPx: 108, heightPx: 88 },
        { slotKey: 'strip_3', frameStyle: 'photobooth_strip_cell', rotationDeg: -2, xRatio: 0.28, yRatio: 0.48, widthPx: 108, heightPx: 88 },
        // 4 hanging Polaroids on top twine string
        { slotKey: 'twine_1', frameStyle: 'twine_clothespin', rotationDeg: -4, xRatio: 0.39, yRatio: 0.09, widthPx: 118, heightPx: 102, defaultCaption: 'momen 1 ✨' },
        { slotKey: 'twine_2', frameStyle: 'twine_clothespin', rotationDeg: 3, xRatio: 0.50, yRatio: 0.11, widthPx: 118, heightPx: 102, defaultCaption: 'momen 2' },
        { slotKey: 'twine_3', frameStyle: 'twine_clothespin', rotationDeg: -2.5, xRatio: 0.61, yRatio: 0.10, widthPx: 118, heightPx: 102, defaultCaption: 'liburan!' },
        { slotKey: 'twine_4', frameStyle: 'twine_clothespin', rotationDeg: 4, xRatio: 0.70, yRatio: 0.09, widthPx: 118, heightPx: 102, defaultCaption: 'kenangan' },
      ];
    case 'gallery6':
      return [
        { slotKey: 'gal_1', frameStyle: 'polaroid_single', rotationDeg: -2, xRatio: 0.34, yRatio: 0.11, widthPx: 124, heightPx: 104, defaultCaption: 'memori #1' },
        { slotKey: 'gal_2', frameStyle: 'polaroid_single', rotationDeg: 1.5, xRatio: 0.46, yRatio: 0.09, widthPx: 124, heightPx: 104, defaultCaption: 'memori #2' },
        { slotKey: 'gal_3', frameStyle: 'polaroid_single', rotationDeg: 3, xRatio: 0.58, yRatio: 0.11, widthPx: 124, heightPx: 104, defaultCaption: 'memori #3' },
        { slotKey: 'gal_4', frameStyle: 'polaroid_single', rotationDeg: 2, xRatio: 0.34, yRatio: 0.44, widthPx: 124, heightPx: 104, defaultCaption: 'memori #4' },
        { slotKey: 'gal_5', frameStyle: 'polaroid_single', rotationDeg: -1.5, xRatio: 0.46, yRatio: 0.42, widthPx: 124, heightPx: 104, defaultCaption: 'memori #5' },
        { slotKey: 'gal_6', frameStyle: 'polaroid_single', rotationDeg: -3, xRatio: 0.58, yRatio: 0.44, widthPx: 124, heightPx: 104, defaultCaption: 'memori #6' },
      ];
    case 'newyear3':
      return [
        { slotKey: 'twine_1', frameStyle: 'twine_clothespin', rotationDeg: -3.5, xRatio: 0.34, yRatio: 0.12, widthPx: 124, heightPx: 106, defaultCaption: 'harapan #1' },
        { slotKey: 'twine_2', frameStyle: 'twine_clothespin', rotationDeg: 2, xRatio: 0.47, yRatio: 0.14, widthPx: 124, heightPx: 106, defaultCaption: 'momen emas' },
        { slotKey: 'twine_3', frameStyle: 'twine_clothespin', rotationDeg: -2, xRatio: 0.60, yRatio: 0.12, widthPx: 124, heightPx: 106, defaultCaption: 'tahun baru ✨' },
      ];
    case 'polaroid2':
      return [
        { slotKey: 'polaroid_1', frameStyle: 'polaroid_single', rotationDeg: -3.5, xRatio: 0.35, yRatio: 0.50, widthPx: 134, heightPx: 114, defaultCaption: 'kenangan manis' },
        { slotKey: 'polaroid_2', frameStyle: 'polaroid_single', rotationDeg: 3.5, xRatio: 0.54, yRatio: 0.52, widthPx: 134, heightPx: 114, defaultCaption: 'hari spesial ♥' },
      ];
    case 'polaroid1':
      return [
        { slotKey: 'polaroid_main', frameStyle: 'polaroid_single', rotationDeg: -2.5, xRatio: 0.43, yRatio: 0.50, widthPx: 148, heightPx: 124, defaultCaption: 'favoritku ✨' },
      ];
    case 'none':
    default:
      // Always-visible clean 2-frame personal Polaroid showcase in protected center breathing zone
      return [
        { slotKey: 'polaroid_1', frameStyle: 'polaroid_single', rotationDeg: -3, xRatio: 0.34, yRatio: 0.56, widthPx: 134, heightPx: 112, defaultCaption: 'foto kita ✨' },
        { slotKey: 'polaroid_2', frameStyle: 'polaroid_single', rotationDeg: 2.5, xRatio: 0.52, yRatio: 0.58, widthPx: 134, heightPx: 112, defaultCaption: 'kenangan ♥' },
      ];
  }
}

const TRANSFORMS_KEY = 'novadesk_photo_frame_transforms';
type FrameRect = { x: number; y: number; w: number; h: number };

function loadTransforms(): Record<string, FrameRect> {
  try {
    const raw = localStorage.getItem(TRANSFORMS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, FrameRect>) : {};
  } catch {
    return {};
  }
}

export const PhotoWallBoardLayer: React.FC<{
  theme: ThemeDef;
  safeBounds: SafeBounds;
}> = ({ theme }) => {
  const { settings, userPhotos, photoSlots } = useMochiStore();
  const [vp, setVp] = useState(() => ({
    width: Math.max(800, window.innerWidth || 1280),
    height: Math.max(540, window.innerHeight || 720),
  }));

  const [transforms, setTransforms] = useState<Record<string, FrameRect>>(loadTransforms);

  const updateTransform = (themeKey: string, slotKey: string, rect: FrameRect | null) => {
    const sharedKey = `slot:${slotKey}`;
    setTransforms((cur) => {
      const next = { ...cur };
      if (rect) {
        next[themeKey] = rect;
        next[sharedKey] = rect;
      } else {
        delete next[themeKey];
        delete next[sharedKey];
      }
      try {
        localStorage.setItem(TRANSFORMS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const onResize = () => {
      setVp({
        width: Math.max(800, window.innerWidth || 1280),
        height: Math.max(540, window.innerHeight || 720),
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const specs = useMemo(() => getThemePhotoSlotSpecs(theme), [theme]);
  if (settings?.visibility.wallpaper.photo_wall === false || specs.length === 0) {
    return null;
  }

  const exactThemeSlotMap = new Map<string, PhotoFrameSlot>(
    photoSlots.filter((s) => s.theme_id === theme.id).map((s) => [s.slot_key, s]),
  );
  const photoMap = new Map<string, UserPhoto>(userPhotos.map((p) => [p.id, p]));

  // Global cross-theme photo & slot fallbacks so personal photos NEVER disappear when switching themes
  const sortedSlotsDesc = [...photoSlots].sort((a, b) => (b.updated_at ?? 0) - (a.updated_at ?? 0));
  const globalSlotByKey = new Map<string, PhotoFrameSlot>();
  const globalAssignedPhotos: UserPhoto[] = [];
  const seenPhotoIds = new Set<string>();
  for (const s of sortedSlotsDesc) {
    if (s.photo_id && !globalSlotByKey.has(s.slot_key)) {
      globalSlotByKey.set(s.slot_key, s);
    }
    if (s.photo_id && !seenPhotoIds.has(s.photo_id)) {
      const p = photoMap.get(s.photo_id);
      if (p) {
        globalAssignedPhotos.push(p);
        seenPhotoIds.add(s.photo_id);
      }
    }
  }
  for (const p of userPhotos) {
    if (!seenPhotoIds.has(p.id)) {
      globalAssignedPhotos.push(p);
      seenPhotoIds.add(p.id);
    }
  }

  const hasTwine =
    theme.photoLayout === 'strip_plus_twine7' || theme.photoLayout === 'newyear3';
  const hasStripBacking = theme.photoLayout === 'strip_plus_twine7';

  // Keep photo frames cleanly inside the center breathing zone, never colliding with left/right Bento columns
  const sideColReserve = Math.round(Math.max(256, Math.min(296, vp.width * 0.215))) + 30;
  const frameScale = vp.width < 1180 ? 0.86 : 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Curved Catenary Twine Rope across top photo zone */}
      {hasTwine && (
        <svg
          className="absolute left-[34%] top-[6%] w-[36%] h-14 overflow-visible pointer-events-none"
          viewBox="0 0 600 60"
          preserveAspectRatio="none"
        >
          <path
            d="M 0 12 Q 300 48 600 10"
            stroke="var(--twine-rope-color, #8C6239)"
            strokeWidth="2.5"
            strokeDasharray="6 3"
            fill="none"
          />
        </svg>
      )}

      {/* Photobooth Strip Paper Backing */}
      {hasStripBacking && (
        <div
          className="absolute bg-[#FFFDF8] border border-black/10 rounded-sm shadow-md pointer-events-none"
          style={{
            left: `${Math.max(sideColReserve, Math.round(vp.width * 0.27))}px`,
            top: '12%',
            width: `${Math.round(124 * frameScale)}px`,
            height: `${Math.round(360 * frameScale)}px`,
            transform: 'rotate(-2deg)',
          }}
        >
          <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
            <StarPushPinSvg color="#FF5C77" />
          </div>
          <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2">
            <StarPushPinSvg color="#38BDF8" />
          </div>
          <div
            className="absolute bottom-2 inset-x-0 text-center text-[11px] font-bold text-[#6B5344]"
            style={{ fontFamily: 'var(--font-handwriting, Caveat, cursive)' }}
          >
            photo strip ★
          </div>
        </div>
      )}

      {/* Individual Interactive Photo Frames */}
      {specs.map((spec, idx) => {
        const exactSlot = exactThemeSlotMap.get(spec.slotKey);
        const fallbackSlot = exactSlot ? undefined : globalSlotByKey.get(spec.slotKey);
        const slot = exactSlot ?? fallbackSlot;
        let photo: UserPhoto | undefined;
        if (exactSlot) {
          // If exactSlot exists with photo_id === null, user explicitly cleared this frame
          photo = exactSlot.photo_id ? photoMap.get(exactSlot.photo_id) : undefined;
        } else if (fallbackSlot?.photo_id) {
          photo = photoMap.get(fallbackSlot.photo_id);
        } else {
          photo = globalAssignedPhotos[idx];
        }
        const scaledW = Math.round(spec.widthPx * frameScale);
        const scaledH = Math.round(spec.heightPx * frameScale);
        const minLeft = sideColReserve;
        const maxLeft = Math.max(minLeft, vp.width - sideColReserve - scaledW);
        const rawLeft = Math.round(spec.xRatio * vp.width);
        const tKey = `${theme.id}:${spec.slotKey}`;
        const sharedKey = `slot:${spec.slotKey}`;
        const saved = transforms[tKey] ?? transforms[sharedKey];
        const frameW = saved ? saved.w : scaledW;
        const frameH = saved ? saved.h : scaledH;
        const clampedLeft = saved
          ? Math.max(8, Math.min(vp.width - frameW - 8, saved.x))
          : Math.max(minLeft, Math.min(maxLeft, rawLeft));

        const minTop = 56;
        const maxTop = Math.max(minTop, vp.height - 96 - scaledH);
        const rawTop = Math.round(spec.yRatio * vp.height);
        const clampedTop = saved
          ? Math.max(48, Math.min(vp.height - frameH - 52, saved.y))
          : Math.max(minTop, Math.min(maxTop, rawTop));

        return (
          <div
            key={`${theme.id}:${spec.slotKey}`}
            className="pointer-events-auto absolute"
            style={{
              left: `${clampedLeft}px`,
              top: `${clampedTop}px`,
            }}
          >
            <InteractivePhotoFrame
              themeId={theme.id}
              slotKey={spec.slotKey}
              frameStyle={spec.frameStyle}
              rotationDeg={spec.rotationDeg}
              slot={slot}
              photo={photo}
              widthPx={frameW}
              heightPx={frameH}
              defaultCaption={spec.defaultCaption}
              posX={clampedLeft}
              posY={clampedTop}
              onMoveResize={(r) => updateTransform(tKey, spec.slotKey, r)}
              onResetTransform={() => updateTransform(tKey, spec.slotKey, null)}
            />
          </div>
        );
      })}
    </div>
  );
};
