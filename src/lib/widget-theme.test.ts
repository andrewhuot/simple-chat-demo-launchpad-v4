import {
  generateColorTokens,
  generateElevationToken,
  generateShapeTokens,
  generateTypographyToken,
  generateWidgetTheme,
  themeTokensToCss,
  themeTokensToStyleRecord,
  darkenColor,
  lightenColor,
  deriveLinkColor,
  rgbToHsl,
  hslToHex,
  ALL_FONT_OPTIONS,
  WEB_SAFE_FONTS,
  GOOGLE_FONTS,
  DEFAULT_THEME_SETTINGS,
} from '@/lib/widget-theme';
import type {
  WidgetColorTokens,
  WidgetThemeTokens,
  WidgetThemeSettings,
  ColorMode,
} from '@/lib/widget-theme';
import { isValidHexColor, hexToRgb } from '@/lib/color';

// ─── Color Token Generation ───────────────────────────────────────

describe('generateColorTokens', () => {
  describe('light mode', () => {
    it('generates all 22 color tokens', () => {
      const tokens = generateColorTokens('#e01e2b', '#ffffff', 'light');
      const keys = Object.keys(tokens);
      expect(keys).toHaveLength(22);
    });

    it('uses the primary color as --chat-messenger-color--primary', () => {
      const tokens = generateColorTokens('#e01e2b', '#3366ff', 'light');
      expect(tokens['--chat-messenger-color--primary']).toBe('#e01e2b');
    });

    it('uses the accent color as --chat-messenger-color--secondary', () => {
      const tokens = generateColorTokens('#e01e2b', '#3366ff', 'light');
      expect(tokens['--chat-messenger-color--secondary']).toBe('#3366ff');
    });

    it('generates light surfaces for light mode', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'light');
      // Surface should be very light (close to white)
      const surfaceRgb = hexToRgb(tokens['--chat-messenger-color--surface']);
      expect(surfaceRgb.r).toBeGreaterThan(200);
      expect(surfaceRgb.g).toBeGreaterThan(200);
      expect(surfaceRgb.b).toBeGreaterThan(200);
    });

    it('generates on-surface text as dark for light mode', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'light');
      expect(tokens['--chat-messenger-color--on-surface']).toBe('#1f1f1f');
    });

    it('produces valid hex for primary-container', () => {
      const tokens = generateColorTokens('#cc0000', '#0000cc', 'light');
      expect(isValidHexColor(tokens['--chat-messenger-color--primary-container'])).toBe(true);
    });

    it('generates state-layer tokens as rgba strings', () => {
      const tokens = generateColorTokens('#ff0000', '#0000ff', 'light');
      expect(tokens['--chat-messenger-color--state-layer-on-surface']).toMatch(/^rgba\(/);
      expect(tokens['--chat-messenger-color--state-layer-on-primary']).toMatch(/^rgba\(/);
      expect(tokens['--chat-messenger-color--state-layer-on-secondary']).toMatch(/^rgba\(/);
      expect(tokens['--chat-messenger-color--state-on-surface-mute']).toMatch(/^rgba\(/);
    });

    it('produces standard light-mode error colors', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'light');
      expect(tokens['--chat-messenger-color--error']).toBe('#b3261e');
      expect(tokens['--chat-messenger-color--error-container']).toBe('#f9dedc');
      expect(tokens['--chat-messenger-color--on-error-container']).toBe('#8c1d18');
    });

    it('produces outline tokens', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'light');
      expect(tokens['--chat-messenger-color--outline']).toBe('#c4c7c5');
      expect(tokens['--chat-messenger-color--outline-active']).toBe('#747775');
    });

    it('generates a link color', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'light');
      expect(isValidHexColor(tokens['--chat-messenger-color--link'])).toBe(true);
    });
  });

  describe('dark mode', () => {
    it('generates all 22 color tokens', () => {
      const tokens = generateColorTokens('#e01e2b', '#ffffff', 'dark');
      expect(Object.keys(tokens)).toHaveLength(22);
    });

    it('uses dark surfaces', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'dark');
      expect(tokens['--chat-messenger-color--surface']).toBe('#1b1b1b');
      expect(tokens['--chat-messenger-color--surface-container']).toBe('#131314');
      expect(tokens['--chat-messenger-color--surface-container-high']).toBe('#1e1f20');
    });

    it('generates light on-surface text', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'dark');
      expect(tokens['--chat-messenger-color--on-surface']).toBe('#e3e3e3');
    });

    it('lightens primary for dark mode visibility', () => {
      const tokens = generateColorTokens('#1a1a8e', '#cc3300', 'dark');
      // Dark mode primary should be lighter than the input
      const inputRgb = hexToRgb('#1a1a8e');
      const outputRgb = hexToRgb(tokens['--chat-messenger-color--primary']);
      const inputBrightness = inputRgb.r + inputRgb.g + inputRgb.b;
      const outputBrightness = outputRgb.r + outputRgb.g + outputRgb.b;
      expect(outputBrightness).toBeGreaterThan(inputBrightness);
    });

    it('produces dark-mode error colors', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'dark');
      expect(tokens['--chat-messenger-color--error']).toBe('#f2b8b5');
      expect(tokens['--chat-messenger-color--error-container']).toBe('#8c1d18');
      expect(tokens['--chat-messenger-color--on-error-container']).toBe('#f9dedc');
    });

    it('produces dark-mode outline colors', () => {
      const tokens = generateColorTokens('#2563eb', '#f97316', 'dark');
      expect(tokens['--chat-messenger-color--outline']).toBe('#444746');
      expect(tokens['--chat-messenger-color--outline-active']).toBe('#8e918f');
    });
  });

  describe('brand color mapping', () => {
    it.each([
      ['Coca-Cola red', '#e01e2b', '#ffffff'],
      ['Google blue', '#4285f4', '#34a853'],
      ['Salesforce blue', '#00a1e0', '#032d60'],
      ['Slack purple', '#4a154b', '#36c5f0'],
      ['Pure black', '#000000', '#ffffff'],
      ['Pure white', '#ffffff', '#000000'],
    ])('generates valid tokens for %s (%s / %s)', (_name, primary, accent) => {
      const lightTokens = generateColorTokens(primary, accent, 'light');
      const darkTokens = generateColorTokens(primary, accent, 'dark');

      // All hex color values should be valid
      for (const tokens of [lightTokens, darkTokens]) {
        for (const [key, value] of Object.entries(tokens)) {
          if (value.startsWith('#')) {
            expect(isValidHexColor(value)).toBe(true);
          } else if (value.startsWith('rgba(')) {
            expect(value).toMatch(/^rgba\(\d+, \d+, \d+, [\d.]+\)$/);
          }
        }
      }
    });
  });
});

