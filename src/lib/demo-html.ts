import { createBrandPalette, normalizeHexColor } from '@/lib/color';
import {
  CHAT_MESSENGER_SCRIPT_SRC,
  CHAT_MESSENGER_SHIM_SOURCE,
  CHAT_MESSENGER_THEME_CSS_SRC,
} from '@/lib/chat-messenger-runtime';
import type { BrandProfile, LaunchpadConfig } from '@/lib/types';
import { generateWidgetTheme, themeTokensToCss } from '@/lib/widget-theme';
import type { WidgetThemeSettings } from '@/lib/widget-theme';

/**
 * Why: Exported HTML contains untrusted values from URLs and form fields, so attribute escaping is required.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Why: The generated page must embed the real widget using either current or legacy element mode.
 */
export function buildWidgetMarkup(config: LaunchpadConfig, brand: BrandProfile): string {
  const safeAgentName = sanitizeAttribute(config.agentName);
  const safeLogo = sanitizeAttribute(brand.logoUrl || '');
  const deploymentId = escapeHtml(config.deploymentId);

  if (config.widgetMode === 'df-messenger') {
    const projectId = extractProjectId(config.deploymentId);
    return `
<df-messenger
  project-id="${escapeHtml(projectId)}"
  agent-id="${deploymentId}"
  location="global"
  language-code="en"
  chat-title="${safeAgentName}">
</df-messenger>
`.trim();
  }

  const servicePayload = escapeHtml(
    JSON.stringify({
      name: 'ces',
      'deployment-id': config.deploymentId,
    })
  );

  return `
<chat-messenger
  service='${servicePayload}'
  language-code="en"
  max-query-length="-1"
  url-allowlist="*">
  <chat-messenger-container
    chat-title="${safeAgentName}"
    chat-title-icon="${safeLogo}">
  </chat-messenger-container>
</chat-messenger>
`.trim();
}

/**
 * Why: Background image values come from untrusted input and are embedded in CSS url() — strip
 * characters that could escape the url() context or inject additional CSS rules.
 */
