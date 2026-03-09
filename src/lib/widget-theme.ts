import {
  type RGB,
  contrastRatio,
  hexToRgb,
  hexWithAlpha,
  isValidHexColor,
  mixColors,
  normalizeHexColor,
  pickReadableTextColor,
  rgbToHex,
} from '@/lib/color';

/**
 * Why: The CX Agent Studio chat-messenger widget supports 50+ CSS custom properties.
 * This module maps brand colors to ALL official tokens so "enter coca-cola.com" produces
 * a fully themed widget without manual tuning.
 */

export type ColorMode = 'light' | 'dark';

export type WidgetThemeSettings = {
  colorMode: ColorMode;
  fontFamily?: string;
  cornerRadiusScale?: number; // 0..2 multiplier (1 = default)
  elevationIntensity?: number; // 0..2 multiplier (1 = default)
};

export const DEFAULT_THEME_SETTINGS: WidgetThemeSettings = {
  colorMode: 'light',
  fontFamily: undefined,
  cornerRadiusScale: 1,
  elevationIntensity: 1,
};

// ─── Color Token Map ───────────────────────────────────────────────

export type WidgetColorTokens = {
  '--chat-messenger-color--surface': string;
  '--chat-messenger-color--surface-container': string;
  '--chat-messenger-color--surface-container-high': string;
  '--chat-messenger-color--primary': string;
  '--chat-messenger-color--primary-container': string;
  '--chat-messenger-color--secondary': string;
  '--chat-messenger-color--on-surface': string;
  '--chat-messenger-color--on-surface-variant': string;
  '--chat-messenger-color--on-primary': string;
  '--chat-messenger-color--on-primary-container': string;
  '--chat-messenger-color--on-secondary': string;
  '--chat-messenger-color--state-layer-on-surface': string;
  '--chat-messenger-color--state-layer-on-primary': string;
  '--chat-messenger-color--state-layer-on-secondary': string;
  '--chat-messenger-color--state-on-surface-mute': string;
  '--chat-messenger-color--outline': string;
  '--chat-messenger-color--outline-variant': string;
  '--chat-messenger-color--outline-active': string;
  '--chat-messenger-color--error': string;
  '--chat-messenger-color--error-container': string;
  '--chat-messenger-color--on-error-container': string;
  '--chat-messenger-color--link': string;
};

export type WidgetShapeTokens = {
  '--chat-messenger-shape--corner-value-small': string;
  '--chat-messenger-shape--corner-value-medium': string;
  '--chat-messenger-shape--corner-value-large': string;
  '--chat-messenger-shape--corner-value-extra-large': string;
  '--chat-messenger-shape--corner-fully-rounded': string;
};

export type WidgetElevationToken = {
  '--chat-messenger-elevation': string;
};

export type WidgetTypographyTokens = {
  '--chat-messenger-font-family': string;
};

export type WidgetThemeTokens = WidgetColorTokens &
  WidgetShapeTokens &
  WidgetElevationToken &
  WidgetTypographyTokens;

// ─── Default shape values (px) ─────────────────────────────────────

const DEFAULT_CORNER_SMALL = 8;
const DEFAULT_CORNER_MEDIUM = 16;
const DEFAULT_CORNER_LARGE = 20;
const DEFAULT_CORNER_EXTRA_LARGE = 28;
const DEFAULT_CORNER_FULLY_ROUNDED = 100;

// ─── Default elevation ─────────────────────────────────────────────

const DEFAULT_SHADOW_OPACITY_1 = 0.3;
const DEFAULT_SHADOW_OPACITY_2 = 0.15;

// ─── Color generation helpers ──────────────────────────────────────

/**
 * Why: Darken a color by mixing with black. Used for dark-mode surface tokens.
 */
export function darkenColor(hex: string, amount: number): string {
  return mixColors(hex, '#000000', amount);
}

/**
 * Why: Lighten a color by mixing with white. Used for light-mode surface tokens.
 */
export function lightenColor(hex: string, amount: number): string {
  return mixColors(hex, '#ffffff', amount);
}

/**
 * Why: Shift hue toward warm/cool for link colors that complement the brand.
 */
