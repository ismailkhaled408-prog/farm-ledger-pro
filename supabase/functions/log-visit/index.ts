import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function parseDevice(ua: string): string {
  const lower = ua.toLowerCase();
  
  // Detect specific phone models
  if (lower.includes("iphone")) {
    const match = ua.match(/iPhone\s*(?:OS\s*)?(\d+[_.\d]*)/i);
    const ver = match ? ` (iOS ${match[1].replace(/_/g, ".")})` : "";
    return `iPhone${ver}`;
  }
  if (lower.includes("ipad")) {
    const match = ua.match(/iPad.*?OS\s*(\d+[_.\d]*)/i);
    const ver = match ? ` (iPadOS ${match[1].replace(/_/g, ".")})` : "";
    return `iPad${ver}`;
  }
  if (lower.includes("android")) {
    const verMatch = ua.match(/Android\s*([\d.]+)/i);
    const ver = verMatch ? verMatch[1] : "";
    // Try to get device model
    const modelMatch = ua.match(/;\s*([^;)]+)\s*Build/i);
    const model = modelMatch ? modelMatch[1].trim() : "";
    if (model) return `${model} (Android ${ver})`;
    return `Android ${ver}`;
  }
  if (lower.includes("windows")) {
    const match = ua.match(/Windows NT\s*([\d.]+)/i);
    const verMap: Record<string, string> = { "10.0": "10/11", "6.3": "8.1", "6.2": "8", "6.1": "7" };
    const ver = match ? verMap[match[1]] || match[1] : "";
    return `Windows ${ver}`;
  }
  if (lower.includes("macintosh") || lower.includes("mac os")) {
    const match = ua.match(/Mac OS X\s*([\d_]+)/i);
    const ver = match ? match[1].replace(/_/g, ".") : "";
    return `Mac${ver ? ` (macOS ${ver})` : ""}`;
  }
  if (lower.includes("linux")) return "Linux";
  
  return "متصفح غير معروف";
}

function parseBrowser(ua: string): string {
  if (ua.includes("Edg/")) return "Edge";
  if (ua.includes("OPR/") || ua.includes("Opera")) return "Opera";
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

    const body = await req.json();
    const userAgent = req.headers.get("user-agent") || "unknown";
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || "unknown";

    // Deduplicate: skip if same IP visited in last 5 minutes
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("visitors")
      .select("id")
      .eq("ip_address", ip)
      .gte("visited_at", fiveMinAgo)
      .limit(1);

    if (recent && recent.length > 0) {
      return new Response(JSON.stringify({ ok: true, skipped: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const device = parseDevice(userAgent);
    const browser = parseBrowser(userAgent);
    const deviceInfo = browser ? `${device} - ${browser}` : device;

    await supabase.from("visitors").insert({
      ip_address: ip,
      user_agent: deviceInfo,
      page: body.page || "/",
    });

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