function sanitizeCssUrl(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  // Only allow http/https URLs and data: image URIs
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('data:image/')) {
    return '';
  }
  // Remove characters that can break out of CSS url() context
  return trimmed.replace(/['"()\\]/g, '');
}

/**
 * Why: Sales engineers need a fully standalone, copy-shareable demo page with zero app dependencies.
 */
export function generateStandaloneDemoHtml(
  config: LaunchpadConfig,
  brand: BrandProfile,
  backgroundImage?: string
): string {
  const palette = createBrandPalette(
    normalizeHexColor(brand.primaryColor),
    normalizeHexColor(brand.accentColor, '#ff6b6b')
  );

  // Generate full widget theme tokens
  const themeSettings: WidgetThemeSettings = {
    colorMode: config.themeSettings?.colorMode ?? 'light',
    fontFamily: config.themeSettings?.fontFamily ?? brand.fontFamily ?? 'Inter',
    cornerRadiusScale: config.themeSettings?.cornerRadiusScale ?? 1,
    elevationIntensity: config.themeSettings?.elevationIntensity ?? 1,
  };
  const widgetTokens = generateWidgetTheme(brand.primaryColor, brand.accentColor, themeSettings);
  const widgetTokensCss = themeTokensToCss(widgetTokens);

  const safeBgImage = sanitizeCssUrl(backgroundImage);
  const bodyBackground = safeBgImage
    ? `background-image: url(${safeBgImage}); background-size: cover; background-position: center; background-attachment: fixed;`
    : `background:
          radial-gradient(circle at 15% 10%, color-mix(in srgb, var(--brand-primary) 20%, transparent), transparent 45%),
          radial-gradient(circle at 85% 85%, color-mix(in srgb, var(--brand-accent) 20%, transparent), transparent 50%),
          linear-gradient(145deg, #f8fbff 0%, #edf3ff 100%);`;

  const safeCompanyName = escapeHtml(brand.companyName || config.companyName);
  const safeTagline = escapeHtml(
    brand.tagline || `Discover how ${safeCompanyName} can serve customers instantly.`
  );
  const safeAgentName = escapeHtml(config.agentName);
  const safeLogo = escapeHtml(brand.logoUrl || '');
  const safeFont = escapeHtml(brand.fontFamily || 'Inter');

  const triggerButtons =
    config.triggers.length > 0
      ? config.triggers
          .map((trigger) => {
            const id = escapeHtml(trigger.id);
            const label = escapeHtml(trigger.label);
            const message = escapeHtml(trigger.message);

            return `<button class="trigger-btn" data-trigger-id="${id}" data-trigger-message="${message}">${label}</button>`;
          })
          .join('\n')
      : '<p class="empty-triggers">No quick-start prompts configured yet.</p>';

  const logoMarkup = safeLogo
    ? `<img src="${safeLogo}" alt="${safeCompanyName} logo" class="brand-logo" />`
    : `<div class="brand-fallback">${safeCompanyName.slice(0, 1).toUpperCase()}</div>`;

  const widgetMarkup = buildWidgetMarkup(config, brand);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${safeCompanyName} Demo | ${safeAgentName}</title>
    <link rel="stylesheet" href="${CHAT_MESSENGER_THEME_CSS_SRC}" />
    <script src="${CHAT_MESSENGER_SCRIPT_SRC}"></script>
    <script>
      ${CHAT_MESSENGER_SHIM_SOURCE}
    </script>
    <style>
      :root {
        --brand-primary: ${palette.primary};
        --brand-accent: ${palette.accent};
        --brand-surface: ${palette.surface};
        --brand-surface-alt: ${palette.surfaceAlt};
        --brand-border: ${palette.border};
        --brand-on-primary: ${palette.textOnPrimary};
        --brand-on-accent: ${palette.textOnAccent};
      }

      /* Full official chat-messenger CSS tokens */
      ${widgetTokensCss}

      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: ${safeFont}, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        ${bodyBackground}
        color: #0f172a;
        padding: 32px;
      }

      .shell {
        max-width: 1100px;
        margin: 0 auto;
        border: 1px solid var(--brand-border);
        border-radius: 28px;
        background: rgba(255, 255, 255, 0.9);
        backdrop-filter: blur(12px);
        box-shadow: 0 24px 70px rgba(15, 23, 42, 0.16);
        overflow: hidden;
      }

      .hero {
        padding: 36px;
        border-bottom: 1px solid var(--brand-border);
      }

      .brand-row {
        display: flex;
        align-items: center;
        gap: 14px;
        margin-bottom: 18px;
      }

      .brand-logo {
        width: 44px;
        height: 44px;
        object-fit: contain;
        border-radius: 12px;
        background: white;
        border: 1px solid var(--brand-border);
        padding: 6px;
      }

      .brand-fallback {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        display: grid;
        place-items: center;
        background: var(--brand-primary);
        color: var(--brand-on-primary);
        font-weight: 700;
      }

      h1 {
        margin: 0;
        font-size: clamp(1.7rem, 4vw, 2.8rem);
        line-height: 1.05;
      }

      .tagline {
        margin: 10px 0 0;
        color: #334155;
        max-width: 70ch;
      }

      .content {
        display: grid;
        grid-template-columns: 1.25fr 1fr;
        gap: 24px;
        padding: 30px;
      }

      .triggers h2 {
        margin: 0 0 12px;
        font-size: 1rem;
        letter-spacing: 0.02em;
        text-transform: uppercase;
        color: #475569;
      }

      .trigger-grid {
        display: grid;
        gap: 10px;
      }

      .trigger-btn {
        border: 1px solid var(--brand-border);
        background: white;
        color: #0f172a;
        text-align: left;
        padding: 14px 16px;
        border-radius: 14px;
        font-weight: 600;
        cursor: pointer;
        transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
      }

      .trigger-btn:hover {
        border-color: var(--brand-primary);
        box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12);
        transform: translateY(-2px);
      }

      .empty-triggers {
        margin: 0;
        padding: 14px;
        border: 1px dashed var(--brand-border);
        border-radius: 12px;
        color: #64748b;
      }

      .widget-note {
        font-size: 0.9rem;
        color: #64748b;
        margin-top: 14px;
      }

      @media (max-width: 900px) {
        body { padding: 16px; }
        .content { grid-template-columns: 1fr; }
      }
    </style>
  </head>
  <body>
    <main class="shell">
      <section class="hero">
        <div class="brand-row">
          ${logoMarkup}
          <strong>${safeCompanyName}</strong>
        </div>
        <h1>Talk to ${safeAgentName}</h1>
        <p class="tagline">${safeTagline}</p>
      </section>

      <section class="content">
        <article class="triggers">
          <h2>Interactive Demo Prompts</h2>
          <div class="trigger-grid">
            ${triggerButtons}
          </div>
          <p class="widget-note">Click any prompt to send it directly into the live chat widget.</p>
        </article>

        <aside class="widget-shell">
          ${widgetMarkup}
        </aside>
      </section>
    </main>

    <script>
      (function () {
        const messenger = document.querySelector('chat-messenger, df-messenger');

        function openMessengerPanel(target) {
          if (!target) return;
          if (typeof target.openChat === 'function') {
            target.openChat();
            return;
          }
          const bubble = target.shadowRoot?.querySelector('df-messenger-chat-bubble');
          if (bubble && typeof bubble.openChat === 'function') {
            bubble.openChat();
          }
        }

        function sendMessageToAgent(message) {
          if (!messenger || typeof message !== 'string' || !message.trim()) return;
          const payload = message.trim();

          openMessengerPanel(messenger);

          if (typeof messenger.renderCustomText === 'function') {
            messenger.renderCustomText(payload, false);
          }

          if (typeof messenger.sendQuery === 'function') {
            messenger.sendQuery(payload);
            return;
          }

          if (typeof messenger.sendRequest === 'function') {
            messenger.sendRequest('query', payload);
            return;
          }

          if (typeof messenger.sendMessage === 'function') {
            messenger.sendMessage(payload);
            return;
          }

          if (typeof messenger.renderCustomEvent === 'function') {
            messenger.renderCustomEvent({
              message: payload,
            });
          }
        }

        window.sendMessageToAgent = sendMessageToAgent;

        document.querySelectorAll("[data-trigger-message]").forEach((button) => {
          button.addEventListener('click', () => {
            const payload = button.getAttribute('data-trigger-message');
            if (!payload) return;
            sendMessageToAgent(payload);
          });
        });
      })();
    </script>
  </body>
</html>`;
}

function extractProjectId(deploymentId: string): string {
  const match = deploymentId.match(/projects\/([^/]+)/);
  return match?.[1] ?? 'demo';
}

function sanitizeAttribute(value: string): string {
  return escapeHtml(value).replace(/\bon\w+\s*=\s*/gi, '');
}
