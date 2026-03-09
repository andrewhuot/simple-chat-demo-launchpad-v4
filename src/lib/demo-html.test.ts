import type { BrandProfile, LaunchpadConfig } from '@/lib/types';
import {
  buildWidgetMarkup,
  escapeHtml,
  generateStandaloneDemoHtml,
} from '@/lib/demo-html';

const config: LaunchpadConfig = {
  deploymentId: 'projects/demo/locations/us-central1/apps/acme/deployments/dep-abc',
  companyUrl: 'https://acme.com',
  companyName: 'Acme',
  agentName: 'Ava',
  widgetMode: 'chat-messenger',
  overrides: {},
  triggers: [
    {
      id: 'ask-pricing',
      label: 'Ask about pricing',
      message: 'Can you explain pricing tiers?',
    },
    {
      id: 'ask-security',
      label: 'Ask about security',
      message: 'What compliance certifications are supported?',
    },
  ],
};

const brand: BrandProfile = {
  companyName: 'Acme',
  logoUrl: 'https://cdn.acme.com/logo.svg',
  primaryColor: '#1f5eff',
  accentColor: '#ff6b6b',
  fontFamily: 'Plus Jakarta Sans',
  tagline: 'Always-on support for modern teams',
};

describe('escapeHtml', () => {
  it.each([
    ['<script>', '&lt;script&gt;'],
    ['"quoted"', '&quot;quoted&quot;'],
    ["it's", 'it&#39;s'],
    ['x & y', 'x &amp; y'],
    ['safe', 'safe'],
  ])('escapes %s', (input, expected) => {
    expect(escapeHtml(input)).toBe(expected);
  });
});

describe('buildWidgetMarkup', () => {
  it('builds chat-messenger markup by default', () => {
    const markup = buildWidgetMarkup(config, brand);

    expect(markup).toContain('<chat-messenger');
    expect(markup).toContain(
      '&quot;deployment-id&quot;:&quot;projects/demo/locations/us-central1/apps/acme/deployments/dep-abc&quot;'
    );
    expect(markup).toContain('chat-title="Ava"');
    expect(markup).toContain('chat-title-icon="https://cdn.acme.com/logo.svg"');
  });

  it('builds df-messenger markup when mode is df-messenger', () => {
    const markup = buildWidgetMarkup({ ...config, widgetMode: 'df-messenger' }, brand);

    expect(markup).toContain('<df-messenger');
    expect(markup).toContain('chat-title="Ava"');
    expect(markup).toContain('project-id="demo"');
  });

  it('escapes dangerous values in markup attributes', () => {
    const dangerous = buildWidgetMarkup(
      { ...config, agentName: 'Ava" onclick="alert(1)' },
      { ...brand, logoUrl: 'https://cdn.acme.com/logo.svg?x=<script>' }
    );

    expect(dangerous).not.toContain('onclick=');
    expect(dangerous).toContain('&quot;');
    expect(dangerous).not.toContain('<script>');
  });
});

