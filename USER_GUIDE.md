# Simple Chat Demo Launchpad v4 — User Guide

**For Google Sales Engineers | No coding required**

> v4 changes: CSS token theming, brand-aware widget styling, 402 tests.

---

## 👋 Welcome!

The **Simple Chat Demo Launchpad** turns a prospect's website into a beautiful, branded AI chat demo — in under two minutes. No design skills, no code, no waiting for engineering. Just fill in four fields and walk into your next demo ready.

This guide will show you everything you need to know to create, customize, and share stunning chat demos that feel like they were built specifically for each customer.

---

## ⚡ Quick Start — Your First Demo in Under 2 Minutes

Follow these five steps and you'll have a working demo before your coffee gets cold.

### Step 1 — Open the app
Go to the Launchpad URL (your team lead will share this) or run it locally. You'll see a two-panel screen: **configuration form on the left**, **live preview on the right**.

### Step 2 — Fill in the 4 required fields

| Field | What to enter | Example |
|---|---|---|
| **CX Agent Studio Deployment ID** | Copy-paste from Google Cloud Console | `my-project/us-central1/agents/abc123` |
| **Company URL** | The prospect's public website | `https://acme.com` |
| **Company Name** | Their company name | `Acme Corp` |
| **Agent Name** | What you want to call the AI assistant | `Ava Concierge` |

The progress indicator in the header counts up as you fill each field: **0/4 → 1/4 → ... → 4/4 ✓**

### Step 3 — Click "Auto-fill" to extract their brand
Once you've entered the Company URL, a green "Auto-fill" button appears. Click it. The app fetches their website and automatically pulls:
- Brand colors (primary + accent)
- Company logo
- Tagline / product description

A green confirmation card appears showing exactly what was found.

### Step 4 — Click "Launch Demo"
Hit the **Launch Demo** button. A full-screen branded demo page opens in a new tab with your live chat widget active. You can share this tab directly during a call.

### Step 5 — Copy the Share Link
Click **Copy Share Link** to copy a URL that encodes your entire configuration. Send it in an email, Slack, or Google Chat — recipients see the full branded demo, no editor.

**That's it. You just built a branded demo.**

---

## 🗺️ App Layout Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  ✨ Simple Chat Demo Launchpad                    [3/4 fields] │
├──────────────────────────┬──────────────────────────────────────┤
│  📝 CONFIGURATION        │  👁️ INSTANT PREVIEW  ● LIVE          │
│                          │                                      │
│  [Deployment ID]         │  ┌──────────────────────────────┐    │
│  [Company URL]           │  │ ● ● ●  demo.company.com      │    │
│  [Company Name]          │  │                              │    │
│  [Agent Name]            │  │  [BRANDED DEMO PAGE]         │    │
│                          │  │                              │    │
│  [Export HTML Button]    │  │  Click prompts | Chat widget │    │
│                          │  └──────────────────────────────┘    │
│  ▾ Customize Branding    │                                      │
│  ▾ Interactive Triggers  │                                      │
│  ▾ Share Link            │                                      │
└──────────────────────────┴──────────────────────────────────────┘
```

**Left panel** — Your workspace. Everything you configure here updates the preview in real time.

**Right panel** — A live preview of exactly what your demo will look like. The "LIVE" badge pulses to show it's connected to your real widget.

---

## 📝 The 4 Required Fields

These are the only four things you absolutely must provide.

### 🔑 CX Agent Studio Deployment ID

This is the unique identifier for your customer's live AI agent. You'll find it in the Google Cloud Console under CX Agent Studio.

- **Format:** letters, numbers, slashes, and dashes (e.g., `projects/my-project/locations/us-central1/agents/abc123`)
- **No spaces allowed**
- If you get a red error, double-check you copied the full ID without extra characters

### 🌐 Company URL

The prospect's public website. This is used to automatically extract their brand colors, logo, and tagline.

- Must start with `https://` or `http://`
- Must be a public website (not an internal or localhost URL)
- Example: `https://www.acme.com`

### 🏢 Company Name

How the company should appear in the demo. This shows up in the demo page header.

- Up to 120 characters
- Tip: Match exactly how they write their own name (e.g., "Acme Corp" not "ACME CORPORATION")

