import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import QRCode from "qrcode";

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
  space: [0, 80],
  aqua: [0, 100],
};
const rewardLimits = { race: 40500, hotel: 23, food: 10, shop: 17, sport: 7, space: 19, aqua: 79 };
const bonusClock = { food: 550, shop: 400 };
const shopOrderCheckpoints = [0, 1, 2, 4, 6, 9, 12, 16, 20];

function completedShopOrders(score) {
  if (score <= 20) return shopOrderCheckpoints.indexOf(score);
  return (score - 20) % 5 === 0 ? 8 + (score - 20) / 5 : -1;
}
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

function signature(payload, key, purpose = "run") {
  return createHmac("sha256", key).update("donausprint." + purpose + ":" + payload).digest();
}

function verifiedPayload(token, key, purpose) {
  if (typeof token !== "string" || token.length > 512) return null;
  const [payload, mac, extra] = token.split(".");
  if (!payload || !mac || extra !== undefined || !/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]{43}$/.test(mac)) return null;
  const supplied = Buffer.from(mac, "base64url");
  const expected = signature(payload, key, purpose);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  return Buffer.from(payload, "base64url").toString("utf8");
}

function qualifies(game, score) {
  return game === "race" ? score < rewardLimits[game] : score > rewardLimits[game];
}

function rewardTicket(run, score, now, key) {
  const expiry = now + 7 * 86400000;
  const payload = Buffer.from([run.game, score, expiry, run.id].join(":")).toString("base64url");
  return payload + "." + signature(payload, key, "reward").toString("base64url");
}

async function rewardResponse(url, key) {
  const ticket = url.searchParams.get("ticket");
  const payload = verifiedPayload(ticket, key, "reward");
  if (!payload) return json({ error: "invalid_reward" }, 404);
  const [game, score, expiry] = payload.split(":");
  if (!Object.hasOwn(rewardLimits, game) || !qualifies(game, Number(score))) {
    return json({ error: "invalid_reward" }, 404);
  }
  if (Number(expiry) <= Date.now()) return json({ error: "expired_reward" }, 410);
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  if (url.searchParams.get("format") === "qr") {
    const link = new URL(url.pathname, url.origin);
    link.searchParams.set("ticket", ticket);
    const svg = await QRCode.toString(link.href, { type: "svg", errorCorrectionLevel: "M", margin: 4, width: 272 });
    return new Response(svg, { headers: {...headers, "Content-Type": "image/svg+xml"} });
  }
  return new Response(`<!doctype html><html lang="de"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Donausprint · Bonusmarke</title>
    <body style="margin:0;padding:24px;background:#14141e;color:#f8f2e7;font:17px/1.5 system-ui">
    <main style="width:min(100%,480px);margin:8vh auto;border:1px solid #554856;border-radius:16px;padding:24px;box-sizing:border-box">
    <p style="color:#ffcb78;font-weight:800">DONAUSPRINT · DEMO</p><h1>Hut ab! Respekt – Belohnung verdient.</h1>
    <p><strong>10 % Demo-Rabatt</strong></p><p>Die Bonusmarke wurde im Spiel erreicht. Dieser Muster-Gutschein ist bei Partnerbetrieben nicht einlösbar.</p>
    <a href="/donausprint.html" style="color:#ffcb78">Zurück zu Donausprint</a></main></body></html>`,
    { headers: {...headers, "Content-Type": "text/html; charset=utf-8", "Referrer-Policy": "no-referrer"} });
}