// ─── Shape Token Generation ───────────────────────────────────────

describe('generateShapeTokens', () => {
  it('generates default shape tokens at scale 1', () => {
    const tokens = generateShapeTokens(1);
    expect(tokens['--chat-messenger-shape--corner-value-small']).toBe('8px');
    expect(tokens['--chat-messenger-shape--corner-value-medium']).toBe('16px');
    expect(tokens['--chat-messenger-shape--corner-value-large']).toBe('20px');
    expect(tokens['--chat-messenger-shape--corner-value-extra-large']).toBe('28px');
    expect(tokens['--chat-messenger-shape--corner-fully-rounded']).toBe('100px');
  });

  it('scales shape tokens by 2x', () => {
    const tokens = generateShapeTokens(2);
    expect(tokens['--chat-messenger-shape--corner-value-small']).toBe('16px');
    expect(tokens['--chat-messenger-shape--corner-value-medium']).toBe('32px');
    expect(tokens['--chat-messenger-shape--corner-value-large']).toBe('40px');
    expect(tokens['--chat-messenger-shape--corner-value-extra-large']).toBe('56px');
    expect(tokens['--chat-messenger-shape--corner-fully-rounded']).toBe('200px');
  });

  it('produces 0px at scale 0', () => {
    const tokens = generateShapeTokens(0);
    expect(tokens['--chat-messenger-shape--corner-value-small']).toBe('0px');
    expect(tokens['--chat-messenger-shape--corner-value-medium']).toBe('0px');
    expect(tokens['--chat-messenger-shape--corner-value-large']).toBe('0px');
    expect(tokens['--chat-messenger-shape--corner-value-extra-large']).toBe('0px');
    expect(tokens['--chat-messenger-shape--corner-fully-rounded']).toBe('0px');
  });

  it('clamps scale below 0 to 0', () => {
    const tokens = generateShapeTokens(-1);
    expect(tokens['--chat-messenger-shape--corner-value-small']).toBe('0px');
  });

  it('clamps scale above 2 to 2', () => {
    const tokens = generateShapeTokens(5);
    expect(tokens['--chat-messenger-shape--corner-value-small']).toBe('16px');
  });

  it('handles fractional scale', () => {
    const tokens = generateShapeTokens(0.5);
    expect(tokens['--chat-messenger-shape--corner-value-small']).toBe('4px');
    expect(tokens['--chat-messenger-shape--corner-value-medium']).toBe('8px');
  });

  it('returns all 5 shape tokens', () => {
    expect(Object.keys(generateShapeTokens())).toHaveLength(5);
  });
});

