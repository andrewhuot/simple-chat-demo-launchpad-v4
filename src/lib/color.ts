export type RGB = { r: number; g: number; b: number };

const HEX_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const DEFAULT_FALLBACK = '#1f5eff';

/**
 * Why: Brand input can come from user fields or scraped markup and is often malformed.
 * This validator gives us a single trusted gate before computing theme tokens.
 */
export function isValidHexColor(input: string): boolean {
  return HEX_PATTERN.test(input.trim());
}

/**
 * Why: Theme generation should never crash on invalid colors.
 * This function normalizes any accepted hex to lowercase 6-digit form or returns fallback.
 */
export function normalizeHexColor(input: string, fallback = DEFAULT_FALLBACK): string {
  const safeFallback = isValidHexColor(fallback) ? fallback : DEFAULT_FALLBACK;
  const value = input.trim();

  if (!isValidHexColor(value)) {
    return expandHex(safeFallback);
  }

  return expandHex(value);
}

/**
 * Why: Converting to numeric channels is required for contrast, mixing, and palette derivation.
 */
export function hexToRgb(hex: string): RGB {
  if (!isValidHexColor(hex.trim())) {
    throw new Error('Invalid hex color input');
  }

  const normalized = normalizeHexColor(hex);

  const raw = normalized.slice(1);
  return {
    r: Number.parseInt(raw.slice(0, 2), 16),
    g: Number.parseInt(raw.slice(2, 4), 16),
    b: Number.parseInt(raw.slice(4, 6), 16),
  };
}

/**
 * Why: RGB-to-hex conversion keeps internal color math compatible with CSS token output.
 */
export function rgbToHex(rgb: RGB): string {
  const toHex = (channel: number) => clampChannel(channel).toString(16).padStart(2, '0');
  return `#${toHex(rgb.r)}${toHex(rgb.g)}${toHex(rgb.b)}`;
}

/**
 * Why: WCAG contrast calculations depend on relative luminance for each color.
 */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channels = [r, g, b].map((value) => {
    const srgb = value / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/**
 * Why: We need a direct contrast metric to enforce readable text and accessible theme tokens.
 */
export function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Why: Sales demos should stay readable by default without manual accessibility tuning.
 */
export function pickReadableTextColor(background: string): '#ffffff' | '#111111' {
  const white = '#ffffff';
  const dark = '#111111';

  const whiteContrast = contrastRatio(background, white);
  const darkContrast = contrastRatio(background, dark);

  return whiteContrast >= darkContrast ? '#ffffff' : '#111111';
}

/**
 * Why: Blending brand colors with neutral tones helps derive complete palettes from minimal inputs.
 */
export function mixColors(a: string, b: string, ratio: number): string {
  const clampedRatio = Math.min(1, Math.max(0, ratio));
  const start = hexToRgb(a);
  const end = hexToRgb(b);

  return rgbToHex({
    r: Math.round(start.r + (end.r - start.r) * clampedRatio),
    g: Math.round(start.g + (end.g - start.g) * clampedRatio),
    b: Math.round(start.b + (end.b - start.b) * clampedRatio),
  });
}

export type BrandPalette = {
  primary: string;
  accent: string;
  surface: string;
  surfaceAlt: string;
  primarySoft: string;
  accentSoft: string;
  border: string;
  textOnPrimary: '#ffffff' | '#111111';
  textOnAccent: '#ffffff' | '#111111';
};

/**
 * Why: The launchpad must look premium instantly, so we derive a full visual system
 * from only primary/accent inputs instead of requiring designers to hand-tune every token.
 */
export function createBrandPalette(primaryInput: string, accentInput: string): BrandPalette {
  const primary = normalizeHexColor(primaryInput);
  const accent = normalizeHexColor(accentInput, '#ff6b6b');

  return {
    primary,
    accent,
    surface: mixColors(primary, '#ffffff', 0.96),
    surfaceAlt: mixColors(primary, '#ffffff', 0.9),
    primarySoft: mixColors(primary, '#ffffff', 0.82),
    accentSoft: mixColors(accent, '#ffffff', 0.82),
    border: mixColors(primary, '#ffffff', 0.7),
    textOnPrimary: pickReadableTextColor(primary),
    textOnAccent: pickReadableTextColor(accent),
  };
}

/**
 * Why: WCAG AA compliance (4.5:1) is required for readable text in branded demos.
 * Merged from Claude Code build.
 */
export function meetsWcagAA(foreground: string, background: string): boolean {
  return contrastRatio(foreground, background) >= 4.5;
}

/**
 * Why: Generates rgba() strings for use in CSS box-shadows and overlays.
 * Merged from Claude Code build.
 */
export function hexWithAlpha(hex: string, alpha: number): string {
  try {
    const { r, g, b } = hexToRgb(isValidHexColor(hex) ? hex : '#000000');
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  } catch {
    return `rgba(0, 0, 0, ${alpha})`;
  }
}

function expandHex(value: string): string {
  const hex = value.trim().replace('#', '').toLowerCase();
  if (hex.length === 3) {
    return `#${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}`;
  }
  return `#${hex}`;
}

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

/**
 * Why: Background image values come from untrusted input and are embedded in CSS url() —
 * strip characters that could escape the url() context or inject additional CSS rules.
 */
export function sanitizeCssUrl(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  // Only allow http/https URLs and data: image URIs
  if (
    !trimmed.startsWith('http://') &&
    !trimmed.startsWith('https://') &&
    !trimmed.startsWith('data:image/')
  ) {
    return '';
  }
  // Remove characters that can break out of CSS url() context
  return trimmed.replace(/['"()\\]/g, '');
}
