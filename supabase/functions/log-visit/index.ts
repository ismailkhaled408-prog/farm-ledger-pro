import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// iPhone model detection by screen dimensions + pixel ratio
function guessIPhoneModel(w: number, h: number, dpr: number): string {
  const key = `${w}x${h}x${dpr}`;
  const map: Record<string, string> = {
    "430x932x3": "iPhone 14 Pro Max / 15 Pro Max",
    "393x852x3": "iPhone 14 Pro / 15 Pro / 16",
    "428x926x3": "iPhone 12 Pro Max / 13 Pro Max / 14 Plus",
    "390x844x3": "iPhone 12 / 12 Pro / 13 / 13 Pro / 14",
    "375x812x3": "iPhone X / XS / 11 Pro / 12 Mini / 13 Mini",
    "414x896x3": "iPhone XS Max / 11 Pro Max",
    "414x896x2": "iPhone XR / 11",
    "414x736x3": "iPhone 6+ / 7+ / 8+",
    "375x667x2": "iPhone 6 / 7 / 8 / SE2 / SE3",
    "320x568x2": "iPhone SE 1st gen / 5s",
    "402x874x3": "iPhone 16 Pro",
    "440x956x3": "iPhone 16 Pro Max",
  };
  return map[key] || "iPhone";
}

function parseDevice(ua: string, screen?: { w: number; h: number; dpr: number }): string {
  const lower = ua.toLowerCase();

  if (lower.includes("iphone")) {
    if (screen) return guessIPhoneModel(screen.w, screen.h, screen.dpr);
    return "iPhone";
  }
  if (lower.includes("ipad")) return "iPad";
  if (lower.includes("android")) {
    const modelMatch = ua.match(/;\s*([^;)]+)\s*Build/i);
    if (modelMatch) return modelMatch[1].trim();
    return "Android";
  }
  if (lower.includes("windows")) return "Windows PC";
  if (lower.includes("macintosh")) return "Mac";
  if (lower.includes("linux")) return "Linux";
  return "غير معروف";
}

function parseBrowser(ua: string): string {
  if (ua.includes("Edg/")) return "Edge";
  if (ua.includes("OPR/")) return "Opera";
  if (ua.includes("Chrome/") && !ua.includes("Edg/")) return "Chrome";
  if (ua.includes("Safari/") && !ua.includes("Chrome/")) return "Safari";
  if (ua.includes("Firefox/")) return "Firefox";
  return "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json().catch(() => ({}));
    const userAgent = req.headers.get("user-agent") || "unknown";
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || "unknown";
    const page = typeof body?.page === "string" ? body.page : "/";

    const rawScreen = body?.screen;
    const screen =
      rawScreen &&
      typeof rawScreen.w === "number" &&
      typeof rawScreen.h === "number" &&
      typeof rawScreen.dpr === "number"
        ? { w: rawScreen.w, h: rawScreen.h, dpr: rawScreen.dpr }
        : undefined;

    const device = parseDevice(userAgent, screen);
    const browser = parseBrowser(userAgent);
    const label = browser ? `${device} • ${browser}` : device;
    const visitBucket = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");

    // Deduplicate: skip only same IP + same device + same page in last minute
    const oneMinAgo = new Date(Date.now() - 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("visitors")
      .select("id")
      .eq("ip_address", ip)
      .eq("user_agent", label)
      .eq("page", page)
      .gte("visited_at", oneMinAgo)
      .limit(1);

    if (recent && recent.length > 0) {
      return new Response(JSON.stringify({ ok: true, skipped: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: insertError } = await supabase.from("visitors").insert({
      ip_address: ip,
      user_agent: label,
      page,
      visit_bucket: visitBucket,
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return new Response(JSON.stringify({ ok: true, skipped: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      throw insertError;
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