function runData(token, key) {
  const payload = verifiedPayload(token, key);
  if (!payload) return null;
  try {
    return JSON.parse(payload);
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

async function leader(db, market, game, day, reward) {
  db.url.search = new URLSearchParams({
    select: game === "aqua" ? "score,finish_ms" : "score",
    market: "eq." + market,
    game: "eq." + game,
    play_day: "eq." + day,
    order: game === "race" ? "score.asc" : game === "aqua" ? "score.desc,finish_ms.asc.nullslast" : "score.desc",
    limit: "1",
  });
  const result = await request(db);
  if (!result.ok) throw new Error("daily score query failed: " + result.status);
  const rows = await result.json();
  const best = rows[0];
  return json({ day, best: best?.score ?? null, rewardLimit: rewardLimits[game], reward,
    finishMs: game === "aqua" ? best?.finish_ms ?? null : undefined });
}

export async function GET(req) {
  const url = new URL(req.url);
  const { searchParams } = url;
  if (searchParams.has("ticket")) {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!key) return json({ error: "unavailable" }, 503);
    return rewardResponse(url, key);
  }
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
  const { market, game, action, score, token, penalties = 0, revision, finishMs } = body || {};
  if (!validContext(market, game)) return json({ error: "invalid_context" }, 400);
  const db = database();
  if (!db) return json({ error: "unavailable" }, 503);
  const now = Date.now();

  if (action === "start") {
    const payload = Buffer.from(JSON.stringify({
      id: randomUUID(), market, game, issued: now,
      revision: game === "aqua" && revision === 4 ? 4 : game === "shop" && revision === 3 ? 3 : revision === 2 ? 2 : 1,
    })).toString("base64url");
    return json({ token: payload + "." + signature(payload, db.key).toString("base64url") });
  }
  if (action !== "finish") return json({ error: "invalid_action" }, 400);
  const run = runData(token, db.key);
  const [minimum, maximum] = ranges[game];
  const elapsed = run ? now - run.issued : -1;
  if (!run || run.market !== market || run.game !== game ||
      !Number.isInteger(score) || score < minimum || score > maximum ||
      !Number.isInteger(penalties) || penalties < 0 || penalties > 90) {
    return json({ error: "invalid_result" }, 422);
  }
  let minimumDuration = 30000;
  if (game === "race") minimumDuration = score;
  if (game === "sport") minimumDuration = 3500;
  if (game === "space") {
    minimumDuration = score === maximum ? 12000 : Math.max(3000, 32000 + 450 * score - 2600 * penalties);
  }
  if (game === "aqua") {
    if (score % 4 !== 0) return json({ error: "invalid_result" }, 422);
    if (run.revision === 4) {
      if (score === maximum) {
        if (!Number.isInteger(finishMs) || finishMs < 1200 || finishMs > 60000) {
          return json({ error: "invalid_result" }, 422);
        }
        minimumDuration = finishMs;
      } else {
        if (finishMs !== undefined) return json({ error: "invalid_result" }, 422);
        minimumDuration = 36000 + 95 * score;
      }
    } else {
      minimumDuration = score === maximum ? 10000 : Math.max(3000, 36000 + 95 * score - 1800 * penalties);
    }
  }
  if (game === "hotel" && Object.hasOwn(body, "penalties")) {
    minimumDuration = Math.max(4000, 30000 + 650 * score - 3000 * penalties);
  }
  if (game === "shop" && run?.revision === 3) {
    const orders = completedShopOrders(score);
    if (orders < 0) return json({ error: "invalid_result" }, 422);
    minimumDuration = score === maximum ? 3000 : Math.max(3000, 30000 + 750 * orders - 3500 * penalties);
  } else if (game === "food" || game === "shop") {
    minimumDuration = run?.revision === 2
      ? Math.max(3000, 30000 + bonusClock[game] * score - 2500 * penalties)
      : Math.max(4000, 30000 - 1000 * penalties);
  }
  if (elapsed > tokenLifetime || elapsed + 1000 < minimumDuration) {
    return json({ error: "invalid_result" }, 422);
  }
  // Attribute a round that crosses midnight to the day it was completed locally.
  const day = localDay(market, now);
  db.url.searchParams.set("on_conflict", "run_id");
  try {
    const result = await request(db, {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify({ run_id: run.id, market, game, play_day: day, score,
        ...(game === "aqua" && run.revision === 4 && score === maximum ? { finish_ms: finishMs } : {}) }),
    });
    if (!result.ok) throw new Error("score insert failed: " + result.status);
    const inserted = await result.json();
    const reward = inserted[0]?.run_id === run.id && run.revision >= 2 && qualifies(game, score)
      ? rewardTicket(run, score, now, db.key)
      : undefined;
    return await leader(db, market, game, day, reward);
  } catch (error) {
    console.error("Donausprint result:", error.message);
    return json({ error: "unavailable" }, 503);
  }
}
