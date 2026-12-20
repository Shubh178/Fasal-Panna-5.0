import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://vtsbvpebwbacgrrybewz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_m3xss_BNMrxvNK8DhVpQsQ_nRCjCgtI";

const CACHE_KEY = "fp_live_cache_v1";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
  } catch {
    return null;
  }
}

function writeCache(payload) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...payload, syncedAt: Date.now() }));
  } catch {}
}

// Automatically displays top urgent banner if maintenance_banner is ON in Control Tower
function renderMaintenanceBanner(configMap) {
  const existing = document.getElementById("fp-remote-banner");
  const bannerCfg = configMap.maintenance_banner;
  if (!bannerCfg || !bannerCfg.value_bool) {
    if (existing) existing.remove();
    return;
  }
  const bar = existing || document.createElement("div");
  bar.id = "fp-remote-banner";
  bar.style.cssText =
    "background:#fef3c7;color:#78350f;padding:8px 14px;font-size:13px;font-weight:600;text-align:center;border-bottom:1px solid #fcd34d;position:relative;z-index:9999;";
  bar.textContent =
    bannerCfg.value_text?.trim() ||
    "फसल पन्ना सूचना: ताज़ा मंडी भाव एवं मौसम सलाह अपडेट हो रहे हैं।";
  if (!existing) document.body.prepend(bar);
}

// Automatically logs Khad-Beej Dealer QR scans (?dealer=D101&dist=Dausa) once per session
async function captureDealerQrIfPresent() {
  const params = new URLSearchParams(window.location.search);
  const dealerCode = params.get("dealer") || params.get("dealer_id") || "";
  if (!dealerCode || sessionStorage.getItem("fp_qr_logged")) return;
  sessionStorage.setItem("fp_qr_logged", "1");
  const district = params.get("dist") || "Rajasthan";
  await supabase.from("agri_intent_logs").insert({
    event_type: "dealer_qr_scan",
    district,
    dealer_code: dealerCode
  });
}

export const FPBackend = {
  supabase,

  async getLiveFeed(district = "All Rajasthan") {
    try {
      const [{ data: news, error: nErr }, { data: campaigns }, { data: configs }] =
        await Promise.all([
          supabase
            .from("news_cards")
            .select("*")
            .eq("status", "published")
            .order("created_at", { ascending: false })
            .limit(40),
          supabase.from("campaigns").select("*").eq("is_active", true),
          supabase.from("app_config").select("key, value_bool, value_text")
        ]);

      if (nErr) throw nErr;

      const configMap = {};
      (configs || []).forEach((c) => {
        configMap[c.key] = c;
      });

      const filteredNews = (news || []).filter(
        (item) =>
          !district ||
          district === "All Rajasthan" ||
          (item.target_districts || []).includes("All Rajasthan") ||
          (item.target_districts || []).includes(district)
      );

      const payload = { news: filteredNews, campaigns: campaigns || [], configMap };
      writeCache(payload);
      renderMaintenanceBanner(configMap);
      return payload;
    } catch {
      const cached = readCache();
      if (cached?.configMap) renderMaintenanceBanner(cached.configMap);
      return cached || { news: [], campaigns: [], configMap: {} };
    }
  },

  async getCommunityPosts(district = "") {
    let query = supabase
      .from("vad_sambad_posts")
      .select("*")
      .eq("moderation_status", "approved")
      .order("created_at", { ascending: false })
      .limit(30);
    if (district && district !== "All Rajasthan") {
      query = query.eq("district", district);
    }
    const { data } = await query;
    return data || [];
  },

  async submitCommunityPost({
    authorName = "Kisan Mitra",
    authorRole = "farmer",
    district = "Dausa",
    cropTag = "",
    postType = "text",
    contentText = "",
    mediaUrl = ""
  }) {
    const cached = readCache();
    const autoApprove = cached?.configMap?.auto_approve_posts?.value_bool !== false;
    return supabase.from("vad_sambad_posts").insert({
      author_name: authorName,
      author_role: authorRole,
      district,
      crop_tag: cropTag,
      post_type: postType,
      content_text: contentText,
      media_url: mediaUrl,
      moderation_status: autoApprove ? "approved" : "pending"
    });
  },

  async reportPost(postId) {
    return supabase.rpc("report_vad_sambad_post", { target_post_id: postId });
  },

  async logDemand(eventType, district = "Unknown", cropName = "", pestOrMolecule = "", dealerCode = "") {
    return supabase.from("agri_intent_logs").insert({
      event_type: eventType, // 'pest_lookup' | 'spray_calc' | 'mandi_check' | 'news_share' | 'dealer_qr_scan'
      district,
      crop_name: cropName,
      pest_or_molecule: pestOrMolecule,
      dealer_code: dealerCode
    });
  },

  async recordCampaignClick(campaignId) {
    return supabase.rpc("record_campaign_click", { target_campaign_id: campaignId });
  }
};

window.FPBackend = FPBackend;

// Boot on page load
(async () => {
  await captureDealerQrIfPresent();
  const feed = await FPBackend.getLiveFeed();
  window.dispatchEvent(new CustomEvent("fp:live-ready", { detail: feed }));
})();
