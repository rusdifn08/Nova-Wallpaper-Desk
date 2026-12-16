import React, { useMemo } from 'react';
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
 */
export function getThemePhotoSlotSpecs(theme: ThemeDef): PhotoSlotSpec[] {
  const layout = theme.photoLayout ?? 'none';
  switch (layout) {
    case 'strip_plus_twine7':
      return [
        // Vertical 3-photo strip anchored left-center
        { slotKey: 'strip_1', frameStyle: 'photobooth_strip_cell', rotationDeg: -2, xRatio: 0.25, yRatio: 0.14, widthPx: 112, heightPx: 92 },
        { slotKey: 'strip_2', frameStyle: 'photobooth_strip_cell', rotationDeg: -2, xRatio: 0.25, yRatio: 0.30, widthPx: 112, heightPx: 92 },
        { slotKey: 'strip_3', frameStyle: 'photobooth_strip_cell', rotationDeg: -2, xRatio: 0.25, yRatio: 0.46, widthPx: 112, heightPx: 92 },
        // 4 hanging Polaroids on top twine string
        { slotKey: 'twine_1', frameStyle: 'twine_clothespin', rotationDeg: -4, xRatio: 0.38, yRatio: 0.08, widthPx: 122, heightPx: 108, defaultCaption: 'momen 1 ✨' },
        { slotKey: 'twine_2', frameStyle: 'twine_clothespin', rotationDeg: 3, xRatio: 0.50, yRatio: 0.10, widthPx: 122, heightPx: 108, defaultCaption: 'momen 2' },
        { slotKey: 'twine_3', frameStyle: 'twine_clothespin', rotationDeg: -2.5, xRatio: 0.62, yRatio: 0.09, widthPx: 122, heightPx: 108, defaultCaption: 'liburan!' },
        { slotKey: 'twine_4', frameStyle: 'twine_clothespin', rotationDeg: 4, xRatio: 0.74, yRatio: 0.08, widthPx: 122, heightPx: 108, defaultCaption: 'kenangan' },
      ];
    case 'gallery6':
      return [
        { slotKey: 'gal_1', frameStyle: 'polaroid_single', rotationDeg: -2, xRatio: 0.35, yRatio: 0.10, widthPx: 132, heightPx: 114, defaultCaption: 'memori #1' },
        { slotKey: 'gal_2', frameStyle: 'polaroid_single', rotationDeg: 1.5, xRatio: 0.49, yRatio: 0.08, widthPx: 132, heightPx: 114, defaultCaption: 'memori #2' },
        { slotKey: 'gal_3', frameStyle: 'polaroid_single', rotationDeg: 3, xRatio: 0.63, yRatio: 0.10, widthPx: 132, heightPx: 114, defaultCaption: 'memori #3' },
        { slotKey: 'gal_4', frameStyle: 'polaroid_single', rotationDeg: 2, xRatio: 0.35, yRatio: 0.42, widthPx: 132, heightPx: 114, defaultCaption: 'memori #4' },
        { slotKey: 'gal_5', frameStyle: 'polaroid_single', rotationDeg: -1.5, xRatio: 0.49, yRatio: 0.40, widthPx: 132, heightPx: 114, defaultCaption: 'memori #5' },
        { slotKey: 'gal_6', frameStyle: 'polaroid_single', rotationDeg: -3, xRatio: 0.63, yRatio: 0.42, widthPx: 132, heightPx: 114, defaultCaption: 'memori #6' },
      ];
    case 'newyear3':
      return [
        { slotKey: 'twine_1', frameStyle: 'twine_clothespin', rotationDeg: -3.5, xRatio: 0.36, yRatio: 0.10, widthPx: 132, heightPx: 116, defaultCaption: 'harapan #1' },
        { slotKey: 'twine_2', frameStyle: 'twine_clothespin', rotationDeg: 2, xRatio: 0.50, yRatio: 0.12, widthPx: 132, heightPx: 116, defaultCaption: 'momen emas' },
        { slotKey: 'twine_3', frameStyle: 'twine_clothespin', rotationDeg: -2, xRatio: 0.64, yRatio: 0.10, widthPx: 132, heightPx: 116, defaultCaption: 'tahun baru ✨' },
      ];
    case 'polaroid2':
      return [
        { slotKey: 'polaroid_1', frameStyle: 'polaroid_single', rotationDeg: -3.5, xRatio: 0.37, yRatio: 0.12, widthPx: 146, heightPx: 130, defaultCaption: 'kenangan manis' },
        { slotKey: 'polaroid_2', frameStyle: 'polaroid_single', rotationDeg: 3.5, xRatio: 0.54, yRatio: 0.15, widthPx: 146, heightPx: 130, defaultCaption: 'hari spesial ♥' },
      ];
    case 'polaroid1':
      return [
        { slotKey: 'polaroid_main', frameStyle: 'polaroid_single', rotationDeg: -2.5, xRatio: 0.42, yRatio: 0.14, widthPx: 158, heightPx: 142, defaultCaption: 'favoritku ✨' },
      ];
    default:
      return [];
  }
}

export const PhotoWallBoardLayer: React.FC<{
  theme: ThemeDef;
  safeBounds: SafeBounds;
}> = ({ theme, safeBounds }) => {
  const { settings, userPhotos, photoSlots } = useMochiStore();

  const specs = useMemo(() => getThemePhotoSlotSpecs(theme), [theme]);
  if (!settings?.visibility.wallpaper.photo_wall || specs.length === 0) {
    return null;
  }

  const slotMap = new Map(
    photoSlots.filter((s) => s.theme_id === theme.id).map((s) => [s.slot_key, s]),
  );
  const photoMap = new Map(userPhotos.map((p) => [p.id, p]));

  const hasTwine =
    theme.photoLayout === 'strip_plus_twine7' || theme.photoLayout === 'newyear3';
  const hasStripBacking = theme.photoLayout === 'strip_plus_twine7';

  return (
    <div
      className="pointer-events-none absolute z-10"
      style={{
        left: `${safeBounds.x}px`,
        top: `${safeBounds.y}px`,
        width: `${safeBounds.width}px`,
        height: `${safeBounds.height}px`,
      }}
    >
      {/* Curved Catenary Twine Rope across top photo zone */}
      {hasTwine && (
        <svg
          className="absolute left-[34%] top-[6%] w-[54%] h-14 overflow-visible pointer-events-none"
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
            left: '24%',
            top: '12%',
            width: '128px',
            height: '390px',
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
      {specs.map((spec) => {
        const slot = slotMap.get(spec.slotKey);
        const photo = slot?.photo_id ? photoMap.get(slot.photo_id) : undefined;
        return (
          <div
            key={`${theme.id}:${spec.slotKey}`}
            className="pointer-events-auto absolute"
            style={{
              left: `${Math.round(spec.xRatio * Math.max(320, safeBounds.width - spec.widthPx))}px`,
              top: `${Math.round(spec.yRatio * Math.max(240, safeBounds.height - spec.heightPx))}px`,
            }}
          >
            <InteractivePhotoFrame
              themeId={theme.id}
              slotKey={spec.slotKey}
              frameStyle={spec.frameStyle}
              rotationDeg={spec.rotationDeg}
              slot={slot}
              photo={photo}
              widthPx={spec.widthPx}
              heightPx={spec.heightPx}
              defaultCaption={spec.defaultCaption}
            />
          </div>
        );
      })}
    </div>
  );
};
