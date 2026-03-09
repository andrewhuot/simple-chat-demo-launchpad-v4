# Simple Chat Demo Launchpad

Simple Chat Demo Launchpad is a standalone Next.js app for Google sales engineers to quickly generate branded web demos for CX Agent Studio chat deployments.

## What It Does

- Accepts 4 required inputs:
  - CX Agent Studio deployment ID
  - Company URL
  - Company name
  - Agent name
- Supports optional overrides:
  - Primary color
  - Accent color
  - Logo URL
  - Tagline
  - Background image (URL or upload)
- Ingests brand signals from the company URL (colors, logo, font, tagline)
- Provides a live preview of the branded demo page with `chat-messenger`
- Launches a full-screen live demo page in a new tab
- Generates shareable links (no database) to the same live demo

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Framer Motion
- Vitest + Testing Library

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Verification

```bash
npm run lint
npm run test
npm run typecheck
npm run build
```

## Routes

- `/` Launchpad configurator
- `/demo?config=<token>` Shared demo renderer
- `/api/brand/extract` Brand ingestion API

## Notes

- Share links encode all config in the URL; no backend persistence is used.
- The live widget uses `chat-messenger` with `service='{\"name\":\"ces\",\"deployment-id\":\"...\"}'`.
- The launchpad intentionally avoids standalone HTML export; launch + share both open `/demo`.