### 🤖 Agent Name

The name your AI assistant goes by in the chat widget.

- Up to 120 characters
- Make it feel personal and on-brand: "Ava", "Max Support", "Aria Concierge"
- Avoid generic names like "Bot" — named agents feel more premium

---

## 🎨 Brand Auto-Extraction

This is the magic feature. The Launchpad fetches the prospect's website and extracts:

| What it finds | Where it looks |
|---|---|
| **Primary color** | `<meta name="theme-color">`, CSS variables like `--primary` or `--brand` |
| **Accent color** | Secondary CSS variables, button/link colors in their stylesheet |
| **Logo** | Apple touch icon, Open Graph image, favicon |
| **Tagline** | Open Graph description, meta description |
| **Font** | Google Fonts links or CSS `font-family` declarations |
| **Industry** | Keywords in page content (Healthcare, Banking, Retail, etc.) |

### What you'll see after Auto-fill

A green card appears showing:
```
✅ Brand extracted successfully
   Company: Acme Corp
   Color: #1a73e8  ████
   Font: Google Sans
   Industry: Technology
   Tagline: "The platform that powers modern work"
```

### Tips for best results

- **Use the homepage URL** — it has the most brand signals
- If the website is minimal or uses lots of images instead of CSS, extraction may find fewer signals — that's normal
- You can always override anything that wasn't extracted (see next section)
- If extraction finds nothing, the demo still works beautifully with Google's default blue theme

---

## 🖌️ Customize Branding (Optional)

Click **"Customize Branding"** to expand this section. All fields here are optional — they only override what was auto-extracted.

### 🖼️ Background Image

Add a background image behind your demo page for a more immersive, premium feel.

**Two ways to add one:**
1. **URL** — Paste in a link to any public image (HTTPS only)
2. **File Upload** — Upload directly from your computer

Once set, a thumbnail preview appears so you can see it before exporting. Click the **✕** button to remove it.

**Best practices for background images:**
- Use a subtle, slightly dark image so the widget stays readable
- Abstract textures, blurred photos, or gradient images work great
- The actual website screenshot of the prospect's site looks impressive in demos
- Avoid busy, high-contrast images that compete with the chat widget

### 🎨 Primary Color

The main brand color — used for buttons, links, headers, and widget accents. Click the color swatch to open a color picker, or type a hex code directly (e.g., `#1a73e8`).

### 🎨 Accent Color

A complementary color for secondary elements. Think of it as the "highlight" color. Works best when it contrasts nicely with the primary.

### 🖼️ Logo URL

A direct link to the company's logo image. Displayed in the top-left of the demo page.

- Paste the URL to a `.png`, `.svg`, or `.webp` logo
- Tip: Right-click a logo on their website → "Copy Image Address"
- The logo displays at 44×44px — square or horizontal logos work best

### 💬 Tagline

A short description displayed beneath "Talk to [Agent Name]". Auto-filled from the website meta description if available.

- Keep it under 120 characters
- Should describe the company or product, not the AI agent
- Example: "The all-in-one platform for customer success teams"

---

## 🔘 Widget Mode

Below the required fields, you'll see a **Widget Mode** dropdown. Choose the right one for your deployment:

| Mode | When to use |
|---|---|
| **chat-messenger** (default) | All current CX Agent Studio deployments |
| **df-messenger** (legacy) | Older Dialogflow Messenger deployments |

If you're not sure, leave it on **chat-messenger**. Your Solution Architect can confirm which your customer's deployment uses.

---

## 🖱️ Interactive Demo Events (Click Triggers)

Click triggers are the clickable buttons in the demo that send pre-written messages to the chat widget. They make demos interactive and keep the conversation focused on your key use cases.

### The defaults you start with

Three triggers come pre-loaded:
- **"Ask about pricing"** → sends: *"Can you walk me through your pricing options?"*
- **"Ask about features"** → sends: *"What are the top features we should highlight for a buyer demo?"*
- **"Ask about support"** → sends: *"What support channels and SLAs are available after purchase?"*

### Adding a new trigger

1. Click the **"+ Add"** button in the Interactive Demo Events section
2. Fill in the **Label** (button text, up to 40 characters)
3. Fill in the **Message** (what gets sent to the widget, up to 240 characters)

