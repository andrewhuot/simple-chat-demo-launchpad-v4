# Findings & Decisions

## Requirements
- Standalone app: `Simple Chat Demo Launchpad`
- Core required inputs:
  - CX Agent Studio deployment ID
  - Company URL
  - Company name
  - Agent name
- Optional overrides:
  - primary color, accent color, logo URL, tagline
- Output:
  - beautiful branded landing page
  - real CX widget embed via deployment
  - clickable demo triggers sending messages to widget
  - shareable URL and standalone HTML export
- Tech:
  - Next.js 14+ App Router
  - TypeScript
  - Tailwind CSS
  - Framer Motion
  - no DB/auth
- Quality bar:
  - production-ready UX
  - 200+ tests

## Research Findings
- Reused robust extraction approach from:
  - `~/Desktop/CXAgentDemoBuilder-v12-Final/src/app/api/brand/extract/route.ts`
- `/tmp/cx-widget-docs.md` documents `chat-messenger` with service payload including `deployment-id`.
- Docs expose CSS custom properties (`--chat-messenger-*`) and JS hooks useful for branded styling and event triggers.

## Technical Decisions
| Decision | Rationale |
|----------|-----------|
| `src/lib/*` domain modules for color, validation, extraction, sharing, and HTML generation | High testability and maintainability |
| `/api/brand/extract` as secure SSRF-aware route | Needed for server-side URL fetch + parsing |
| URL-encoded share state (`config` param) | No DB/auth requirement, easy sharing |
| Standalone HTML generator with trigger-runtime script | Meets export requirement and supports interactive prompts |
| Configurator live preview via iframe `srcDoc` | Closest to exported final output and instant feedback |
| `/demo` route decodes share config and renders standalone iframe | Shareable demo link without persistence |

## Issues Encountered
| Issue | Resolution |
|-------|------------|
| Widget naming mismatch (`df-messenger` in request vs `chat-messenger` in docs) | Implemented both modes, defaulting to `chat-messenger` |
| Next.js build CSR bailout on `/demo` | Wrapped client `useSearchParams` component in Suspense at page boundary |
| Type inference mismatch in validation test tables | Added explicit casting in invalid-case tests |

## Resources
- `/tmp/cx-widget-docs.md`
- `~/Desktop/CXAgentDemoBuilder-v12-Final/src/app/api/brand/extract/route.ts`
- `~/Desktop/CXAgentDemoBuilder-v12-Final/src/components/brand/brand-ingestion.tsx`

## Visual/Browser Findings
- Branded gradients + glassmorphism treatment deliver premium "sales demo" feel quickly.
- Preview + trigger editor workflow makes event mapping obvious for non-technical users.

## Final Verification Snapshot
- Tests: 289 passing
- Lint: passing
- Typecheck: passing
- Build: passing
- Completion event: `openclaw ...` returned `ok`
