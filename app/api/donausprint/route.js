import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const zones = {
  DE: "Europe/Berlin",
  AT: "Europe/Vienna",
  CZ: "Europe/Prague",
};
const ranges = {
  race: [26000, 120000],
  hotel: [0, 50],
  food: [0, 90],
  shop: [0, 90],
  sport: [0, 10],
};
const tokenLifetime = 15 * 60 * 1000;

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function validContext(market, game) {
  return typeof market === "string" &&
    /^(open|DE:[0-9]{5}|AT:[0-9]{4}|CZ:[0-9]{5})$/.test(market) &&
    typeof game === "string" && Object.hasOwn(ranges, game);
}

function localDay(market, now) {
  const timeZone = zones[market.slice(0, 2)] || zones.DE;
  const parts = new Intl.DateTimeFormat("en", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const fields = Object.fromEntries(parts.map(({type, value}) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

function signature(payload, key) {
  return createHmac("sha256", key).update("donausprint.run:" + payload).digest();
}

function runData(token, key) {
  if (typeof token !== "string" || token.length > 512) return null;
  const [payload, mac, extra] = token.split(".");
  if (!payload || !mac || extra !== undefined) return null;
  const supplied = Buffer.from(mac, "base64url");
  const expected = signature(payload, key);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function database() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return { url: new URL("/rest/v1/donausprint_scores", url), key };
}

function request(db, options = {}) {
  return fetch(db.url, {
    ...options,
    headers: {
      apikey: db.key,
      Authorization: "Bearer " + db.key,
      ...options.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(6500),
  });
}

async function leader(db, market, game, day) {
  db.url.search = new URLSearchParams({
    select: "score",
    market: "eq." + market,
    game: "eq." + game,
    play_day: "eq." + day,
    order: game === "race" ? "score.asc" : "score.desc",
    limit: "1",
  });
  const result = await request(db);
  if (!result.ok) throw new Error("daily score query failed: " + result.status);
  const rows = await result.json();
  return json({ day, best: rows[0]?.score ?? null });
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const market = searchParams.get("market");
  const game = searchParams.get("game");
  if (!validContext(market, game)) return json({ error: "invalid_context" }, 400);
  const db = database();
  if (!db) return json({ error: "unavailable" }, 503);
  try {
    return await leader(db, market, game, localDay(market, Date.now()));
  } catch (error) {
    console.error("Donausprint leaderboard:", error.message);
    return json({ error: "unavailable" }, 503);
  }
}

export async function POST(req) {
  // Forms and other sites may not submit turns on a player's behalf.
  const origin = req.headers.get("origin");
  if (origin && new URL(req.url).origin !== origin) return json({ error: "invalid_origin" }, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return json({ error: "invalid_body" }, 415);
  const raw = await req.text();
  if (raw.length > 2048) return json({ error: "invalid_body" }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "invalid_body" }, 400);
  }
  const { market, game, action, score, token, penalties = 0 } = body || {};
  if (!validContext(market, game)) return json({ error: "invalid_context" }, 400);
  const db = database();
  if (!db) return json({ error: "unavailable" }, 503);
  const now = Date.now();

  if (action === "start") {
    const payload = Buffer.from(JSON.stringify({
      id: randomUUID(), market, game, issued: now,
    })).toString("base64url");
    return json({ token: payload + "." + signature(payload, db.key).toString("base64url") });
  }
  if (action !== "finish") return json({ error: "invalid_action" }, 400);
  const run = runData(token, db.key);
  const [minimum, maximum] = ranges[game];
  const elapsed = run ? now - run.issued : -1;
  if (!Number.isInteger(penalties) || penalties < 0 || penalties > 90) {
    return json({ error: "invalid_result" }, 422);
  }
  let minimumDuration = 30000;
  if (game === "race") minimumDuration = score;
  if (game === "sport") minimumDuration = 3500;
  if (game === "hotel" && Object.hasOwn(body, "penalties")) {
    minimumDuration = Math.max(4000, 30000 + 650 * score - 3000 * penalties);
  }
  if (game === "food" || game === "shop") {
    minimumDuration = Math.max(4000, 30000 - 1000 * penalties);
  }
  if (!run || run.market !== market || run.game !== game ||
      !Number.isInteger(score) || score < minimum || score > maximum ||
      elapsed > tokenLifetime || elapsed + 1000 < minimumDuration) {
    return json({ error: "invalid_result" }, 422);
  }
  // Attribute a round that crosses midnight to the day it was completed locally.
  const day = localDay(market, now);
  db.url.searchParams.set("on_conflict", "run_id");
  try {
    const result = await request(db, {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({ run_id: run.id, market, game, play_day: day, score }),
    });
    if (!result.ok) throw new Error("score insert failed: " + result.status);
    return await leader(db, market, game, day);
  } catch (error) {
    console.error("Donausprint result:", error.message);
    return json({ error: "unavailable" }, 503);
  }
}