### Editing triggers

Click directly on any label or message to edit it. Changes reflect in the preview immediately.

### Removing a trigger

Click the trash icon 🗑️ on the right side of any trigger row.

### Tips for great triggers

- **Match the prospect's use cases** — "Check order status", "Get a refund", "Book a service appointment"
- **3–5 triggers is the sweet spot** — enough variety, not overwhelming
- **Make them action-oriented** — start with a verb: "Ask", "Check", "Find", "Book"
- **Front-load the most impressive capability first** — that's what you'll click first in the demo
- Keep messages conversational — write them as a customer would naturally ask

---

## 👁️ Live Preview

The right panel shows your demo exactly as it will look when exported or shared — no surprises.

### What updates in real time
- Any change to colors, logo, tagline, or company name
- Adding, editing, or removing triggers
- Background image changes
- Widget mode selection

### Testing triggers in the preview
Click any trigger button in the preview panel. It sends the message to your live widget and you'll see the AI respond. This is a great way to QA the agent's responses before your actual demo.

### The browser chrome
The preview has a simulated browser toolbar (the three dots and URL bar at the top of the preview pane). This helps prospects understand they're looking at a web page, not a native app.

---

## 📤 Export Standalone HTML

The **Export Standalone HTML** button is your primary delivery mechanism. Click it to download a single HTML file.