describe('generateStandaloneDemoHtml', () => {
  it('returns a complete HTML document', () => {
    const html = generateStandaloneDemoHtml(config, brand);

    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<head>');
    expect(html).toContain('<body>');
    expect(html).toContain('</html>');
  });

  it('includes the brand and headline content', () => {
    const html = generateStandaloneDemoHtml(config, brand);

    expect(html).toContain('Acme');
    expect(html).toContain('Always-on support for modern teams');
    expect(html).toContain('Talk to Ava');
  });

  it('includes trigger buttons with data attributes', () => {
    const html = generateStandaloneDemoHtml(config, brand);

    expect(html).toContain('data-trigger-id="ask-pricing"');
    expect(html).toContain('data-trigger-message="Can you explain pricing tiers?"');
    expect(html).toContain('data-trigger-id="ask-security"');
  });

  it('includes runtime script for trigger click handling', () => {
    const html = generateStandaloneDemoHtml(config, brand);

    expect(html).toContain('querySelectorAll("[data-trigger-message]")');
    expect(html).toContain('sendQuery');
    expect(html).toContain('sendMessageToAgent');
  });

  it('loads chat messenger assets from gstatic and includes chat-messenger shim', () => {
    const html = generateStandaloneDemoHtml(config, brand);

    expect(html).toContain('https://www.gstatic.com/ces-console/fast/chat-messenger/prod/v1/chat-messenger.js');
    expect(html).toContain('https://www.gstatic.com/ces-console/fast/chat-messenger/prod/v1/themes/chat-messenger-default.css');
    expect(html).toContain('window.customElements.define(CHAT_TAG');
  });

  it('includes messenger theme token styles', () => {
    const html = generateStandaloneDemoHtml(config, brand);

    expect(html).toContain('--chat-messenger-color--primary');
    expect(html).toContain('#1f5eff');
    expect(html).toContain('--chat-messenger-font-family');
    expect(html).toContain('Plus Jakarta Sans');
  });

  it('escapes trigger messages in HTML payload', () => {
    const html = generateStandaloneDemoHtml(
      {
        ...config,
        triggers: [
          {
            id: 'ask-xss',
            label: 'Ask',
            message: 'Hello "x" <script>alert(1)</script>',
          },
        ],
      },
      brand
    );

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&quot;x&quot;');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('falls back when logo URL is missing', () => {
    const html = generateStandaloneDemoHtml(config, { ...brand, logoUrl: '' });
    expect(html).toContain('class="brand-fallback"');
  });

  it('renders no trigger section when triggers are empty', () => {
    const html = generateStandaloneDemoHtml({ ...config, triggers: [] }, brand);
    expect(html).not.toContain('data-trigger-id=');
    expect(html).toContain('No quick-start prompts configured yet.');
  });

  it('renders with gradient background when no backgroundImage is provided', () => {
    const html = generateStandaloneDemoHtml(config, brand);
    expect(html).toContain('radial-gradient');
    expect(html).not.toContain('background-image: url(');
  });

  it('renders background-image CSS when a URL is provided', () => {
    const html = generateStandaloneDemoHtml(config, brand, 'https://example.com/bg.jpg');
    expect(html).toContain('background-image: url(https://example.com/bg.jpg)');
    expect(html).toContain('background-size: cover');
    expect(html).not.toContain('radial-gradient');
  });

  it('renders background-image CSS when a data URL is provided', () => {
    const dataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    const html = generateStandaloneDemoHtml(config, brand, dataUrl);
    expect(html).toContain('background-image: url(data:image/png;base64,iVBORw0KGgo=)');
    expect(html).toContain('background-size: cover');
  });

  it('rejects background image URL with non-http/data scheme', () => {
    const html = generateStandaloneDemoHtml(config, brand, 'javascript:alert(1)');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('radial-gradient');
  });

  it('strips quotes and parens from background image URL to prevent CSS injection', () => {
    const html = generateStandaloneDemoHtml(config, brand, 'https://example.com/bg.jpg");color:red;--x:(');
    // The injected value should not contain characters that break out of CSS url()
    expect(html).not.toContain('");color:red');
    expect(html).not.toContain(');color');
    expect(html).toContain('background-size: cover');
  });

  it.each([
    ['#1f5eff', '#ff6b6b'],
    ['#0d9488', '#f97316'],
    ['#7c3aed', '#06b6d4'],
    ['#1e3a8a', '#84cc16'],
    ['#be123c', '#14b8a6'],
    ['#334155', '#f59e0b'],
    ['#16a34a', '#ef4444'],
    ['#4f46e5', '#fb7185'],
    ['#0284c7', '#f43f5e'],
    ['#9333ea', '#0ea5e9'],
  ])('injects CSS vars for palette %s / %s', (primaryColor, accentColor) => {
    const html = generateStandaloneDemoHtml(config, {
      ...brand,
      primaryColor,
      accentColor,
    });

    expect(html).toContain(`--brand-primary: ${primaryColor};`);
    expect(html).toContain(`--brand-accent: ${accentColor};`);
  });
});