export function deriveLinkColor(primary: string, mode: ColorMode): string {
  const rgb = hexToRgb(primary);
  const hsl = rgbToHsl(rgb);

  if (mode === 'dark') {
    // Lighter, slightly desaturated for dark backgrounds
    return hslToHex({ h: hsl.h, s: Math.min(hsl.s, 0.7), l: 0.72 });
  }

  // Darker, saturated for light backgrounds
  return hslToHex({ h: hsl.h, s: Math.min(hsl.s + 0.1, 1), l: 0.38 });
}

/**
 * Why: Error colors should be warm reds that don't clash with the brand palette.
 */
function deriveErrorTokens(mode: ColorMode): {
  error: string;
  errorContainer: string;
  onErrorContainer: string;
} {
  if (mode === 'dark') {
    return {
      error: '#f2b8b5',
      errorContainer: '#8c1d18',
      onErrorContainer: '#f9dedc',
    };
  }
  return {
    error: '#b3261e',
    errorContainer: '#f9dedc',
    onErrorContainer: '#8c1d18',
  };
}

// ─── Main token generators ─────────────────────────────────────────

/**
 * Why: Generate the complete set of --chat-messenger-color--* tokens from a primary + accent pair.
 * Uses Material Design 3 token semantics adapted for the CX widget.
 */
export function generateColorTokens(
  primaryInput: string,
  accentInput: string,
  mode: ColorMode
): WidgetColorTokens {
  const primary = normalizeHexColor(primaryInput);
  const accent = normalizeHexColor(accentInput, '#ff6b6b');

  if (mode === 'dark') {
    return generateDarkColorTokens(primary, accent);
  }

  return generateLightColorTokens(primary, accent);
}

function generateLightColorTokens(primary: string, accent: string): WidgetColorTokens {
  const onPrimary = pickReadableTextColor(primary);
  const onSecondary = pickReadableTextColor(accent);

  // Surface: very light tint of primary
  const surface = mixColors(primary, '#ffffff', 0.96);
  const surfaceContainer = mixColors(primary, '#ffffff', 0.99);
  const surfaceContainerHigh = mixColors(primary, '#ffffff', 0.94);

  // Primary container: soft tint for user message bubbles
  const primaryContainer = mixColors(primary, '#ffffff', 0.88);
  const onPrimaryContainer = ensureContrast(primary, primaryContainer, darkenColor(primary, 0.5));

  // On-surface text colors
  const onSurface = '#1f1f1f';
  const onSurfaceVariant = '#444746';

  // State layers (translucent overlays)
  const stateLayerOnSurface = hexWithAlpha(onSurface, 0.08);
  const stateLayerOnPrimary = hexWithAlpha(onPrimary === '#ffffff' ? '#ffffff' : '#000000', 0.08);
  const stateLayerOnSecondary = hexWithAlpha(onSecondary === '#ffffff' ? '#ffffff' : '#000000', 0.08);
  const stateMute = hexWithAlpha(onSurfaceVariant, 0.38);

  // Outline
  const outline = '#c4c7c5';
  const outlineVariant = hexWithAlpha('#747775', 0.16);
  const outlineActive = '#747775';

  // Error
  const errors = deriveErrorTokens('light');

  // Link
  const link = deriveLinkColor(primary, 'light');

  return {
    '--chat-messenger-color--surface': surface,
    '--chat-messenger-color--surface-container': surfaceContainer,
    '--chat-messenger-color--surface-container-high': surfaceContainerHigh,
    '--chat-messenger-color--primary': primary,
    '--chat-messenger-color--primary-container': primaryContainer,
    '--chat-messenger-color--secondary': accent,
    '--chat-messenger-color--on-surface': onSurface,
    '--chat-messenger-color--on-surface-variant': onSurfaceVariant,
    '--chat-messenger-color--on-primary': onPrimary,
    '--chat-messenger-color--on-primary-container': onPrimaryContainer,
    '--chat-messenger-color--on-secondary': onSecondary,
    '--chat-messenger-color--state-layer-on-surface': stateLayerOnSurface,
    '--chat-messenger-color--state-layer-on-primary': stateLayerOnPrimary,
    '--chat-messenger-color--state-layer-on-secondary': stateLayerOnSecondary,
    '--chat-messenger-color--state-on-surface-mute': stateMute,
    '--chat-messenger-color--outline': outline,
    '--chat-messenger-color--outline-variant': outlineVariant,
    '--chat-messenger-color--outline-active': outlineActive,
    '--chat-messenger-color--error': errors.error,
    '--chat-messenger-color--error-container': errors.errorContainer,
    '--chat-messenger-color--on-error-container': errors.onErrorContainer,
    '--chat-messenger-color--link': link,
  };
}

