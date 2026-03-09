import {
  contrastRatio,
  createBrandPalette,
  hexToRgb,
  isValidHexColor,
  mixColors,
  normalizeHexColor,
  pickReadableTextColor,
  relativeLuminance,
  rgbToHex,
} from '@/lib/color';

describe('isValidHexColor', () => {
  it.each([
    '#fff',
    '#000',
    '#ABC',
    '#a1b2c3',
    '#A1B2C3',
    '#09f',
    '#123456',
    '#abcdef',
    '#654321',
    '#FEDCBA',
  ])('accepts valid hex color %s', (input) => {
    expect(isValidHexColor(input)).toBe(true);
  });

  it.each([
    '',
    'fff',
    '#ff',
    '#ffff',
    '#fffff',
    '#fffffff',
    '#ggg',
    '#12x45z',
    'rgb(1,2,3)',
    '#12345g',
    '#1234',
    '#1234567',
  ])('rejects invalid hex color %s', (input) => {
    expect(isValidHexColor(input)).toBe(false);
  });
});

describe('normalizeHexColor', () => {
  it.each([
    ['#fff', '#ffffff'],
    ['#000', '#000000'],
    ['#ABC', '#aabbcc'],
    [' #09F ', '#0099ff'],
    ['#a1b2c3', '#a1b2c3'],
    ['#A1B2C3', '#a1b2c3'],
    ['invalid', '#1f5eff'],
    ['', '#1f5eff'],
    ['#12', '#1f5eff'],
    ['#12345g', '#1f5eff'],
    ['#f0f0f0', '#f0f0f0'],
    ['#1f5eff', '#1f5eff'],
  ])('normalizes %s -> %s', (input, expected) => {
    expect(normalizeHexColor(input)).toBe(expected);
  });

  it('uses a provided fallback when input is invalid', () => {
    expect(normalizeHexColor('bad', '#112233')).toBe('#112233');
  });
});

describe('hexToRgb and rgbToHex', () => {
  it.each([
    ['#000000', { r: 0, g: 0, b: 0 }],
    ['#ffffff', { r: 255, g: 255, b: 255 }],
    ['#ff0000', { r: 255, g: 0, b: 0 }],
    ['#00ff00', { r: 0, g: 255, b: 0 }],
    ['#0000ff', { r: 0, g: 0, b: 255 }],
    ['#123456', { r: 18, g: 52, b: 86 }],
    ['#abcdef', { r: 171, g: 205, b: 239 }],
    ['#fefefe', { r: 254, g: 254, b: 254 }],
  ])('hexToRgb converts %s', (hex, expected) => {
    expect(hexToRgb(hex)).toEqual(expected);
  });

  it.each([
    [{ r: 0, g: 0, b: 0 }, '#000000'],
    [{ r: 255, g: 255, b: 255 }, '#ffffff'],
    [{ r: 255, g: 0, b: 0 }, '#ff0000'],
    [{ r: 0, g: 255, b: 0 }, '#00ff00'],
    [{ r: 0, g: 0, b: 255 }, '#0000ff'],
    [{ r: 18, g: 52, b: 86 }, '#123456'],
    [{ r: 171, g: 205, b: 239 }, '#abcdef'],
    [{ r: 1, g: 2, b: 3 }, '#010203'],
  ])('rgbToHex converts %j', (rgb, expected) => {
    expect(rgbToHex(rgb)).toBe(expected);
  });

  it('throws for invalid hex input', () => {
    expect(() => hexToRgb('oops')).toThrow(/hex/i);
  });
});

describe('relativeLuminance and contrastRatio', () => {
  it.each([
    ['#000000', 0],
    ['#ffffff', 1],
  ])('returns known luminance for %s', (color, expected) => {
    expect(relativeLuminance(color)).toBeCloseTo(expected, 4);
  });

  it.each([
    ['#000000', '#ffffff', 21],
    ['#ffffff', '#000000', 21],
    ['#777777', '#ffffff', 4.48],
    ['#1f5eff', '#ffffff', 5.12],
  ])('computes contrast ratio %s vs %s', (a, b, expected) => {
    expect(contrastRatio(a, b)).toBeCloseTo(expected, 1);
  });
});

