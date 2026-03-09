/**
 * Integration tests: full pipeline from brand extraction through HTML generation and share URL.
 * Merged from Claude Code build.
 */
import { describe, it, expect } from 'vitest';

import { extractBrandFromHtml, detectIndustry } from '@/lib/brand-extraction';
import { buildBrandProfile } from '@/lib/brand-profile';
import { generateStandaloneDemoHtml } from '@/lib/demo-html';
import { buildShareUrl, decodeShareConfig } from '@/lib/share';
import { parseLaunchpadInput, createDefaultDemoTriggers } from '@/lib/validation';
import { contrastRatio, meetsWcagAA, hexWithAlpha } from '@/lib/color';
import type { LaunchpadConfig } from '@/lib/types';

// ---------------------------------------------------------------------------
// Sample brand HTML fixture
// ---------------------------------------------------------------------------

const BRAND_HTML = `
<!DOCTYPE html>
<html>
<head>
  <title>NovaTech Solutions - Enterprise AI</title>
  <meta property="og:site_name" content="NovaTech" />
  <meta name="theme-color" content="#7c3aed" />
  <meta name="description" content="Next-generation AI for enterprise teams" />
  <link rel="apple-touch-icon" href="/apple-icon.png" />
  <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;700" rel="stylesheet" />
  <style>:root { --primary: #7c3aed; --accent: #db2777; }</style>
</head>
<body>
  <p>Enterprise software platform api developer cloud saas technology digital solutions</p>
  <p>Enterprise compliance governance institutional solutions enterprise</p>
</body>
</html>
`;

// ---------------------------------------------------------------------------
// Full pipeline: brand extraction → config → HTML generation
// ---------------------------------------------------------------------------

describe('End-to-end: brand extraction to demo HTML', () => {
  const url = new URL('https://novatech.io');

  it('extracts brand from HTML and builds a valid LaunchpadConfig', () => {
    const brand = extractBrandFromHtml(BRAND_HTML, url);

    const config: LaunchpadConfig = {
      deploymentId: 'projects/novatech/locations/us-central1/apps/demo/deployments/dep-abc',
      companyUrl: 'https://novatech.io',
      companyName: brand.companyName,
      agentName: 'Nova',
      widgetMode: 'chat-messenger',
      overrides: {
        primaryColor: brand.colors.primary,
      },
      triggers: createDefaultDemoTriggers(),
    };

    const parsed = parseLaunchpadInput(config);
    expect(parsed.companyName).toBe('NovaTech');
    expect(parsed.deploymentId).toBeTruthy();
  });

  it('generates standalone HTML containing brand name and agent name', () => {
    const brand = extractBrandFromHtml(BRAND_HTML, url);
    const config: LaunchpadConfig = {
      deploymentId: 'projects/novatech/locations/us-central1/apps/demo/deployments/dep-abc',
      companyUrl: 'https://novatech.io',
      companyName: brand.companyName,
      agentName: 'Nova',
      widgetMode: 'chat-messenger',
      overrides: {},
      triggers: createDefaultDemoTriggers(),
    };

    const profile = buildBrandProfile(config, brand);
    const html = generateStandaloneDemoHtml(config, profile);

    expect(html).toContain('NovaTech');
    expect(html).toContain('Nova');
    expect(html).toContain('chat-messenger');
  });

  it('uses extracted primary color in the generated HTML', () => {
    const brand = extractBrandFromHtml(BRAND_HTML, url);
    const config: LaunchpadConfig = {
      deploymentId: 'projects/novatech/locations/us-central1/apps/demo/deployments/dep-abc',
      companyUrl: 'https://novatech.io',
      companyName: brand.companyName,
      agentName: 'Nova',
      widgetMode: 'chat-messenger',
      overrides: { primaryColor: brand.colors.primary },
      triggers: [],
    };

    const profile = buildBrandProfile(config, brand);
    const html = generateStandaloneDemoHtml(config, profile);
    // Extracted color #7c3aed should appear in the CSS vars
    expect(html).toContain('#7c3aed');
  });

  it('round-trips config through share URL encoding', () => {
    const brand = extractBrandFromHtml(BRAND_HTML, url);
    const config: LaunchpadConfig = {
      deploymentId: 'projects/novatech/locations/us-central1/apps/demo/deployments/dep-abc',
      companyUrl: 'https://novatech.io',
      companyName: brand.companyName,
      agentName: 'Nova',
      widgetMode: 'chat-messenger',
      overrides: { primaryColor: brand.colors.primary },
      triggers: createDefaultDemoTriggers(),
    };

    const shareUrl = buildShareUrl(config, 'https://launchpad.example.com', '/demo');
    const token = new URL(shareUrl).searchParams.get('config')!;
    const decoded = decodeShareConfig(token);

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.companyName).toBe('NovaTech');
      expect(decoded.data.agentName).toBe('Nova');
      expect(decoded.data.triggers.length).toBe(3);
    }
  });
});

// ---------------------------------------------------------------------------
// Share URL pipeline
// ---------------------------------------------------------------------------

