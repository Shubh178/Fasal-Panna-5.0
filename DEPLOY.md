# Fasal Panna • Field & Agronomy Desk v65.34 (Production-Wired Package)

This deployment bundle wires the responsive **Desktop 1440px + Mobile Handheld (`/field-desk`)** interface directly to:
1. **Live Supabase (`vtsbvpebwbacgrrybewz.supabase.co`)**:
   - Server-verified Main Admin (`fp-admin` / `shubham`), District Staff (`stf-arvind`), and Partner Counter (`?dl=` + 4-digit PIN) authentication via `fp_verify_portal_session`
   - Live `fp_dealers`, `fp_dealer_products`, `fp_dealer_inventory`, `fp_dealer_leads`, `fp_dealer_farmers`, `fp_field_staff`, `fp_outreach_logs`, and `fasal-media` Storage packshot uploads
2. **Real `AES-256-GCM+GZIP` Encrypted Vaults (Included in Root of Package)**:
   - `fp-portal-directory-vault.json` — **24,488 Counters** (`2,176` Farmer-Network Counters + `22,312` Direct Retailers with GPS pins & Seed/Pesticide/Fertilizer/GST licenses) + **8,976 Direct Territory Farmers**
   - `fp-farmers-vault-1.json`, `fp-farmers-vault-2.json`, `fp-farmers-vault-3.json` — **2,92,450 Dealer-Linked Farmer links** + neighboring peer counter overlap graph, plus automatic Tehsil/District Catchment Farmer mapping across all 24,488 counters in both **Tab 1** and **Tab 4 (`🏪 24,488 Dealer-Linked`)**.

---

## Option A (Recommended): Deploy at `https://fasalpanna.in/field-desk`

1. Copy the **`field-desk/`** folder (and ensure `fp-portal-directory-vault.json` + `fp-farmers-vault-1..3.json` are in your repo root) into your main `fasalpanna.in` publish root.
2. Add the two lines from `existing-repo-snippets/_redirects.snippet` (or `netlify.toml.snippet`) **above** any `/* /index.html 200` rule so root SPA routing never swallows `/field-desk`.
3. Push to GitHub (`Shubh178`) — Netlify will publish `https://fasalpanna.in/field-desk` with zero impact on root `fasalpanna.in` files or `localStorage` keys (all keys are isolated under `fp_v6534_unified_*` and `fp_v6534_fd_session`).

## Option B: Local Preview

Run `npx serve . -l 8080` from the unzipped folder and open **`http://localhost:8080/field-desk/`**.