describe('pickReadableTextColor', () => {
  it.each([
    ['#000000', '#ffffff'],
    ['#ffffff', '#111111'],
    ['#1f5eff', '#ffffff'],
    ['#ffd166', '#111111'],
    ['#06d6a0', '#111111'],
    ['#2d3142', '#ffffff'],
    ['#f8f9fa', '#111111'],
    ['#343a40', '#ffffff'],
    ['#e63946', '#111111'],
    ['#f4a261', '#111111'],
  ])('picks readable text color for %s', (background, expected) => {
    expect(pickReadableTextColor(background)).toBe(expected);
  });
});

describe('mixColors', () => {
  it.each([
    ['#000000', '#ffffff', 0, '#000000'],
    ['#000000', '#ffffff', 1, '#ffffff'],
    ['#ff0000', '#0000ff', 0.5, '#800080'],
    ['#00ff00', '#0000ff', 0.5, '#008080'],
    ['#123456', '#abcdef', 0.25, '#385a7c'],
    ['#123456', '#abcdef', 0.75, '#85a7c9'],
    ['#ffffff', '#000000', 0.2, '#cccccc'],
    ['#ffffff', '#000000', 0.8, '#333333'],
  ])('mixes %s and %s by %f -> %s', (a, b, ratio, expected) => {
    expect(mixColors(a, b, ratio)).toBe(expected);
  });

  it('clamps ratio below 0', () => {
    expect(mixColors('#ff0000', '#0000ff', -2)).toBe('#ff0000');
  });

  it('clamps ratio above 1', () => {
    expect(mixColors('#ff0000', '#0000ff', 2)).toBe('#0000ff');
  });
});

describe('createBrandPalette', () => {
  it('creates a complete palette with stable keys', () => {
    const palette = createBrandPalette('#1f5eff', '#ff6b6b');
    expect(palette).toMatchObject({
      primary: '#1f5eff',
      accent: '#ff6b6b',
    });
    expect(Object.keys(palette).sort()).toEqual(
      [
        'accent',
        'accentSoft',
        'border',
        'primary',
        'primarySoft',
        'surface',
        'surfaceAlt',
        'textOnAccent',
        'textOnPrimary',
      ].sort()
    );
  });

  it.each([
    ['#1f5eff', '#ff6b6b'],
    ['#0d9488', '#f97316'],
    ['#6d28d9', '#14b8a6'],
    ['#1d4ed8', '#db2777'],
    ['#0284c7', '#84cc16'],
    ['#ea580c', '#2563eb'],
    ['#be185d', '#22c55e'],
    ['#334155', '#f59e0b'],
    ['#16a34a', '#ef4444'],
    ['#0f172a', '#38bdf8'],
    ['#3b82f6', '#f43f5e'],
    ['#7c3aed', '#10b981'],
    ['#1e40af', '#f59e0b'],
    ['#0f766e', '#e11d48'],
    ['#4f46e5', '#06b6d4'],
    ['#0891b2', '#a855f7'],
    ['#1f2937', '#fb7185'],
    ['#22c55e', '#3b82f6'],
    ['#ef4444', '#0ea5e9'],
    ['#6366f1', '#f97316'],
  ])('creates readable text colors for brand %s / %s', (primary, accent) => {
    const palette = createBrandPalette(primary, accent);
    expect(contrastRatio(palette.primary, palette.textOnPrimary)).toBeGreaterThanOrEqual(4.45);
    expect(contrastRatio(palette.accent, palette.textOnAccent)).toBeGreaterThanOrEqual(4.45);
    expect(isValidHexColor(palette.surface)).toBe(true);
    expect(isValidHexColor(palette.surfaceAlt)).toBe(true);
    expect(isValidHexColor(palette.border)).toBe(true);
    expect(isValidHexColor(palette.primarySoft)).toBe(true);
    expect(isValidHexColor(palette.accentSoft)).toBe(true);
  });
});