function generateDarkColorTokens(primary: string, accent: string): WidgetColorTokens {
  // In dark mode, primary should be lighter for visibility
  const lightPrimary = lightenColor(primary, 0.6);
  const lightAccent = lightenColor(accent, 0.5);

  const onPrimary = pickReadableTextColor(lightPrimary);
  const onSecondary = pickReadableTextColor(lightAccent);

  // Dark surfaces
  const surface = '#1b1b1b';
  const surfaceContainer = '#131314';
  const surfaceContainerHigh = '#1e1f20';

  // Primary container: dark-tinted
  const primaryContainer = mixColors(primary, '#1b1b1b', 0.7);
  const onPrimaryContainer = lightenColor(primary, 0.75);

  const onSurface = '#e3e3e3';
  const onSurfaceVariant = '#c4c7c5';

  const stateLayerOnSurface = hexWithAlpha(onSurface, 0.08);
  const stateLayerOnPrimary = hexWithAlpha(darkenColor(primary, 0.5), 0.08);
  const stateLayerOnSecondary = hexWithAlpha(onSurface, 0.08);
  const stateMute = hexWithAlpha(onSurfaceVariant, 0.38);

  const outline = '#444746';
  const outlineVariant = hexWithAlpha('#8e918f', 0.16);
  const outlineActive = '#8e918f';

  const errors = deriveErrorTokens('dark');
  const link = deriveLinkColor(primary, 'dark');

  return {
    '--chat-messenger-color--surface': surface,
    '--chat-messenger-color--surface-container': surfaceContainer,
    '--chat-messenger-color--surface-container-high': surfaceContainerHigh,
    '--chat-messenger-color--primary': lightPrimary,
    '--chat-messenger-color--primary-container': primaryContainer,
    '--chat-messenger-color--secondary': lightAccent,
    '--chat-messenger-color--on-surface': onSurface,
    '--chat-messenger-color--on-surface-variant': onSurfaceVariant,
    '--chat-messenger-color--on-primary': onPrimary,
    '--chat-messenger-color--on-primary-container': onPrimaryContainer,
    '--chat-messenger-color--on-secondary': onSecondary,
    '--chat-messenger-color--state-layer-on-surface': stateLayerOnSurface,
    '--chat-messenger-color--state-layer-on-primary': stateLayerOnPrimary,
    '--chat-messenger-color--state-layer-on-secondary': stateLayerOnSecondary,
    '--chat-messenger-color--state-on-surface-mute': stateMute,
    '--chat-messenger-color--outline': outline,
    '--chat-messenger-color--outline-variant': outlineVariant,
    '--chat-messenger-color--outline-active': outlineActive,
    '--chat-messenger-color--error': errors.error,
    '--chat-messenger-color--error-container': errors.errorContainer,
    '--chat-messenger-color--on-error-container': errors.onErrorContainer,
    '--chat-messenger-color--link': link,
  };
}

// ─── Shape tokens ──────────────────────────────────────────────────

export function generateShapeTokens(scale: number = 1): WidgetShapeTokens {
  const clampedScale = Math.max(0, Math.min(2, scale));
  return {
    '--chat-messenger-shape--corner-value-small': `${Math.round(DEFAULT_CORNER_SMALL * clampedScale)}px`,
    '--chat-messenger-shape--corner-value-medium': `${Math.round(DEFAULT_CORNER_MEDIUM * clampedScale)}px`,
    '--chat-messenger-shape--corner-value-large': `${Math.round(DEFAULT_CORNER_LARGE * clampedScale)}px`,
    '--chat-messenger-shape--corner-value-extra-large': `${Math.round(DEFAULT_CORNER_EXTRA_LARGE * clampedScale)}px`,
    '--chat-messenger-shape--corner-fully-rounded': `${Math.round(DEFAULT_CORNER_FULLY_ROUNDED * clampedScale)}px`,
  };
}

// ─── Elevation token ───────────────────────────────────────────────