describe('Share URL pipeline integration', () => {
  const config: LaunchpadConfig = {
    deploymentId: 'projects/test/locations/us/apps/test/deployments/dep-1',
    companyUrl: 'https://testco.com',
    companyName: 'TestCo',
    agentName: 'Alex',
    widgetMode: 'chat-messenger',
    overrides: { primaryColor: '#059669', accentColor: '#d97706' },
    triggers: [
      { id: 'pricing', label: 'Get pricing', message: 'Tell me about pricing' },
      { id: 'sales', label: 'Talk to sales', message: 'Connect me with sales' },
    ],
  };

  it('buildShareUrl produces a URL that decodes back to the same config', () => {
    const shareUrl = buildShareUrl(config, 'https://launchpad.example.com', '/demo');
    const token = new URL(shareUrl).searchParams.get('config')!;
    const decoded = decodeShareConfig(token);

    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.companyName).toBe('TestCo');
      expect(decoded.data.triggers).toHaveLength(2);
    }
  });

  it('generated HTML from config contains trigger labels', () => {
    const profile = buildBrandProfile(config, null);
    const html = generateStandaloneDemoHtml(config, profile);
    expect(html).toContain('Get pricing');
    expect(html).toContain('Talk to sales');
  });

  it('generated HTML from config uses brand color from overrides', () => {
    const profile = buildBrandProfile(config, null);
    const html = generateStandaloneDemoHtml(config, profile);
    expect(html).toContain('#059669');
  });

  it('df-messenger widget mode generates df-messenger element instead of chat-messenger element', () => {
    const dfConfig: LaunchpadConfig = { ...config, widgetMode: 'df-messenger' };
    const profile = buildBrandProfile(dfConfig, null);
    const html = generateStandaloneDemoHtml(dfConfig, profile);
    // df-messenger element must appear
    expect(html).toContain('<df-messenger');
    // chat-messenger element must NOT appear (CSS vars like --chat-messenger-color are ok)
    expect(html).not.toContain('<chat-messenger');
  });
});

// ---------------------------------------------------------------------------
// Color utility integration
// ---------------------------------------------------------------------------

describe('Color utility integration', () => {
  it('contrastRatio + meetsWcagAA pipeline works for dark text on light background', () => {
    const ratio = contrastRatio('#000000', '#ffffff');
    expect(ratio).toBeCloseTo(21, 0);
    expect(meetsWcagAA('#000000', '#ffffff')).toBe(true);
  });

  it('meetsWcagAA fails for low-contrast colors', () => {
    expect(meetsWcagAA('#aaaaaa', '#ffffff')).toBe(false);
  });

  it('hexWithAlpha produces rgba string', () => {
    const result = hexWithAlpha('#2563eb', 0.15);
    expect(result).toMatch(/^rgba\(/);
    expect(result).toContain('0.15');
  });
});

// ---------------------------------------------------------------------------
// Industry detection integration
// ---------------------------------------------------------------------------

describe('Industry detection', () => {
  it('detects Technology industry from API/SaaS content', () => {
    const html = '<html><body>cloud saas api platform software developer digital app tech</body></html>';
    const result = detectIndustry(html);
    expect(result.industry).toBe('Technology');
    expect(result.confidence).toBeGreaterThan(0.3);
  });

  it('detects Healthcare industry from medical content', () => {
    const html = '<html><body>health medical doctor patient hospital clinic pharmacy wellness</body></html>';
    const result = detectIndustry(html);
    expect(result.industry).toBe('Healthcare');
  });

  it('detects Retail industry from ecommerce content', () => {
    const html = '<html><body>shop store cart product buy price sale retail ecommerce</body></html>';
    const result = detectIndustry(html);
    expect(result.industry).toBe('Retail');
  });
});

// ---------------------------------------------------------------------------
// HTML generator security
// ---------------------------------------------------------------------------

describe('HTML generator security', () => {
  const baseConfig: LaunchpadConfig = {
    deploymentId: 'projects/test/locations/us/apps/test/deployments/dep-1',
    companyUrl: 'https://test.com',
    companyName: 'Test',
    agentName: 'Bot',
    widgetMode: 'chat-messenger',
    overrides: {},
    triggers: [],
  };

  it('escapes HTML special characters in company name', () => {
    const config = { ...baseConfig, companyName: '<script>alert("xss")</script>' };
    const profile = buildBrandProfile(config, null);
    const html = generateStandaloneDemoHtml(config, profile);
    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('escapes trigger message for safe HTML attribute embedding', () => {
    const config = {
      ...baseConfig,
      triggers: [
        { id: 'xss', label: 'Test', message: 'Hello "world" & more' },
      ],
    };
    const profile = buildBrandProfile(config, null);
    const html = generateStandaloneDemoHtml(config, profile);
    // message is embedded in data-trigger-message attribute — must be escaped
    expect(html).not.toContain('"world"');
    expect(html).toContain('&quot;world&quot;');
  });

  it('deployment ID is included safely in widget config', () => {
    const config = {
      ...baseConfig,
      deploymentId: 'projects/real-project/locations/us-central1/apps/abc/deployments/dep-123',
    };
    const profile = buildBrandProfile(config, null);
    const html = generateStandaloneDemoHtml(config, profile);
    expect(html).toContain('projects/real-project/locations/us-central1/apps/abc/deployments/dep-123');
  });
});