// ─── Elevation Token Generation ───────────────────────────────────

describe('generateElevationToken', () => {
  it('generates default elevation at intensity 1', () => {
    const token = generateElevationToken(1);
    expect(token['--chat-messenger-elevation']).toBe(
      '0 1px 2px 0 rgba(0,0,0,0.3), 0 2px 6px 2px rgba(0,0,0,0.15)'
    );
  });

  it('generates zero shadow at intensity 0', () => {
    const token = generateElevationToken(0);
    expect(token['--chat-messenger-elevation']).toBe(
      '0 1px 2px 0 rgba(0,0,0,0), 0 2px 6px 2px rgba(0,0,0,0)'
    );
  });

  it('doubles shadow opacity at intensity 2', () => {
    const token = generateElevationToken(2);
    expect(token['--chat-messenger-elevation']).toBe(
      '0 1px 2px 0 rgba(0,0,0,0.6), 0 2px 6px 2px rgba(0,0,0,0.3)'
    );
  });

  it('clamps below 0', () => {
    const token = generateElevationToken(-1);
    expect(token['--chat-messenger-elevation']).toContain('rgba(0,0,0,0)');
  });

  it('clamps above 2', () => {
    const token = generateElevationToken(5);
    // Should be same as intensity 2
    expect(token['--chat-messenger-elevation']).toBe(
      '0 1px 2px 0 rgba(0,0,0,0.6), 0 2px 6px 2px rgba(0,0,0,0.3)'
    );
  });
});

// ─── Typography Token ─────────────────────────────────────────────

describe('generateTypographyToken', () => {
  it('defaults to Google Sans when no font provided', () => {
    expect(generateTypographyToken()['--chat-messenger-font-family']).toBe('Google Sans');
    expect(generateTypographyToken(undefined)['--chat-messenger-font-family']).toBe('Google Sans');
  });

  it('uses the provided font family', () => {
    expect(generateTypographyToken('Inter')['--chat-messenger-font-family']).toBe('Inter');
    expect(generateTypographyToken('Roboto')['--chat-messenger-font-family']).toBe('Roboto');
  });

  it('returns empty string font as Google Sans fallback', () => {
    expect(generateTypographyToken('')['--chat-messenger-font-family']).toBe('Google Sans');
  });
});

// ─── Full Theme Assembly ──────────────────────────────────────────

describe('generateWidgetTheme', () => {
  it('returns all token types combined', () => {
    const theme = generateWidgetTheme('#2563eb', '#f97316');
    const keys = Object.keys(theme);

    // 22 color + 5 shape + 1 elevation + 1 typography = 29
    expect(keys).toHaveLength(29);
  });

  it('uses default settings when none provided', () => {
    const theme = generateWidgetTheme('#2563eb', '#f97316');
    expect(theme['--chat-messenger-font-family']).toBe('Google Sans');
    expect(theme['--chat-messenger-shape--corner-value-small']).toBe('8px');
  });

  it('respects custom settings', () => {
    const settings: WidgetThemeSettings = {
      colorMode: 'dark',
      fontFamily: 'Poppins',
      cornerRadiusScale: 1.5,
      elevationIntensity: 0.5,
    };
    const theme = generateWidgetTheme('#cc0000', '#0000cc', settings);

    expect(theme['--chat-messenger-font-family']).toBe('Poppins');
    expect(theme['--chat-messenger-shape--corner-value-small']).toBe('12px');
    expect(theme['--chat-messenger-color--surface']).toBe('#1b1b1b'); // dark mode
  });

  it('generates different tokens for light vs dark mode', () => {
    const light = generateWidgetTheme('#2563eb', '#f97316', { colorMode: 'light' });
    const dark = generateWidgetTheme('#2563eb', '#f97316', { colorMode: 'dark' });

    expect(light['--chat-messenger-color--surface']).not.toBe(dark['--chat-messenger-color--surface']);
    expect(light['--chat-messenger-color--on-surface']).not.toBe(dark['--chat-messenger-color--on-surface']);
    expect(light['--chat-messenger-color--error']).not.toBe(dark['--chat-messenger-color--error']);
  });
});

// ─── CSS Output ───────────────────────────────────────────────────

