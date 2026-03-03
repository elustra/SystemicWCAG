# PUBLISH INSTRUCTIONS
## Systemic WCAG — Figma Plugin + GitHub Pages
### © Elustra 2026 · Mithil Ramchandra Mogare

---

## PART A — PUBLISH TO FIGMA COMMUNITY

### Prerequisites
- Figma Desktop app installed
- Verified Figma account
- All plugin files in one folder: `manifest.json`, `code.js`, `ui.html`

---

### Step 1 — Test Locally

1. Open **Figma Desktop**
2. `Plugins → Development → Import plugin from manifest…`
3. Select `manifest.json`
4. Open any Figma file → `Plugins → Development → Systemic WCAG`
5. Test all 6 breakpoints, all 6 modules, all 4 export formats
6. Verify Figma frames are created and downloads work

---

### Step 2 — Prepare Cover Image

- **Size:** 1920 × 960 px
- **Format:** PNG or JPG
- Use the plugin itself to design it — extract Figma's own design system
- Show the plugin UI (560px wide) alongside sample Figma frames
- Use the fluid blue gradient theme: `#0C1445 → #1230AA → #1a6fc4 → #38BDF8`

---

### Step 3 — Publish to Figma Community

1. Go to **figma.com** → your profile → **Community** tab
2. Click **New Resource → Plugin**
3. Fill in the form:

| Field | Value |
|-------|-------|
| **Name** | Systemic WCAG |
| **Tagline** | Extract WCAG-compliant design systems from any website — free |
| **Category** | Productivity → Developer tools |
| **Tags** | `design system` `wcag` `accessibility` `extractor` `tokens` `free` |
| **Editor** | Figma + FigJam |

**Description to paste:**
```
Systemic WCAG extracts a complete, WCAG-compliant design system from any public website URL — in under 30 seconds.

🎨 Colour System — brand palette, semantic categories, full site palette
♿ Accessibility Report — WCAG 2.1 contrast matrix (AAA/AA/AA Large/FAIL) with live preview for every colour pair
✏️ Typography — font families, full type scale (10 levels), weights, line-heights
📐 Spacing — token ladder in px and rem
⊞ Grid — columns, gutters, margins per breakpoint (320px → 1920px)
⚙️ Tech Stack — React, Vue, Next.js, Tailwind, WordPress, Shopify, and 25+ more
🖼 Assets — icon library detection, SVG counts, image totals

Export formats: Figma Frames · PDF Report · HTML Styleguide · JSON Tokens

Zero API keys. No rate limits. No backend. No data collection. Free forever.
Select your 6 breakpoints (320 / 414 / 768 / 1024 / 1440 / 1920px), hit Extract, and your design system is ready.
```

4. Upload your 1920×960 cover image
5. Click **Publish**
6. Review typically takes 1–5 business days

---

### Step 4 — After Approval

- Your plugin URL: `figma.com/community/plugin/systemic-wcag`
- Update `README.md` and `index.html` with the real Figma URL
- Share on LinkedIn, Twitter/X, and WhatsApp

---

## PART B — PUBLISH TO GITHUB PAGES

### Step 1 — Create GitHub Repository

1. Go to **github.com** → **New repository**
2. Name: `systemic-wcag`
3. Description: `Free WCAG Design System Extractor Figma Plugin`
4. Set to **Public**
5. Click **Create repository**

---

### Step 2 — Push Files

```bash
git clone https://github.com/YOUR_USERNAME/systemic-wcag.git
cd systemic-wcag

# Copy all 7 files into this folder:
# manifest.json  code.js  ui.html  index.html
# README.md  PUBLISH.md  EULA.md

git add .
git commit -m "🚀 Initial release — Systemic WCAG v1.0.0"
git push origin main
```

---

### Step 3 — Enable GitHub Pages

1. Repo → **Settings** → **Pages** (left sidebar)
2. Source: Branch `main`, folder `/ (root)`
3. Click **Save**
4. Wait ~60 seconds
5. Live at: `https://YOUR_USERNAME.github.io/systemic-wcag`

---

### Step 4 — Add Repository Metadata

In your repo's main page, click the ⚙️ gear next to **About**:
- Description: `Free WCAG Design System Extractor for Figma — Zero API, No Limits`
- Website: `https://YOUR_USERNAME.github.io/systemic-wcag`
- Topics: `figma-plugin` `wcag` `design-system` `accessibility` `design-tokens` `free` `figma`

---

### Step 5 — Create a Release

1. Repo → **Releases** → **Create a new release**
2. Tag: `v1.0.0`
3. Title: `Systemic WCAG v1.0.0 — Initial Release`
4. Attach a ZIP of the plugin files (`manifest.json`, `code.js`, `ui.html`)
5. Click **Publish release**

---

### Step 6 — Custom Domain (Optional)

If you have a domain (e.g. `elustra.design`):

```
# In your domain registrar DNS:
CNAME  www  YOUR_USERNAME.github.io
```

In GitHub Pages settings → Custom domain → enter your domain → Enable HTTPS.

---

## PART C — KEEP IN SYNC

```bash
# After making changes to code.js or ui.html:
git add .
git commit -m "✨ feat: improved accessibility report table"
git push origin main

# For Figma: Plugin Community page → Edit plugin → re-upload files
```

---

## QUICK REFERENCE

| Task | Location |
|------|----------|
| Test locally | Figma → Plugins → Development → Import manifest |
| Publish plugin | figma.com/community → New Resource → Plugin |
| Create GitHub repo | github.com → New repository |
| Enable Pages | Repo → Settings → Pages → Branch: main |
| Live site | `https://YOUR_USERNAME.github.io/systemic-wcag` |
| Contact | [wa.me/918888241144](https://wa.me/918888241144) |

---

*© Elustra 2026 · Mithil Ramchandra Mogare*
