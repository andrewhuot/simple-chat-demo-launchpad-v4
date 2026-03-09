'use client';

import type { CSSProperties } from 'react';
import { useCallback, useEffect, useRef } from 'react';

import { clsx } from 'clsx';

import { openMessengerPanel, sendMessageToMessenger } from '@/lib/chat-messenger-runtime';
import { createBrandPalette, hexWithAlpha } from '@/lib/color';
import type { BrandProfile, LaunchpadConfig } from '@/lib/types';
import { generateWidgetTheme, themeTokensToStyleRecord } from '@/lib/widget-theme';
import type { WidgetThemeSettings } from '@/lib/widget-theme';

import { ChatMessengerScript } from './chat-messenger-script';

type BrandedDemoPageProps = {
  config: LaunchpadConfig;
  brand: BrandProfile;
  mode?: 'preview' | 'fullscreen';
  className?: string;
  showSetupHint?: boolean;
};

/**
 * Why: Both the launchpad preview and shared /demo route should render the same branded
 * chat experience so sellers can trust that launch + share produce identical output.
 */
export function BrandedDemoPage({
  config,
  brand,
  mode = 'fullscreen',
  className,
  showSetupHint = true,
}: BrandedDemoPageProps) {
  const palette = createBrandPalette(brand.primaryColor, brand.accentColor);
  const safeBackground = sanitizeBackgroundImage(brand.backgroundImage);
  const servicePayload = JSON.stringify({
    name: 'ces',
    'deployment-id': config.deploymentId,
  });

  // Build theme settings from config, using brand font as fallback
  const themeSettings: WidgetThemeSettings = {
    colorMode: config.themeSettings?.colorMode ?? 'light',
    fontFamily: config.themeSettings?.fontFamily ?? brand.fontFamily,
    cornerRadiusScale: config.themeSettings?.cornerRadiusScale ?? 1,
    elevationIntensity: config.themeSettings?.elevationIntensity ?? 1,
  };

  // Generate ALL official CSS tokens from brand colors + settings
  const widgetTokens = generateWidgetTheme(brand.primaryColor, brand.accentColor, themeSettings);
  const widgetTokenStyles = themeTokensToStyleRecord(widgetTokens);

  // Combine brand-level variables with full widget token set
  const rootStyle = {
    '--brand-primary': palette.primary,
    '--brand-accent': palette.accent,
    '--brand-primary-soft': palette.primarySoft,
    '--brand-accent-soft': palette.accentSoft,
    '--brand-on-primary': palette.textOnPrimary,
    '--brand-border': palette.border,
    // Legacy compat tokens
    '--chat-messenger-titlebar-color': palette.primary,
    '--chat-messenger-font-color': themeSettings.colorMode === 'dark' ? '#e3e3e3' : '#0f172a',
    '--chat-messenger-send-icon-color': palette.primary,
    '--chat-messenger-user-message-background-color': palette.primary,
    '--chat-messenger-user-message-font-color': palette.textOnPrimary,
    '--chat-messenger-chat-background-color': themeSettings.colorMode === 'dark' ? '#1b1b1b' : '#ffffff',
    '--chat-messenger-border-radius': '20px',
    // Full official token set
    ...widgetTokenStyles,
  } as CSSProperties;

  const backgroundStyle = safeBackground
    ? ({
        backgroundImage: `url(${safeBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      } satisfies CSSProperties)
    : undefined;

  const headingCompany = brand.companyName || config.companyName;
  const headingAgent = config.agentName || 'AI Assistant';
  const logo = brand.logoUrl;
  const tagline =
    brand.tagline ||
    `A live CX Agent Studio assistant for ${headingCompany}, ready for customer conversations.`;
  const canRenderWidget = Boolean(config.deploymentId.trim());
  const widgetMode = config.widgetMode || 'chat-messenger';
  const messengerRef = useRef<HTMLElement | null>(null);

  const handleTriggerClick = useCallback((message: string) => {
    sendMessageToMessenger(messengerRef.current, message);
  }, []);

  useEffect(() => {
    if (!canRenderWidget) {
      return;
    }

    const timeout = window.setTimeout(() => {
      openMessengerPanel(messengerRef.current);
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [canRenderWidget, config.deploymentId, widgetMode]);

  return (
    <section
      className={clsx(
        'relative isolate overflow-hidden border border-slate-200/70 bg-[#06090f] text-slate-100 shadow-[0_26px_90px_rgba(2,6,23,0.55)]',
        mode === 'fullscreen' ? 'min-h-screen rounded-none' : 'h-full min-h-[760px] rounded-3xl',
        className
      )}
      style={rootStyle}
    >
      <ChatMessengerScript />

      <div
        className="pointer-events-none absolute -left-10 -top-12 h-72 w-72 rounded-full blur-3xl"
        style={{ background: hexWithAlpha(palette.primary, 0.42) }}
      />
      <div
        className="pointer-events-none absolute -bottom-20 right-[-8%] h-80 w-80 rounded-full blur-3xl"
        style={{ background: hexWithAlpha(palette.accent, 0.36) }}
      />

      <div
        className="absolute inset-0 opacity-80"
        style={
          backgroundStyle ?? {
            background: `radial-gradient(circle at 14% 18%, ${hexWithAlpha(palette.primary, 0.45)}, transparent 36%), radial-gradient(circle at 88% 80%, ${hexWithAlpha(palette.accent, 0.35)}, transparent 38%), linear-gradient(140deg, #050914 0%, #0a1a37 46%, #050914 100%)`,
          }
        }
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(155deg, rgba(2,6,23,0.52) 0%, rgba(2,6,23,0.74) 46%, rgba(2,6,23,0.88) 100%)',
        }}
      />

      <div
        className={clsx(
          'relative mx-auto flex h-full w-full max-w-[1300px] flex-col px-6 py-8 md:px-10 md:py-10',
          mode === 'fullscreen' ? 'min-h-screen' : ''
        )}
      >
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                alt={`${headingCompany} logo`}
                className="h-12 w-12 rounded-xl border border-white/20 bg-white object-contain p-2 shadow-[0_10px_24px_rgba(2,6,23,0.26)]"
              />
            ) : (
              <div className="grid h-12 w-12 place-items-center rounded-xl border border-white/20 bg-white/12 text-lg font-bold">
                {headingCompany.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
                Live CX Demo
              </p>
              <h1 className="font-display text-xl text-white md:text-2xl">{headingCompany}</h1>
            </div>
          </div>
          <div className="rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-slate-100 shadow-[0_12px_28px_rgba(2,6,23,0.35)] backdrop-blur-md">
            Powered by CX Agent Studio
          </div>
        </header>

        <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,540px)]">
          <div className="rounded-3xl border border-white/20 bg-white/12 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl md:p-8">
            <p className="mb-4 inline-flex rounded-full border border-white/20 bg-white/14 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-100">
              Branded Sales Experience
            </p>
            <h2 className="max-w-2xl font-display text-3xl leading-tight text-white md:text-5xl">
              Talk to {headingAgent}
              <span className="mt-1 block text-slate-200">{headingCompany}&apos;s AI Concierge</span>
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-100 md:text-base">
              {tagline}
            </p>

            {config.triggers && config.triggers.length > 0 && (
              <div className="mt-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                  Try asking
                </p>
                <div className="flex flex-wrap gap-2">
                  {config.triggers.map((trigger) => (
                    <button
                      key={trigger.id}
                      type="button"
                      onClick={() => handleTriggerClick(trigger.message)}
                      className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-slate-100 shadow-[0_8px_20px_rgba(2,6,23,0.24)] backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white/20"
                      data-trigger-message={trigger.message}
                    >
                      {trigger.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  background: hexWithAlpha(palette.primary, 0.24),
                  color: palette.textOnPrimary,
                  border: `1px solid ${hexWithAlpha(palette.primary, 0.45)}`,
                }}
              >
                Deployment Connected
              </span>
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  background: hexWithAlpha(palette.accent, 0.22),
                  color: '#f8fafc',
                  border: `1px solid ${hexWithAlpha(palette.accent, 0.5)}`,
                }}
              >
                Live Conversational AI
              </span>
            </div>
          </div>

          <aside
            className="flex min-h-[560px] flex-col overflow-hidden rounded-[28px] border border-white/20 bg-white shadow-[0_36px_80px_rgba(2,6,23,0.6)]"
            style={{
              boxShadow:
                '0 32px 70px rgba(2,6,23,0.55), inset 0 1px 0 rgba(255,255,255,0.7)',
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                Live Chat
              </p>
              <p className="text-xs font-medium text-slate-500">{headingAgent}</p>
            </div>

            <div className="relative flex-1 bg-white p-2">
              {canRenderWidget ? (
                widgetMode === 'df-messenger' ? (
                  <df-messenger
                    ref={messengerRef}
                    project-id="demo"
                    agent-id={config.deploymentId}
                    language-code="en"
                    chat-title={headingAgent}
                    className="block h-full w-full"
                  />
                ) : (
                  <chat-messenger
                    ref={messengerRef}
                    service={servicePayload}
                    language-code="en"
                    max-query-length="-1"
                    className="block h-full w-full"
                    url-allowlist="*"
                  >
                    <chat-messenger-container
                      chat-title={headingAgent}
                      chat-title-icon={logo || undefined}
                    />
                  </chat-messenger>
                )
              ) : (
                <div className="grid h-full place-items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-8 text-center">
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Enter a deployment ID to go live</p>
                    {showSetupHint ? (
                      <p className="mt-2 text-xs text-slate-500">
                        Add a value like
                        <span className="mx-1 font-mono">
                          projects/PROJECT/locations/REGION/apps/APP/deployments/DEPLOYMENT
                        </span>
                        to connect this widget.
                      </p>
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function sanitizeBackgroundImage(value: string | undefined): string | null {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  if (
    !trimmed.startsWith('http://') &&
    !trimmed.startsWith('https://') &&
    !trimmed.startsWith('data:image/')
  ) {
    return null;
  }

  return trimmed.replace(/["'()\\]/g, '');
}
