export const config = { runtime: "edge" };

const ALLOWED_ORIGINS = new Set(["https://tmg-video-player.vercel.app", "http://localhost:5173", "http://localhost:4173", "null"]),
  UPSTREAM = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

export default async function handler(req) {
  const origin = req.headers.get("origin"),
    allowed = !origin || ALLOWED_ORIGINS.has(origin) || /^https:\/\/tmg-video-player-[a-z0-9-]+\.vercel\.app$/.test(origin),
    cors = { "Access-Control-Allow-Origin": origin || "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: { message: "Method not allowed" } }), { status: 405, headers: { ...cors, "Content-Type": "application/json" } });
  if (!allowed) return new Response(JSON.stringify({ error: { message: "Forbidden origin" } }), { status: 403, headers: { ...cors, "Content-Type": "application/json" } });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return new Response(JSON.stringify({ error: { message: "AI proxy not configured" } }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });

  try {
    const upstream = await fetch(UPSTREAM, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: await req.text(),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { ...cors, "Content-Type": upstream.headers.get("content-type") || "text/event-stream", "Cache-Control": "no-cache" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: { message: err?.message || "Upstream AI request failed" } }), { status: 502, headers: { ...cors, "Content-Type": "application/json" } });
  }
}