describe('themeTokensToCss', () => {
  it('generates valid CSS with selector', () => {
    const theme = generateWidgetTheme('#2563eb', '#f97316');
    const css = themeTokensToCss(theme);

    expect(css).toContain('chat-messenger {');
    expect(css).toContain('--chat-messenger-color--primary: #2563eb;');
    expect(css).toContain('--chat-messenger-font-family: Google Sans;');
    expect(css).toContain('}');
  });

  it('respects custom selector', () => {
    const theme = generateWidgetTheme('#2563eb', '#f97316');
    const css = themeTokensToCss(theme, ':root');

    expect(css).toContain(':root {');
  });

  it('includes all token keys', () => {
    const theme = generateWidgetTheme('#2563eb', '#f97316');
    const css = themeTokensToCss(theme);

    for (const key of Object.keys(theme)) {
      expect(css).toContain(key);
    }
  });
});

describe('themeTokensToStyleRecord', () => {
  it('returns a flat key-value record', () => {
    const theme = generateWidgetTheme('#2563eb', '#f97316');
    const record = themeTokensToStyleRecord(theme);

    expect(typeof record).toBe('object');
    expect(record['--chat-messenger-color--primary']).toBe('#2563eb');
  });
});

// ─── Color Helpers ────────────────────────────────────────────────

describe('darkenColor', () => {
  it('makes a color darker', () => {
    const result = darkenColor('#ffffff', 0.5);
    const rgb = hexToRgb(result);
    expect(rgb.r).toBeLessThan(255);
    expect(rgb.g).toBeLessThan(255);
    expect(rgb.b).toBeLessThan(255);
  });

  it('returns black at amount 1', () => {
    expect(darkenColor('#ffffff', 1)).toBe('#000000');
  });

  it('returns original at amount 0', () => {
    expect(darkenColor('#ff6600', 0)).toBe('#ff6600');
  });
});

describe('lightenColor', () => {
  it('makes a color lighter', () => {
    const result = lightenColor('#000000', 0.5);
    const rgb = hexToRgb(result);
    expect(rgb.r).toBeGreaterThan(0);
  });

  it('returns white at amount 1', () => {
    expect(lightenColor('#000000', 1)).toBe('#ffffff');
  });

  it('returns original at amount 0', () => {
    expect(lightenColor('#ff6600', 0)).toBe('#ff6600');
  });
});

describe('deriveLinkColor', () => {
  it('returns a valid hex color for light mode', () => {
    const link = deriveLinkColor('#2563eb', 'light');
    expect(isValidHexColor(link)).toBe(true);
  });

  it('returns a valid hex color for dark mode', () => {
    const link = deriveLinkColor('#2563eb', 'dark');
    expect(isValidHexColor(link)).toBe(true);
  });

  it('dark mode link is lighter than light mode link', () => {
    const lightLink = deriveLinkColor('#2563eb', 'light');
    const darkLink = deriveLinkColor('#2563eb', 'dark');
    const lightRgb = hexToRgb(lightLink);
    const darkRgb = hexToRgb(darkLink);
    const lightBrightness = lightRgb.r + lightRgb.g + lightRgb.b;
    const darkBrightness = darkRgb.r + darkRgb.g + darkRgb.b;
    expect(darkBrightness).toBeGreaterThan(lightBrightness);
  });
});

// ─── HSL Conversion ───────────────────────────────────────────────

describe('rgbToHsl', () => {
  it('converts pure red', () => {
    const hsl = rgbToHsl({ r: 255, g: 0, b: 0 });
    expect(hsl.h).toBeCloseTo(0, 0);
    expect(hsl.s).toBeCloseTo(1, 1);
    expect(hsl.l).toBeCloseTo(0.5, 1);
  });

  it('converts pure green', () => {
    const hsl = rgbToHsl({ r: 0, g: 255, b: 0 });
    expect(hsl.h).toBeCloseTo(120, 0);
    expect(hsl.s).toBeCloseTo(1, 1);
  });

  it('converts pure blue', () => {
    const hsl = rgbToHsl({ r: 0, g: 0, b: 255 });
    expect(hsl.h).toBeCloseTo(240, 0);
    expect(hsl.s).toBeCloseTo(1, 1);
  });

  it('converts white to zero saturation', () => {
    const hsl = rgbToHsl({ r: 255, g: 255, b: 255 });
    expect(hsl.s).toBe(0);
    expect(hsl.l).toBeCloseTo(1, 1);
  });

  it('converts black to zero saturation', () => {
    const hsl = rgbToHsl({ r: 0, g: 0, b: 0 });
    expect(hsl.s).toBe(0);
    expect(hsl.l).toBe(0);
  });

  it('converts gray to zero saturation', () => {
    const hsl = rgbToHsl({ r: 128, g: 128, b: 128 });
    expect(hsl.s).toBe(0);
  });
});

