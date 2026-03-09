# Merge Log — Simple Chat Demo Launchpad v2

**Date:** 2026-03-09
**Base:** simple-chat-demo-launchpad-v2-codex
**Donor:** simple-chat-demo-launchpad-Final (Claude Code build)
**Output:** simple-chat-demo-launchpad-v2-Final

---

## What Was Merged

### From BASE (v2-codex)
- Full Next.js app architecture (Next.js 16 / React 19 / Tailwind 4)
- `BrandedDemoPage` component with live in-app preview
- `page.tsx` with two-panel layout (config + live preview)
- Brand extraction with confidence scoring (already in v2-codex)
- `share.ts` — base64url encode/decode share URL pipeline
- `color.ts` — full palette system (normalizeHexColor, contrastRatio, etc.)
- `validation.ts` — Zod schema for LaunchpadConfig

### From DONOR (Final/CC build)
- **`render-mode="slide-over"`** — added to `<chat-messenger>` element in branded-demo-page.tsx
- **Modern CSS variable naming** — `--chat-messenger-color--primary` (double-dash) replacing single-dash variants. Also added `--chat-messenger-color--surface`, `--chat-messenger-color--surface-container`, `--chat-messenger-color--on-primary`, `--chat-messenger-color--on-secondary`
- **Share URL length warning at 4,000 chars** — visible warning banner when URL exceeds 4000 chars; secondary warning at 1900 chars for long URLs
- **`createDefaultDemoTriggers()`** — pre-populated triggers: "Ask about pricing", "Ask about features", "Ask about support" (from validation.ts)
- **Triggers wired to `initialDraft`** — page.tsx now starts with default triggers visible
- **`triggerSchema`** — Zod schema for trigger validation (id, label, message with sanitization)
- **`widgetMode` field** — `WidgetMode = 'chat-messenger' | 'df-messenger'` on LaunchpadConfig
- **Dual widget mode in branded-demo-page.tsx** — renders `<df-messenger>` or `<chat-messenger>` based on config.widgetMode
- **Widget mode selector** — dropdown in page.tsx config panel
- **`demo-html.ts`** — full standalone HTML generator with `buildWidgetMarkup()`, `escapeHtml()`, `sanitizeCssUrl()`
- **`sanitizeCssUrl()`** — CSS injection defense exported from color.ts
- **Clipboard `execCommand` fallback** — confirmed present in page.tsx copyShareLink()
- **Deeper validation test suite** — validation.test.ts ported from DONOR (70 tests vs 30 in BASE), includes trigger schema tests, widgetMode tests, createDefaultDemoTriggers tests
- **Integration tests** — integration.test.ts replaced with DONOR's 17-test suite covering full pipeline from brand extraction to HTML generation to share URL round-trip
- **demo-html.test.ts** — 31 tests covering buildWidgetMarkup, escapeHtml, sanitizeCssUrl, df-messenger mode, XSS escaping
- **`DemoTrigger` and `WidgetMode` types** — added to types.ts

---

## Architecture Decisions

1. **Kept BASE's `BrandedDemoPage` pattern** — the DONOR uses a different demo-client.tsx with inline CSS. The BASE's component approach is cleaner and reusable between preview and fullscreen modes.

2. **Kept `backgroundImage` in `LaunchpadOverrides`** — DONOR removed this field but BASE used it for the preview. Preserved for backward compatibility while adding DONOR's `backgroundImageUrl` for share URL compatibility.

3. **Added `demo-html.ts` from DONOR** — enables the integration test suite to pass and supports future standalone HTML export if needed.

4. **CSS variable naming** — used double-dash format (`--chat-messenger-color--primary`) per DONOR's newer API. Also kept legacy single-dash vars (`--chat-messenger-titlebar-color` etc.) for backward compatibility.

5. **`df-messenger` type declaration** — added to `src/types/chat-messenger.d.ts` to satisfy TypeScript in branded-demo-page.tsx.

6. **share.test.ts `baseConfig` update** — added `widgetMode: 'chat-messenger'` and `triggers: []` to match the new schema defaults that get applied during round-trip decoding.

---

## Test Counts

| File | Tests |
|---|---|
| brand-extraction.test.ts | 36 |
| color.test.ts | 99 |
| demo-html.test.ts | 31 |
| integration.test.ts | 17 |
| share.test.ts | 31 |
| validation.test.ts | 70 |
| brand-profile.test.ts | 7 |
| branded-demo-page.test.tsx | 2 |
| page.test.tsx | 5 |
| demo/page.test.tsx | 3 |
| api/brand/extract/route.test.ts | 8 |
| **Total** | **309** |

All 309 tests pass. Build: clean (no TypeScript errors).

---

## Issues Encountered and Fixed

1. **`df-messenger` TypeScript error** — JSX IntrinsicElements didn't include `df-messenger`. Fixed by adding the declaration to `src/types/chat-messenger.d.ts`.

2. **share.test.ts round-trip failure** — the `baseConfig` in share.test.ts was missing `widgetMode` and `triggers`, which Zod adds as defaults during decode. Fixed by adding these fields to the test fixture.

3. **`vitest` bin broken on Node v25** — the `.bin/vitest` shim uses ESM import syntax that doesn't execute correctly. Workaround: run `node --experimental-vm-modules node_modules/vitest/dist/cli.js run`. Tests confirmed at 309 passing.
