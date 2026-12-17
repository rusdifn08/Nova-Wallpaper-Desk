import type { ThemeDef } from '../../themes/themeCatalog';

export type DropFxKind =
  | 'peg_bounce'
  | 'kawaii_jelly'
  | 'pixel_ripple'
  | 'aero_bubbles'
  | 'none';

export interface DragPhysicsStrategy {
  profileId: string;
  intensity: 'off' | 'subtle' | 'normal' | 'expressive';
  snapMode: 'pegboard' | 'pixel_4px' | 'grid_8px';
  liftScale: number;
  maxTiltDeg: number;
  tiltMultiplier: number;
  specularTilt3d: boolean;
  dropFx: DropFxKind;
  dropAnimClass: string;
  liftSfx: string;
  dropSfx: string;
  computeTilt: (vx: number) => number;
}

export function resolveDragPhysicsStrategy(
  theme: ThemeDef,
  rawIntensity: string | undefined,
  paused: boolean,
): DragPhysicsStrategy {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const intensity: DragPhysicsStrategy['intensity'] =
    prefersReduced || paused || rawIntensity === 'off'
      ? 'off'
      : rawIntensity === 'subtle' || rawIntensity === 'expressive'
      ? rawIntensity
      : 'normal';

  const scaleFactor =
    intensity === 'off' ? 0 : intensity === 'subtle' ? 0.5 : intensity === 'expressive' ? 1.35 : 1.0;

  const profileId =
    theme.dragPhysicsProfile ??
    (theme.hasPegboardSnap
      ? 'peg_magnetic_soft'
      : theme.category === 'anime'
      ? 'kawaii_petal_drift'
      : 'bento_flip_swap');

  const isOff = intensity === 'off';

  const strategy = (
    snapMode: DragPhysicsStrategy['snapMode'],
    liftScale: number,
    maxTiltDeg: number,
    tiltMultiplier: number,
    specularTilt3d: boolean,
    dropFx: DropFxKind,
    dropAnimClass: string,
    liftSfx: string,
    dropSfx: string,
  ): DragPhysicsStrategy => ({
    profileId,
    intensity,
    snapMode,
    liftScale: isOff ? 1.0 : 1 + (liftScale - 1) * scaleFactor,
    maxTiltDeg: maxTiltDeg * scaleFactor,
    tiltMultiplier: tiltMultiplier * scaleFactor,
    specularTilt3d: !isOff && specularTilt3d,
    dropFx: isOff ? 'none' : dropFx,
    dropAnimClass: isOff ? '' : dropAnimClass,
    liftSfx,
    dropSfx,
    computeTilt: (vx: number) => {
      if (isOff || maxTiltDeg === 0) return 0;
      const limit = maxTiltDeg * scaleFactor;
      const raw = vx * tiltMultiplier * scaleFactor;
      return Math.max(-limit, Math.min(limit, Number(raw.toFixed(2))));
    },
  });

  switch (profileId) {
    case 'peg_magnetic_metal':
      return strategy(
        'pegboard',
        1.035,
        6.5,
        0.14,
        false,
        'peg_bounce',
        'nova-drop-peg-bounce',
        'peg_lift',
        'peg_lock_metal',
      );
    case 'peg_magnetic_wood':
    case 'peg_magnetic_soft':
    case 'peg_dot_snap':
      return strategy(
        'pegboard',
        1.03,
        6.0,
        0.13,
        false,
        'peg_bounce',
        'nova-drop-peg-bounce',
        'peg_lift',
        'peg_lock_wood',
      );
    case 'kawaii_sparkle_float':
    case 'kawaii_cozy_plush':
    case 'kawaii_petal_drift':
      return strategy(
        'grid_8px',
        1.04,
        4.0,
        0.11,
        false,
        'kawaii_jelly',
        'nova-drop-kawaii-jelly',
        'peg_lift',
        'sparkle_chime_soft',
      );
    case 'shelf_cubby_snap':
    case 'academia_frame_hang':
    case 'paper_editorial_glide':
      return strategy(
        'grid_8px',
        1.025,
        2.5,
        0.08,
        false,
        'none',
        'nova-drop-peg-bounce',
        'peg_lift',
        'book_wood_settle',
      );
    case 'felt_velcro_peel':
      return strategy(
        'grid_8px',
        1.03,
        3.0,
        0.09,
        false,
        'kawaii_jelly',
        'nova-drop-kawaii-jelly',
        'peg_lift',
        'felt_plop',
      );
    case 'pixel_grid_ripple':
      return strategy(
        'pixel_4px',
        1.02,
        0,
        0,
        false,
        'pixel_ripple',
        '',
        'peg_lift',
        'water_bloop_8bit',
      );
    case 'water_buoyancy_float':
    case 'aero_glass_bubble':
      return strategy(
        'grid_8px',
        1.035,
        4.5,
        0.12,
        true,
        'aero_bubbles',
        'nova-drop-kawaii-jelly',
        'peg_lift',
        'aero_bubble_pop',
      );
    case 'warm_hearth_glide':
    case 'gallery_silk_magnetic':
    case 'bento_flip_swap':
    default:
      return strategy(
        'grid_8px',
        1.02,
        0,
        0,
        false,
        'none',
        '',
        'peg_lift',
        'swiss_tap_lock',
      );
  }
}
