import {
  extractBrandFromHtml,
  extractColors,
  extractCompanyName,
  extractFontFamily,
  extractLogo,
  extractTagline,
  validatePublicHttpUrl,
} from '@/lib/brand-extraction';

describe('validatePublicHttpUrl', () => {
  it.each([
    'https://example.com',
    'http://example.com',
    'https://www.example.com/path',
    'https://sub.example.com/path?q=1',
  ])('accepts public URL %s', (url) => {
    expect(() => validatePublicHttpUrl(url)).not.toThrow();
  });

  it.each([
    'ftp://example.com',
    'javascript:alert(1)',
    'file:///tmp/a',
    'not-a-url',
    'http://localhost:3000',
    'https://127.0.0.1',
    'https://10.0.0.1',
    'https://192.168.1.1',
    'https://[::1]',
  ])('rejects URL %s', (url) => {
    expect(() => validatePublicHttpUrl(url)).toThrow();
  });
});

describe('extractCompanyName', () => {
  it('prefers og:site_name', () => {
    const html = '<meta property="og:site_name" content="Acme Inc" /><title>Other</title>';
    const url = new URL('https://example.com');

    const value = extractCompanyName(html, url);
    expect(value.value).toBe('Acme Inc');
    expect(value.confidence).toBeGreaterThan(0.8);
  });

  it('falls back to title', () => {
    const html = '<title>Acme | Official Site</title>';
    const url = new URL('https://example.com');

    const value = extractCompanyName(html, url);
    expect(value.value).toContain('Acme');
    expect(value.confidence).toBeGreaterThan(0.6);
  });

  it('falls back to domain when metadata is absent', () => {
    const html = '<html></html>';
    const url = new URL('https://stellar-support.io');

    const value = extractCompanyName(html, url);
    expect(value.value).toBe('Stellar-support');
    expect(value.confidence).toBeLessThan(0.5);
  });
});

describe('extractLogo', () => {
  const url = new URL('https://example.com');

  it('prefers apple touch icon', () => {
    const html = '<link rel="apple-touch-icon" href="/apple.png" />';
    const logo = extractLogo(html, url);

    expect(logo.logoUrl).toBe('https://example.com/apple.png');
    expect(logo.confidence).toBeGreaterThan(0.8);
  });

  it('falls back to og:image', () => {
    const html = '<meta property="og:image" content="https://cdn.example.com/logo.png" />';
    const logo = extractLogo(html, url);

    expect(logo.logoUrl).toBe('https://cdn.example.com/logo.png');
    expect(logo.confidence).toBeGreaterThan(0.6);
  });

  it('falls back to favicon', () => {
    const html = '<link rel="icon" href="/favicon.ico" />';
    const logo = extractLogo(html, url);

    expect(logo.logoUrl).toBe('https://example.com/favicon.ico');
    expect(logo.faviconUrl).toBe('https://example.com/favicon.ico');
  });

  it('uses default favicon when no links exist', () => {
    const html = '<html></html>';
    const logo = extractLogo(html, url);

    expect(logo.logoUrl).toBe('https://example.com/favicon.ico');
    expect(logo.faviconUrl).toBe('https://example.com/favicon.ico');
  });
});

describe('extractColors', () => {
  it('uses theme-color first', () => {
    const html = '<meta name="theme-color" content="#1f5eff" />';
    const result = extractColors(html);

    expect(result.colors.primary).toBe('#1f5eff');
    expect(result.confidence).toBeGreaterThan(0.8);
  });

  it('extracts css variable colors', () => {
    const html = `
      <style>
        :root {
          --primary: #123456;
          --accent: #ff6b6b;
          --secondary: #22c55e;
        }
      </style>
    `;

    const result = extractColors(html);
    expect(result.colors.primary).toBe('#123456');
    expect(result.colors.secondary).toBe('#ff6b6b');
    expect(result.colors.accent).toBe('#22c55e');
  });

  it('extracts rgb colors', () => {
    const html = `
      <style>
        body { color: rgb(31, 94, 255); background: rgb(248, 250, 252); }
      </style>
    `;

    const result = extractColors(html);
    expect(result.colors.primary).toBe('#1f5eff');
  });

  it('falls back to defaults with low confidence when no colors found', () => {
    const html = '<html><body>No style</body></html>';
    const result = extractColors(html);

    expect(result.colors.primary).toBe('#2563eb');
    expect(result.confidence).toBeLessThan(0.2);
  });

  it.each([
    '#fff',
    '#000',
    '#111111',
    '#fafafa',
    '#eeeeee',
  ])('filters neutral color %s from primary candidates', (neutral) => {
    const html = `<style>:root{--primary:${neutral};--accent:#ff6b6b;--secondary:#22c55e;}</style>`;
    const result = extractColors(html);

    expect(result.colors.primary).not.toBe(normalize(neutral));
  });
});

describe('extractFontFamily', () => {
  it('extracts from Google Fonts link', () => {
    const html = '<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;700" />';
    const font = extractFontFamily(html);

    expect(font.fontFamily).toBe('Plus Jakarta Sans');
    expect(font.confidence).toBeGreaterThan(0.8);
  });

  it('extracts from body style', () => {
    const html = '<style>body { font-family: "Avenir Next", sans-serif; }</style>';
    const font = extractFontFamily(html);

    expect(font.fontFamily).toBe('Avenir Next');
  });

  it('falls back to Inter', () => {
    const html = '<html></html>';
    const font = extractFontFamily(html);

    expect(font.fontFamily).toBe('Inter');
    expect(font.confidence).toBeLessThan(0.2);
  });
});

describe('extractTagline', () => {
  it('prefers og:description', () => {
    const html = '<meta property="og:description" content="AI support for every customer" />';
    expect(extractTagline(html)).toBe('AI support for every customer');
  });

  it('falls back to meta description', () => {
    const html = '<meta name="description" content="Fast onboarding for customer teams" />';
    expect(extractTagline(html)).toBe('Fast onboarding for customer teams');
  });

  it('returns undefined for long descriptions', () => {
    const html = `<meta name="description" content="${'x'.repeat(200)}" />`;
    expect(extractTagline(html)).toBeUndefined();
  });
});

describe('extractBrandFromHtml', () => {
  it('builds a combined result object', () => {
    const html = `
      <title>Acme Support</title>
      <meta property="og:site_name" content="Acme" />
      <meta name="theme-color" content="#1f5eff" />
      <meta property="og:description" content="Always-on support" />
      <link rel="icon" href="/favicon.ico" />
      <style>
        body { font-family: "Avenir Next", sans-serif; }
      </style>
    `;

    const result = extractBrandFromHtml(html, new URL('https://acme.com'));

    expect(result.companyName).toBe('Acme');
    expect(result.logoUrl).toContain('favicon.ico');
    expect(result.colors.primary).toBe('#1f5eff');
    expect(result.fontFamily).toBe('Avenir Next');
    expect(result.tagline).toBe('Always-on support');
    expect(result.confidence.companyName).toBeGreaterThan(0);
  });
});

function normalize(value: string): string {
  const clean = value.replace('#', '').toLowerCase();
  if (clean.length === 3) {
    return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`;
  }
  return `#${clean}`;
}