### What's in the file
- Your prospect's brand colors and logo
- Your configured agent name and tagline
- All interactive trigger buttons
- The live CX Agent Studio widget (loaded from Google's CDN)
- Zero external dependencies for the layout itself

### What to do with the file
- **Email it** directly to your champion — they can open it in any browser
- **Upload to a shared Google Drive** and share the link
- **Open it yourself** on your laptop during a live demo
- **Convert to PDF** (File → Print → Save as PDF) for slide decks

### File naming
The file is automatically named `{company-name}-chat-demo.html`. For "Acme Corp", you'd get `acme-corp-chat-demo.html`.

---

## 🔗 Share via URL

Need to share a live, editable-URL version instead of a file? Use the Share Link feature.

### How it works
1. Scroll to the **"Share Link"** section in the left panel
2. Click **"Generate"** — the app validates your config and creates a unique URL
3. Click **"Copy"** — the URL is copied to your clipboard
4. Paste it in an email, Slack message, or Google Chat

### What the recipient sees
When someone opens the link, they see the full demo page — branded, with all your triggers, and the live widget. No editor, no configuration panel — just the clean demo experience.

### URL length warning
If your configuration is very large (many triggers, long messages), you may see a warning that the URL exceeds 4,000 characters. In that case, use **Export Standalone HTML** instead — the file will always work.

### Privacy note
Share links contain your entire configuration encoded in the URL. Anyone with the link can view (but not edit) the demo. Don't include confidential information in trigger messages.

---

## 🌟 Tips for Making Demos Look Great

### 🎯 Before the demo call
- Run the auto-fill, then **review and clean up** — auto-extracted taglines can sometimes be marketing-speak. Rewrite to be crisp and specific.
- Test every trigger yourself first. Make sure the agent's answers are compelling.
- Pick triggers that show off the AI's best capabilities — not just generic questions.

### 🎨 Brand color tricks
- If auto-extraction gets the colors slightly off, grab the exact hex code from [brandcolors.net](https://brandcolors.net) or use your browser's eyedropper tool on their website
- A primary color that matches the prospect's brand exactly is one of those small touches that makes demos feel premium and prepared

### 🖼️ Background image pro tips
- Search Unsplash or Google Images for `{industry} abstract background` for professional textures
- Their own hero image from their homepage (screenshot it, upload it) creates great visual continuity
- Slightly dark, slightly blurred images let the white widget pop beautifully

### 💬 Tagline coaching
- The tagline appears below "Talk to [Agent Name]" — make it describe the value, not the company
- Good: "Get instant answers about your order, account, or subscription"
- Less good: "Acme Corp — Leaders in Enterprise Solutions since 2008"

### 🤖 Agent name ideas by industry
- **Retail / E-commerce:** Aria, Max, Scout
- **Financial Services:** Alex, Morgan, Sage
- **Healthcare:** Nova, Calm, Ease
- **Technology / SaaS:** Kira, Dash, Flux
- **Travel / Hospitality:** Journey, Compass, Bon

---

## 🔧 Troubleshooting & FAQ

### ❓ The "Auto-fill" button didn't find anything / found the wrong colors

**Why it happens:** Some websites use image-heavy designs without CSS color variables, or their colors are defined in JavaScript frameworks that can't be parsed server-side.

**Fix:** Manually enter the colors. Grab the hex code from their website:
1. Open their website in Chrome
2. Right-click → Inspect
3. Click the colored square next to any brand-colored CSS property
4. Copy the hex code

---

### ❓ The Deployment ID field shows a red error

**Why it happens:** The ID contains spaces, special characters, or is formatted incorrectly.

**Fix:** Make sure you copied the full Deployment ID from Google Cloud Console with no extra spaces before or after. The format should only contain letters, numbers, forward slashes (`/`), and dashes (`-`).

---

### ❓ The live preview shows a blank white box where the widget should be

**Why it happens:** The widget needs a valid Deployment ID to connect. If the ID is wrong or the agent isn't deployed, the widget won't load.

**Fix:** Verify the Deployment ID is correct and the agent is live in Cloud Console. Try opening the actual agent URL in a separate tab to confirm it's active.

---

### ❓ The share link is too long / shows a warning

**Why it happens:** Very long trigger messages or many triggers push the URL over the 4,000-character limit that some email clients and link shorteners truncate.

**Fix:** Use **Export Standalone HTML** instead. The file has no size limit.

---

### ❓ My custom logo isn't showing up

**Why it happens:** The logo URL might require authentication, be on a private server, or be blocked by CORS.

**Fix:**
- Host the logo on Google Drive (set sharing to "Anyone with link") and use the direct image URL
- Or use the **File Upload** option for background images (logo URLs require a public link)
- Test by pasting the URL directly into your browser — if you can see it there, it should work

---

### ❓ The exported HTML file shows the right design but the widget doesn't load

**Why it happens:** The widget script loads from Google's CDN and requires an internet connection. Also, some corporate network proxies block widget scripts.

**Fix:** Make sure you're online when opening the file. If behind a strict firewall, open it from a personal hotspot or share the URL version instead.

---

### ❓ Can I edit the exported HTML file to make changes?

**Yes!** The exported file is plain HTML. You can open it in any text editor. That said, it's usually faster to go back to the Launchpad, make your changes, and re-export — the regenerated file will be clean and consistent.

---

### ❓ How do I use df-messenger (legacy) mode?

Switch the **Widget Mode** dropdown from `chat-messenger` to `df-messenger` before exporting. The generated HTML will use the older Dialogflow Messenger widget syntax. Use this only when your customer's deployment was set up with the legacy Dialogflow integration.

---

### ❓ Can I save my configuration to come back to it later?

Not directly — the app has no login or database. But the **Share Link** URL contains your entire configuration. Bookmark that URL or save it in a Google Doc and you can reload your exact configuration anytime by visiting the link.

---

### ❓ The background image looks stretched or cut off

**Why it happens:** The background is set to `cover` mode — it fills the entire screen, cropping as needed.

**Fix:** Use landscape-oriented images (wider than tall) for best results. Images around 1920×1080px work great.

---

## 🆘 Still Stuck?

Reach out to the team Slack channel or file an issue on the GitHub repo. Include:
- What you were trying to do
- What you expected to happen
- What actually happened (error message, screenshot)

---

## 📋 Configuration Checklist

Before your demo, run through this quick checklist:

- [ ] All 4 required fields filled in
- [ ] Auto-fill brand extraction run (or colors manually set)
- [ ] Logo shows correctly in preview
- [ ] Triggers match this prospect's top use cases (3–5 is ideal)
- [ ] Tested each trigger in the live preview
- [ ] Agent responds intelligently to each trigger message
- [ ] Background image set (optional but impressive)
- [ ] Tagline is crisp and benefit-focused
- [ ] File exported and opened in browser to verify
- [ ] Demo file saved with a clear name for easy access during the call

---

*Built for Google Sales Engineers · Simple Chat Demo Launchpad*
