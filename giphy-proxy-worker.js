// ============================================================
// Giphy proksi — Cloudflare Worker
// Brauzer Giphy'ga emas, shu Worker'ga murojaat qiladi. Foydalari:
//  - provayder api.giphy.com ni to'sib qo'ygan bo'lsa ham GIF qidiruvi ishlaydi;
//  - Giphy kaliti sahifada emas, shu yerda turadi;
//  - bir xil so'rovlar 10 daqiqa keshlanadi, shuning uchun Giphy'ning soatlik limiti tejaladi;
//  - faqat sizning saytingizdan chaqirish mumkin (ALLOWED_ORIGIN).
// ============================================================
const GIPHY_KEY = "M7HEG7TWLX3t3hDg9CSHcKuIf4Uwv4f9";
const ALLOWED_ORIGIN = "https://golibxonyunusov.github.io";   // saytingiz manzili (yo'lsiz)

export default {
  async fetch(request, env, ctx) {
    const key = env.GIPHY_KEY || GIPHY_KEY;
    const allowed = env.ALLOWED_ORIGIN || ALLOWED_ORIGIN;
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": origin === allowed ? origin : allowed,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return json({ error: "method not allowed" }, 405, cors);
    if (origin && origin !== allowed) return json({ error: "origin not allowed" }, 403, cors);

    const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 60);
    const api = new URL("https://api.giphy.com/v1/gifs/" + (q ? "search" : "trending"));
    api.searchParams.set("api_key", key);
    api.searchParams.set("limit", "20");
    api.searchParams.set("rating", "g");
    if (q) api.searchParams.set("q", q);

    // Kesh kaliti (Giphy kalitisiz)
    const cache = caches.default;
    const cacheKey = new Request("https://giphy-cache.invalid/" + (q ? "search?q=" + encodeURIComponent(q.toLowerCase()) : "trending"));
    let cached = await cache.match(cacheKey);
    if (!cached) {
      let up;
      try { up = await fetch(api.toString()); } catch (e) { return json({ error: "upstream unreachable" }, 502, cors); }
      const body = await up.text();
      cached = new Response(body, { status: up.status, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=600" } });
      if (up.ok) ctx.waitUntil(cache.put(cacheKey, cached.clone()));
    }
    const out = new Response(cached.body, cached);
    Object.keys(cors).forEach((k) => out.headers.set(k, cors[k]));
    return out;
  },
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status: status, headers: Object.assign({ "Content-Type": "application/json" }, headers) });
}
