import type { LaunchpadConfig } from '@/lib/types';
import {
  buildShareUrl,
  decodeShareConfig,
  encodeShareConfig,
  parseShareUrl,
} from '@/lib/share';

const baseConfig: LaunchpadConfig = {
  deploymentId: 'projects/demo/locations/us-central1/apps/acme/deployments/dep-001',
  companyUrl: 'https://acme.com',
  companyName: 'Acme',
  agentName: 'Ava',
  widgetMode: 'chat-messenger',
  triggers: [],
  overrides: {
    primaryColor: '#1f5eff',
    accentColor: '#ff6b6b',
    logoUrl: 'https://cdn.acme.com/logo.svg',
    tagline: 'Fast support for modern teams',
    backgroundImage: 'https://images.acme.com/hero.jpg',
  },
};

describe('encodeShareConfig / decodeShareConfig', () => {
  it('round-trips a full config', () => {
    const token = encodeShareConfig(baseConfig);
    const decoded = decodeShareConfig(token);

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data).toEqual(baseConfig);
    }
  });

  it('produces URL-safe token', () => {
    const token = encodeShareConfig(baseConfig);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token.includes('+')).toBe(false);
    expect(token.includes('/')).toBe(false);
    expect(token.includes('=')).toBe(false);
  });

  it('is deterministic for equal payloads', () => {
    const tokenA = encodeShareConfig(baseConfig);
    const tokenB = encodeShareConfig({ ...baseConfig });
    expect(tokenA).toBe(tokenB);
  });

  it('changes token when payload changes', () => {
    const tokenA = encodeShareConfig(baseConfig);
    const tokenB = encodeShareConfig({ ...baseConfig, agentName: 'Leo' });
    expect(tokenA).not.toBe(tokenB);
  });

  it('returns decode error for invalid token', () => {
    const decoded = decodeShareConfig('$$$not-valid$$$');
    expect(decoded.ok).toBe(false);
  });

  it('returns decode error for non-object JSON', () => {
    const token = Buffer.from('"hello"', 'utf8').toString('base64url');
    const decoded = decodeShareConfig(token);
    expect(decoded.ok).toBe(false);
  });

  it('returns decode error when required fields are missing', () => {
    const malformed = Buffer.from(
      JSON.stringify({ companyName: 'Acme' }),
      'utf8'
    ).toString('base64url');

    const decoded = decodeShareConfig(malformed);
    expect(decoded.ok).toBe(false);
  });

  it.each([
    'a',
    'abc',
    '123___',
    '!!',
    '{"x":1}',
    '%7B%7D',
    '🧪',
    '.',
    '-',
    '_',
  ])('handles arbitrary decode input %s without throwing', (token) => {
    expect(() => decodeShareConfig(token)).not.toThrow();
  });

  it('preserves empty overrides', () => {
    const token = encodeShareConfig({ ...baseConfig, overrides: {} });
    const decoded = decodeShareConfig(token);

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.overrides).toEqual({});
    }
  });

  it.each([
    ['companyName', 'Acme Retail'],
    ['agentName', 'Olivia'],
    ['deploymentId', 'projects/p/locations/l/apps/a/deployments/d'],
  ])('persists key field updates: %s', (field, value) => {
    const token = encodeShareConfig({ ...baseConfig, [field]: value } as never);
    const decoded = decodeShareConfig(token);

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data[field as keyof LaunchpadConfig]).toBe(value);
    }
  });
});

describe('buildShareUrl / parseShareUrl', () => {
  it('builds URL with encoded config param', () => {
    const url = buildShareUrl(baseConfig, 'https://launchpad.example.com', '/demo');
    expect(url).toContain('https://launchpad.example.com/demo?config=');
  });

  it('normalizes origin and path slashes', () => {
    const url = buildShareUrl(baseConfig, 'https://launchpad.example.com/', 'demo');
    expect(url.startsWith('https://launchpad.example.com/demo?config=')).toBe(true);
  });

  it('defaults path to /demo', () => {
    const url = buildShareUrl(baseConfig, 'https://launchpad.example.com');
    expect(url.startsWith('https://launchpad.example.com/demo?config=')).toBe(true);
  });

  it('parses config from full URL', () => {
    const url = buildShareUrl(baseConfig, 'https://launchpad.example.com', '/demo');
    const parsed = parseShareUrl(url);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.companyName).toBe('Acme');
    }
  });

  it('parses config from raw query string', () => {
    const token = encodeShareConfig(baseConfig);
    const parsed = parseShareUrl(`?config=${token}`);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.agentName).toBe('Ava');
    }
  });

  it('returns error when config param missing', () => {
    const parsed = parseShareUrl('https://launchpad.example.com/demo');
    expect(parsed.ok).toBe(false);
  });

  it('returns error when config param is empty', () => {
    const parsed = parseShareUrl('https://launchpad.example.com/demo?config=');
    expect(parsed.ok).toBe(false);
  });

  it.each([
    ['https://launchpad.example.com/demo?config=bad', false],
    ['?config=bad', false],
    ['config=bad', false],
  ])('returns decode errors for malformed config in %s', (input, success) => {
    const parsed = parseShareUrl(input);
    expect(parsed.ok).toBe(success);
  });
});
