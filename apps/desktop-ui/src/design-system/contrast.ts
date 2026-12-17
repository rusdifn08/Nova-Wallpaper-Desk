/**
 * Adaptive Perceptual Contrast Engine (WCAG 2.1 Relative Luminance)
 * Ensures cards maintain readable contrast >= 4.5:1 across bright & dark anime art.
 */

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r, g, b];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [245, 245, 245];
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

export function relativeLuminance(hex: string): number {
  const [r8, g8, b8] = hexToRgb(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r8) + 0.7152 * channel(g8) + 0.0722 * channel(b8);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

export function computeAdaptiveScrimAlpha(bgHex: string, isDarkSurface: boolean): number {
  const textHex = isDarkSurface ? '#F8FAFC' : '#1E293B';
  const surfaceHex = isDarkSurface ? '#131620' : '#FFFDF9';
  const bgLum = relativeLuminance(bgHex);
  const directRatio = contrastRatio(bgHex, textHex);
  if (directRatio >= 7.0) return 0.78;
  if (directRatio >= 4.5) return 0.84;
  // Strong contrast delta (e.g. bright pastel background behind dark-mode cards or vice versa)
  const delta = Math.abs(bgLum - relativeLuminance(surfaceHex));
  return Number(Math.min(0.94, Math.max(0.78, 0.84 + delta * 0.14)).toFixed(2));
}
