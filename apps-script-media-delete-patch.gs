/* ============================================================================
   FASAL PANNA — SAFE SERVER-GATED SUPABASE MEDIA DELETE HANDLER (Code.gs)
   - Keeps SUPABASE_SERVICE_KEY strictly inside Apps Script -> Project Settings ->
     Script Properties (NEVER exposed in admin.html or fp-connect.js!)
   - Add 1 line inside your doPost(e) router in Code.gs:
       if (action === "media_admin_delete") return handleAdminMediaDelete_(body);
   ============================================================================ */

function handleAdminMediaDelete_(body) {
  var adminKey = String((body && body.key) || "").trim();
  if (typeof isValidAdminKeyGs_ === "function") {
    if (!isValidAdminKeyGs_(adminKey)) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "Invalid Admin Passkey" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  } else {
    var expected = PropertiesService.getScriptProperties().getProperty("ADMIN_PASSKEY") || "";
    if (!expected || adminKey !== expected) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "Invalid Admin Passkey" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
  }

  var props = PropertiesService.getScriptProperties();
  var sbUrl = String(props.getProperty("SUPABASE_URL") || (body && body.sbUrl) || "").replace(/\/+$/, "");
  var serviceKey = String(props.getProperty("SUPABASE_SERVICE_KEY") || "").trim();
  var bucket = String((body && body.bucket) || props.getProperty("SUPABASE_BUCKET") || "fasal-media").trim();
  var prefixes = (body && Array.isArray(body.paths)) ? body.paths.filter(Boolean) : [];

  if (!sbUrl || !serviceKey) {
    return ContentService.createTextOutput(JSON.stringify({
      ok: false,
      error: "Add SUPABASE_URL and SUPABASE_SERVICE_KEY in Apps Script -> Project Settings -> Script Properties."
    })).setMimeType(ContentService.MimeType.JSON);
  }
  if (!prefixes.length) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "No file paths specified" }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var endpoint = sbUrl + "/storage/v1/object/" + encodeURIComponent(bucket);
  var resp = UrlFetchApp.fetch(endpoint, {
    method: "delete",
    contentType: "application/json",
    headers: {
      "apikey": serviceKey,
      "Authorization": "Bearer " + serviceKey
    },
    payload: JSON.stringify({ prefixes: prefixes }),
    muteHttpExceptions: true
  });

  var code = resp.getResponseCode();
  var txt = resp.getContentText();
  return ContentService.createTextOutput(JSON.stringify({
    ok: code >= 200 && code < 300,
    status: code,
    deletedCount: prefixes.length,
    detail: txt.slice(0, 300)
  })).setMimeType(ContentService.MimeType.JSON);
}
