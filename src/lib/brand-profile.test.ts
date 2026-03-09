import type { BrandExtractionResult, LaunchpadConfig } from '@/lib/types';

import { buildBrandProfile } from '@/lib/brand-profile';

const config: LaunchpadConfig = {
  deploymentId: 'projects/demo/locations/us-central1/apps/acme/deployments/dep-abc',
  companyUrl: 'https://acme.com',
  companyName: 'Acme',
  agentName: 'Ava',
  overrides: {},
};

const extraction: BrandExtractionResult = {
  companyName: 'Acme Extracted',
  logoUrl: 'https://cdn.acme.com/logo.svg',
  faviconUrl: 'https://acme.com/favicon.ico',
  colors: {
    primary: '#1f5eff',
    secondary: '#22c55e',
    accent: '#ff6b6b',
  },
  fontFamily: 'Avenir Next',
  tagline: 'Extracted tagline',
  confidence: {
    companyName: 0.9,
  },
};

describe('buildBrandProfile', () => {
  it('uses extracted values when available', () => {
    const profile = buildBrandProfile(config, extraction);

    expect(profile.companyName).toBe('Acme Extracted');
    expect(profile.logoUrl).toBe('https://cdn.acme.com/logo.svg');
    expect(profile.primaryColor).toBe('#1f5eff');
    expect(profile.accentColor).toBe('#ff6b6b');
    expect(profile.fontFamily).toBe('Avenir Next');
    expect(profile.tagline).toBe('Extracted tagline');
    expect(profile.backgroundImage).toBeUndefined();
  });

  it('falls back to config when extraction missing', () => {
    const profile = buildBrandProfile(config, null);

    expect(profile.companyName).toBe('Acme');
    expect(profile.logoUrl).toBe('https://acme.com/favicon.ico');
    expect(profile.primaryColor).toBe('#2563eb');
    expect(profile.accentColor).toBe('#7c3aed');
    expect(profile.fontFamily).toBe('Manrope');
  });

  it('applies overrides over extracted values', () => {
    const profile = buildBrandProfile(
      {
        ...config,
        overrides: {
          primaryColor: '#0ea5e9',
          accentColor: '#e11d48',
          logoUrl: 'https://override/logo.png',
          tagline: 'Override tagline',
          backgroundImage: 'https://images.override/bg.jpg',
        },
      },
      extraction
    );

    expect(profile.primaryColor).toBe('#0ea5e9');
    expect(profile.accentColor).toBe('#e11d48');
    expect(profile.logoUrl).toBe('https://override/logo.png');
    expect(profile.tagline).toBe('Override tagline');
    expect(profile.backgroundImage).toBe('https://images.override/bg.jpg');
  });

  it('normalizes override colors', () => {
    const profile = buildBrandProfile(
      {
        ...config,
        overrides: {
          primaryColor: '#ABC',
          accentColor: '#09F',
        },
      },
      extraction
    );

    expect(profile.primaryColor).toBe('#aabbcc');
    expect(profile.accentColor).toBe('#0099ff');
  });

  it.each([
    [null, 'https://acme.com/favicon.ico'],
    [{ ...extraction, logoUrl: '' }, 'https://acme.com/favicon.ico'],
    [{ ...extraction, logoUrl: 'https://cdn.acme.com/logo.svg' }, 'https://cdn.acme.com/logo.svg'],
  ])('resolves logo fallback %#', (input, expected) => {
    const profile = buildBrandProfile(config, input as never);
    expect(profile.logoUrl).toBe(expected);
  });
});
