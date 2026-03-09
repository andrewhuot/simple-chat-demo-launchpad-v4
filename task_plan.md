# Task Plan: Simple Chat Demo Launchpad

## Goal
Build a standalone Next.js TypeScript app called "Simple Chat Demo Launchpad" that lets sales engineers enter 4 required fields plus optional branding overrides and instantly generate/export a premium branded demo page with a live CX Agent Studio web widget and interactive trigger events.

## Current Phase
Phase 5

## Phases
### Phase 1: Requirements & Discovery
- [x] Understand user intent
- [x] Identify constraints and requirements
- [x] Document findings in findings.md
- **Status:** complete

### Phase 2: Planning & Structure
- [x] Define technical approach
- [x] Initialize project scaffold and dependencies
- [x] Document architecture decisions
- **Status:** complete

### Phase 3: TDD Implementation
- [x] Build domain modules with tests-first workflow
- [x] Build API route for brand extraction with SSRF guards
- [x] Build UI (form, preview, event editor, export)
- [x] Build demo page generator + share route
- **Status:** complete

### Phase 4: Testing & Verification
- [x] Reach 200+ tests with meaningful coverage
- [x] Run unit/integration/UI test suites
- [x] Run lint + typecheck + build
- **Status:** complete

### Phase 5: Delivery
- [x] Produce implementation summary with file refs
- [x] Include test counts and verification output summary
- [x] Trigger requested openclaw completion event
- **Status:** complete

## Key Questions
1. Which widget element/attribute set should be default: `chat-messenger` (from provided docs) or legacy `df-messenger`?
2. Should share links be fully encoded config URLs with no backend persistence? (assumed yes)
3. What is the minimum viable but premium visual style that remains fast and maintainable?

## Decisions Made
| Decision | Rationale |
|----------|-----------|
| Use Next.js App Router + TS + Tailwind + Framer Motion | Matches required stack and supports polished interactive UI |
| Use fileless sharing via URL-encoded state | No database/auth requirement, fully standalone |
| Implement export as downloadable standalone HTML | Explicit requirement and easiest offline sharing path |
| Support both `chat-messenger` and `df-messenger` modes | Balances current docs with legacy user preference |
| Use iframe `srcDoc` for instant preview | Gives faithful render of generated standalone page while editing |

## Errors Encountered
| Error | Attempt | Resolution |
|-------|---------|------------|
| Temp scaffold dir name `__scaffold` rejected by npm | 1 | Renamed temp directory to `scaffold-temp` |
| Build failed on `/demo` due `useSearchParams` suspense requirement | 1 | Split into client component wrapped by Suspense server page |
| Typecheck failed in tests due inferred tuple mismatch | 1 | Added safe cast for invalid trigger-case test payload |

## Notes
- Followed TDD red/green cycle across core modules
- Verification run executed successfully: lint, test, typecheck, build
- Completion event command executed successfully via openclaw