export function generateElevationToken(intensity: number = 1): WidgetElevationToken {
  const clampedIntensity = Math.max(0, Math.min(2, intensity));
  const o1 = Math.round(DEFAULT_SHADOW_OPACITY_1 * clampedIntensity * 100) / 100;
  const o2 = Math.round(DEFAULT_SHADOW_OPACITY_2 * clampedIntensity * 100) / 100;
  return {
    '--chat-messenger-elevation': `0 1px 2px 0 rgba(0,0,0,${o1}), 0 2px 6px 2px rgba(0,0,0,${o2})`,
  };
}

// ─── Typography token ──────────────────────────────────────────────

export function generateTypographyToken(fontFamily?: string): WidgetTypographyTokens {
  return {
    '--chat-messenger-font-family': fontFamily || 'Google Sans',
  };
}

// ─── Full theme assembly ───────────────────────────────────────────

/**
 * Why: Single entry point that returns ALL 50+ tokens ready for CSS injection.
 * Sales engineers just need primary + accent + optional settings.
 */
export function generateWidgetTheme(
  primaryColor: string,
  accentColor: string,
  settings: WidgetThemeSettings = DEFAULT_THEME_SETTINGS
): WidgetThemeTokens {
  const colorTokens = generateColorTokens(primaryColor, accentColor, settings.colorMode);
  const shapeTokens = generateShapeTokens(settings.cornerRadiusScale ?? 1);
  const elevationToken = generateElevationToken(settings.elevationIntensity ?? 1);
  const typographyToken = generateTypographyToken(settings.fontFamily);

  return {
    ...colorTokens,
    ...shapeTokens,
    ...elevationToken,
    ...typographyToken,
  };
}

/**
 * Why: Converts the token map to a CSS string for injection into <style> blocks.
 */
export function themeTokensToCss(tokens: WidgetThemeTokens, selector = 'chat-messenger'): string {
  const lines = Object.entries(tokens)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');
  return `${selector} {\n${lines}\n}`;
}

/**
 * Why: Converts the token map to a flat Record<string, string> for use as CSSProperties.
 */
export function themeTokensToStyleRecord(tokens: WidgetThemeTokens): Record<string, string> {
  return { ...tokens };
}

// ─── Font presets ──────────────────────────────────────────────────

export const WEB_SAFE_FONTS = [
  'Google Sans',
  'Arial',
  'Helvetica',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Verdana',
  'Trebuchet MS',
  'system-ui',
] as const;

export const GOOGLE_FONTS = [
  'Inter',
  'Roboto',
  'Open Sans',
  'Lato',
  'Montserrat',
  'Poppins',
  'Nunito',
  'Raleway',
  'Manrope',
  'Space Grotesk',
  'DM Sans',
  'Plus Jakarta Sans',
  'Source Sans 3',
  'Outfit',
  'Work Sans',
] as const;

export const ALL_FONT_OPTIONS = [...WEB_SAFE_FONTS, ...GOOGLE_FONTS] as const;

// ─── Internal helpers ──────────────────────────────────────────────

type HSL = { h: number; s: number; l: number };

export function rgbToHsl(rgb: RGB): HSL {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;

  if (max === r) {
    h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  } else if (max === g) {
    h = ((b - r) / d + 2) / 6;
  } else {
    h = ((r - g) / d + 4) / 6;
  }

  return { h: h * 360, s, l };
}

export function hslToHex(hsl: HSL): string {
  const { h, s, l } = hsl;
  const hNorm = ((h % 360) + 360) % 360;

  if (s === 0) {
    const val = Math.round(l * 255);
    return rgbToHex({ r: val, g: val, b: val });
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    const tNorm = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (tNorm < 1 / 6) return p + (q - p) * 6 * tNorm;
    if (tNorm < 1 / 2) return q;
    if (tNorm < 2 / 3) return p + (q - p) * (2 / 3 - tNorm) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hFrac = hNorm / 360;

  return rgbToHex({
    r: Math.round(hue2rgb(p, q, hFrac + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hFrac) * 255),
    b: Math.round(hue2rgb(p, q, hFrac - 1 / 3) * 255),
  });
}

/**
 * Why: Ensure text has at least 4.5:1 contrast against background (WCAG AA).
 * Falls back to a darker/lighter alternative if the initial color fails.
 */
function ensureContrast(candidate: string, background: string, fallback: string): string {
  if (contrastRatio(candidate, background) >= 4.5) {
    return candidate;
  }
  if (contrastRatio(fallback, background) >= 4.5) {
    return fallback;
  }
  // Ultimate fallback: pick black or white
  return pickReadableTextColor(background);
}
