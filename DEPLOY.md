# Fasal Panna • Field & Agronomy Desk v65.34 — Deployment Package

This package deploys **`fasalpanna.in/field-desk`** (Desktop 1440px enterprise workspace + Mobile 360px–430px handheld UI) while keeping your root **`fasalpanna.in`** application completely untouched.

---

## Package Structure

```text
fasalpanna-field-desk-v65.34-deploy/
├── field-desk/
│   ├── index.html              # Production single-file Desktop + Mobile UI (v65.34)
│   ├── manifest.webmanifest    # Scoped PWA manifest (/field-desk/) for Android/iOS Add-to-Home-Screen
│   └── sw.js                   # Scoped offline Service Worker for low-connectivity field visits
├── existing-repo-snippets/
│   ├── _redirects.snippet      # Top-priority Netlify rule so root SPA never swallows /field-desk
│   └── netlify.toml.snippet    # TOML redirect + security header snippet for existing fasalpanna.in repo
├── standalone-deploy/
│   └── netlify.toml            # Ready config if deploying as a separate Netlify project + proxy
└── package.json                # Local preview scripts (`npm start` -> http://localhost:8080/field-desk/)
```

---

## Option A (Recommended): Drop into Existing `fasalpanna.in` GitHub / Netlify Repo

1. Copy the **`field-desk/`** folder directly into your main `fasalpanna.in` publish directory (e.g., repo root if static HTML, or `public/field-desk/` if using Vite/React/Next).
2. **Important if `fasalpanna.in` uses a root SPA rewrite (`/* /index.html 200`)**:
   - Netlify processes redirect rules **top-down (first match wins)**.
   - Paste the lines from `existing-repo-snippets/_redirects.snippet` (or `netlify.toml.snippet`) **above** your `/* /index.html 200` rule.
3. Commit and push to GitHub (`Shubh178`). Netlify will publish **`https://fasalpanna.in/field-desk`** without altering any root files or root `localStorage` keys (all keys are isolated under `fp_v6534_unified_*`).

---

## Option B: Deploy as a Separate Netlify Site + Subfolder Proxy

1. Drag-and-drop the **`field-desk/`** folder onto **Netlify Drop** (or connect a separate GitHub repo using `standalone-deploy/netlify.toml`), creating e.g. `https://fp-field-desk.netlify.app`.
2. In your main `fasalpanna.in` repository's `netlify.toml`, add this proxy rule **above** any `/*` fallback:
   ```toml
   [[redirects]]
     from = "/field-desk/*"
     to = "https://fp-field-desk.netlify.app/:splat"
     status = 200
   ```

---

## Connecting Live Supabase / Backend Endpoints

Open `field-desk/index.html` and locate `window.FP_FIELD_DESK_CONFIG` near the top of the `<script>` block to attach your Supabase REST / Edge Function endpoint or production authentication verification hook.
