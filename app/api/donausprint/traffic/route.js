import { createHash } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function counts(path, body) {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return json({ error: "unavailable" }, 503);
  try {
    const response = await fetch(new URL(path, base), {
      method: body ? "POST" : "GET",
      headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok) throw new Error("traffic database request failed: " + response.status);
    const [row] = await response.json();
    if (!row) throw new Error("traffic counters missing");
    return json({ visitors: row.unique_visitors, views: row.page_views });
  } catch (error) {
    console.error("Donausprint traffic:", error.message);
    return json({ error: "unavailable" }, 503);
  }
}

export function GET() {
  return counts("/rest/v1/donausprint_traffic?select=unique_visitors,page_views&singleton=eq.true");
}

export async function POST(request) {
  const origin = request.headers.get("origin");
  if (origin && new URL(request.url).origin !== origin) return json({ error: "invalid_origin" }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "invalid_body" }, 415);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 512) return json({ error: "invalid_body" }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const { loadId, visitorId } = body || {};
  if (typeof loadId !== "string" || !uuid.test(loadId) ||
      (visitorId !== null && (typeof visitorId !== "string" || !uuid.test(visitorId)))) {
    return json({ error: "invalid_visit" }, 422);
  }
  return counts("/rest/v1/rpc/donausprint_register_visit", {
    p_load_id: loadId,
    p_visitor_hash: visitorId === null ? null : createHash("sha256").update(visitorId.toLowerCase()).digest("hex"),
  });
}
