/**
 * Dependency-free WCAG 2.2 relative luminance and contrast utilities.
 * Implements SC 1.4.3 (Contrast Minimum) calculations per Techniques G18 and G145.
 */

export const DEFAULT_DARK_TEXT = '#0f172a';
export const DEFAULT_LIGHT_TEXT = '#ffffff';
export const PURE_BLACK = '#000000';
export const WCAG_AA_NORMAL_TEXT = 4.5;
export const WCAG_AA_NON_TEXT = 3.0;

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function parseHexColor(hex: string): RgbColor {
  const cleaned = hex.trim().replace(/^#/, '');
  const normalized =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned;

  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }

  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (channel: number) => clampByte(channel).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function linearizeChannel(channelByte: number): number {
  const srgb = channelByte / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/**
 * Computes WCAG 2.2 relative luminance in [0, 1].
 */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = parseHexColor(hex);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

/**
 * Computes WCAG 2.2 contrast ratio between two hex colors in [1, 21].
 */
export function getContrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = getRelativeLuminance(foregroundHex);
  const l2 = getRelativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface AccessibleTextOptions {
  darkColor?: string;
  lightColor?: string;
  minRatio?: number;
}

/**
 * Selects an accessible foreground color (#0f172a or #ffffff, falling back to #000000
 * for rare mid-luminance fills where neither reaches minRatio) that meets WCAG 2.2 contrast.
 */
export function getAccessibleTextColor(
  backgroundHex: string,
  options: AccessibleTextOptions = {}
): string {
  const {
    darkColor = DEFAULT_DARK_TEXT,
    lightColor = DEFAULT_LIGHT_TEXT,
    minRatio = WCAG_AA_NORMAL_TEXT,
  } = options;

  const darkRatio = getContrastRatio(darkColor, backgroundHex);
  const lightRatio = getContrastRatio(lightColor, backgroundHex);

  const preferred = darkRatio >= lightRatio ? darkColor : lightColor;
  const preferredRatio = Math.max(darkRatio, lightRatio);

  if (preferredRatio >= minRatio) {
    return preferred;
  }

  // Fallback to pure black / pure white so every 24-bit RGB background is guaranteed >= 4.58:1
  const blackRatio = getContrastRatio(PURE_BLACK, backgroundHex);
  const whiteRatio = getContrastRatio(DEFAULT_LIGHT_TEXT, backgroundHex);

  if (blackRatio >= preferredRatio && blackRatio >= whiteRatio) {
    return PURE_BLACK;
  }
  if (whiteRatio >= preferredRatio) {
    return DEFAULT_LIGHT_TEXT;
  }
  return preferred;
}

function blendRgb(from: RgbColor, to: RgbColor, factor: number): RgbColor {
  return {
    r: from.r + (to.r - from.r) * factor,
    g: from.g + (to.g - from.g) * factor,
    b: from.b + (to.b - from.b) * factor,
  };
}

/**
 * Adjusts a foreground hex color toward white (on dark surfaces) or black (on light surfaces)
 * until it meets the target WCAG contrast ratio against backgroundHex.
 */
export function adjustColorForContrast(
  foregroundHex: string,
  backgroundHex: string,
  minRatio: number = WCAG_AA_NORMAL_TEXT
): string {
  const currentRatio = getContrastRatio(foregroundHex, backgroundHex);
  if (currentRatio >= minRatio) {
    return rgbToHex(parseHexColor(foregroundHex));
  }

  const fgRgb = parseHexColor(foregroundHex);
  const bgLuminance = getRelativeLuminance(backgroundHex);
  const blackRatio = getContrastRatio(PURE_BLACK, backgroundHex);
  const whiteRatio = getContrastRatio(DEFAULT_LIGHT_TEXT, backgroundHex);

  // Choose blend target that can actually reach minRatio (preferring lighten on dark bg, darken on light bg)
  const blendTowardWhite =
    bgLuminance < 0.5 ? whiteRatio >= minRatio || whiteRatio >= blackRatio : blackRatio < minRatio;
  const targetRgb: RgbColor = blendTowardWhite ? { r: 255, g: 255, b: 255 } : { r: 0, g: 0, b: 0 };

  let low = 0;
  let high = 1;
  let bestHex = rgbToHex(targetRgb);

  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    const candidateHex = rgbToHex(blendRgb(fgRgb, targetRgb, mid));
    if (getContrastRatio(candidateHex, backgroundHex) >= minRatio) {
      bestHex = candidateHex;
      high = mid;
    } else {
      low = mid;
    }
  }

  return bestHex;
}

/**
 * Returns a theme-aware border color when a pill fill color has < 3:1 non-text contrast
 * against its surrounding surface (e.g. Haas #FFFFFF in light mode, Red Bull #061D49 in dark mode).
 */
export function getPillBorderColor(
  fillHex: string,
  surfaceHex: string,
  isDarkMode: boolean
): string | undefined {
  if (getContrastRatio(fillHex, surfaceHex) >= WCAG_AA_NON_TEXT) {
    return undefined;
  }
  return isDarkMode ? '#94a3b8' : '#64748b';
}