describe('hslToHex', () => {
  it('converts red hsl to hex', () => {
    const hex = hslToHex({ h: 0, s: 1, l: 0.5 });
    expect(hex).toBe('#ff0000');
  });

  it('converts green hsl to hex', () => {
    const hex = hslToHex({ h: 120, s: 1, l: 0.5 });
    expect(hex).toBe('#00ff00');
  });

  it('converts blue hsl to hex', () => {
    const hex = hslToHex({ h: 240, s: 1, l: 0.5 });
    expect(hex).toBe('#0000ff');
  });

  it('converts achromatic (s=0) to gray', () => {
    const hex = hslToHex({ h: 0, s: 0, l: 0.5 });
    expect(hex).toBe('#808080');
  });

  it('handles hue wrapping above 360', () => {
    const hex = hslToHex({ h: 360, s: 1, l: 0.5 });
    expect(hex).toBe('#ff0000'); // same as h=0
  });

  it('round-trips through rgbToHsl', () => {
    const original = { r: 100, g: 150, b: 200 };
    const hsl = rgbToHsl(original);
    const hex = hslToHex(hsl);
    const rgb = hexToRgb(hex);
    expect(rgb.r).toBeCloseTo(original.r, -1);
    expect(rgb.g).toBeCloseTo(original.g, -1);
    expect(rgb.b).toBeCloseTo(original.b, -1);
  });
});

// ─── Font Presets ─────────────────────────────────────────────────

describe('font presets', () => {
  it('ALL_FONT_OPTIONS contains web-safe and google fonts', () => {
    expect(ALL_FONT_OPTIONS.length).toBe(WEB_SAFE_FONTS.length + GOOGLE_FONTS.length);
  });

  it('includes Google Sans in web-safe fonts', () => {
    expect(WEB_SAFE_FONTS).toContain('Google Sans');
  });

  it('includes common Google Fonts', () => {
    expect(GOOGLE_FONTS).toContain('Inter');
    expect(GOOGLE_FONTS).toContain('Roboto');
    expect(GOOGLE_FONTS).toContain('Poppins');
  });

  it('has no duplicate fonts', () => {
    const unique = new Set(ALL_FONT_OPTIONS);
    expect(unique.size).toBe(ALL_FONT_OPTIONS.length);
  });
});

// ─── DEFAULT_THEME_SETTINGS ───────────────────────────────────────

describe('DEFAULT_THEME_SETTINGS', () => {
  it('defaults to light mode', () => {
    expect(DEFAULT_THEME_SETTINGS.colorMode).toBe('light');
  });

  it('has scale factors of 1', () => {
    expect(DEFAULT_THEME_SETTINGS.cornerRadiusScale).toBe(1);
    expect(DEFAULT_THEME_SETTINGS.elevationIntensity).toBe(1);
  });

  it('has no custom font', () => {
    expect(DEFAULT_THEME_SETTINGS.fontFamily).toBeUndefined();
  });
});

// ─── Integration: Coca-Cola Branding ──────────────────────────────

describe('end-to-end: Coca-Cola brand theming', () => {
  const cocaColaRed = '#e01e2b';
  const cocaColaWhite = '#ffffff';

  it('generates a complete light theme from Coca-Cola colors', () => {
    const theme = generateWidgetTheme(cocaColaRed, cocaColaWhite, {
      colorMode: 'light',
      fontFamily: 'Roboto',
      cornerRadiusScale: 1.2,
      elevationIntensity: 1,
    });

    // Primary should be the red
    expect(theme['--chat-messenger-color--primary']).toBe(cocaColaRed);

    // On-primary should be white (contrast against red)
    expect(theme['--chat-messenger-color--on-primary']).toBe('#ffffff');

    // Font should be Roboto
    expect(theme['--chat-messenger-font-family']).toBe('Roboto');

    // Corner radius should be scaled up
    expect(theme['--chat-messenger-shape--corner-value-small']).toBe('10px');
  });

  it('generates a complete dark theme from Coca-Cola colors', () => {
    const theme = generateWidgetTheme(cocaColaRed, cocaColaWhite, {
      colorMode: 'dark',
    });

    // Dark surfaces
    expect(theme['--chat-messenger-color--surface']).toBe('#1b1b1b');

    // Primary should be lightened for dark mode
    const primaryRgb = hexToRgb(theme['--chat-messenger-color--primary']);
    expect(primaryRgb.r).toBeGreaterThan(200); // lighter red
  });

  it('CSS output is valid for injection', () => {
    const theme = generateWidgetTheme(cocaColaRed, cocaColaWhite);
    const css = themeTokensToCss(theme);

    expect(css).not.toContain('undefined');
    expect(css).not.toContain('NaN');
    expect(css).toMatch(/chat-messenger \{[\s\S]+\}/);
  });
});
