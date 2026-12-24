# Fasal Panna Admin — Cloud Media & 200 MB Quota Monitor (v65.0)

Tracks live GB/MB usage across `reels/`, `posts/`, `chat/`, and `avatars/` inside your `fasal-media` Supabase Storage bucket for **`admin.fasalpanna.in`** (Netlify).

## 1. Run Once in Supabase SQL Editor
Open **Supabase Dashboard -> SQL Editor -> New Query**, paste **`supabase-media-monitor.sql`**, and click **Run**.
- Sets `fasal-media` bucket limit to **200 MB** (`209,715,200` bytes) + TUS chunk `UPDATE` policy.
- Creates `public.fp_get_media_storage_report()` so `admin.fasalpanna.in` aggregates 50,000+ objects in **< 15 ms**.
- *(Note:Even before you run this SQL, `fp-admin-media-monitor.js` automatically works using its zero-SQL `/storage/v1/object/list` fallback!)*

## 2. Add to `admin.fasalpanna.in` (Netlify)
Upload **`fp-admin-media-monitor.js`** and **`media-monitor.html`** to your Netlify admin folder:
- **Option A (Standalone Page — Zero Edits):** Open `https://admin.fasalpanna.in/media-monitor.html`.
- **Option B (Plug-In Drawer Inside Existing `admin.html`):** Paste one line before `</body>` in your `admin.html`:
  ```html
  <script defer src="./fp-admin-media-monitor.js?v=65.0"></script>
  ```
  It automatically mounts a live **`🟢 Media: XX.X MB (X.X%)`** pill in the bottom-right corner that opens the slide-over Storage Control Tower.
- **Option C (Inline Tab Inside `admin.html`):** Place `<div id="fpAdminMediaMonitorHost"></div>` inside any tab container in `admin.html` alongside the `<script>` tag above.

## 3. Optional: Safe 1-Click Admin File Delete (`apps-script-media-delete-patch.gs`)
To delete spam or oversized 200 MB videos directly from `admin.fasalpanna.in` without ever exposing `service_role` in browser code:
1. In Google Apps Script -> **Project Settings -> Script Properties**, add `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`.
2. Paste `handleAdminMediaDelete_` from `apps-script-media-delete-patch.gs` into `Code.gs` and add `if (action === "media_admin_delete") return handleAdminMediaDelete_(body);` inside `doPost(e)`.
