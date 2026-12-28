import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import workspace from "./workspace.json";

export const dynamic = "force-dynamic";

const path = "/bmw-crm";
const cookieName = "feel-free-bmw-session";
const demoEmail = "demo@demo.cz";
const demoSessionSeconds = 3600;
const cookieOptions = {
  path,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax"
};
const formCookieName = (cookieOptions.secure ? "__Host-" : "") + "feel-free-bmw-form";
const formTokenPattern = /^[a-f0-9]{64}$/;
const logoutButton = '<button name="action" value="logout">';
const commonHeaders = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY"
};
const messages = {
  registered: "Pokud registrace proběhla, potvrďte e-mail a potom se přihlaste.",
  invalid: "Přihlášení se nezdařilo. Zkontrolujte údaje a potvrzení e-mailu.",
  registration: "Registraci se nepodařilo dokončit. Zkuste to později.",
  unavailable: "Přihlášení je dočasně nedostupné. Zkuste to za chvíli.",
  fields: "Zadejte platný e-mail a heslo o délce alespoň osm znaků.",
  limit: "Příliš mnoho pokusů. Počkejte chvíli a zkuste to znovu.",
  demoInvalid: "Heslo k demo účtu nesouhlasí. Zkuste to znovu.",
  demoExpired: "Přístup k demo účtu vypršel.",
  refresh: "Přihlašovací formulář byl obnoven. Zkuste se přihlásit znovu."
};

function validFormToken(value) {
  return typeof value === "string" && formTokenPattern.test(value);
}

function formField(token) {
  return '<input type="hidden" name="form_token" value="' + token + '">';
}

function formPage(request, render, status = 200) {
  const saved = request.cookies.get(formCookieName)?.value;
  const token = validFormToken(saved) ? saved : randomBytes(32).toString("hex");
  const response = new NextResponse(render(formField(token)), { status, headers: commonHeaders });
  if (token !== saved) {
    response.cookies.set(formCookieName, token, { ...cookieOptions, path: "/", maxAge: 86400 });
  }
  return response;
}

function workspacePage(request, accountId) {
  return formPage(request, field => workspace
    .replace("__ACCOUNT_ID__", accountId)
    .replace(logoutButton, field + logoutButton));
}

function getDemoConfig() {
  try {
    const config = JSON.parse(process.env.BMW_CRM_DEMO_CONFIG || "null");
    const expires = Math.floor(Date.parse(config?.expiresAt) / 1000);
    if (typeof config?.password === "string" && config.password &&
        typeof config?.secret === "string" && /^[a-f0-9]{64}$/.test(config.secret) &&
        expires > Date.now() / 1000) {
      return { password: config.password, secret: config.secret, expires };
    }
  } catch {
    // Missing or malformed configuration leaves demo access disabled.
  }
  return null;
}

function demoSignature(config, expires) {
  return createHmac("sha256", Buffer.from(config.secret, "hex"))
    .update("bmw-crm-demo:" + expires)
    .digest();
}

function hasDemoSession(token, config) {
  if (!config) return false;
  const parts = /^demo\.(\d{10})\.([a-f0-9]{64})$/.exec(token);
  if (!parts) return false;
  const expires = Number(parts[1]);
  return expires > Date.now() / 1000 && expires <= config.expires &&
    timingSafeEqual(Buffer.from(parts[2], "hex"), demoSignature(config, expires));
}

function signInPage(request, message, status = 200) {
  return formPage(request, field => `<!doctype html>
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Přihlášení · BMW kusovník a CRM</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f7fb;color:#172538;font:16px/1.5 system-ui,sans-serif}main{max-width:560px;margin:6vh auto;padding:24px}section{background:white;border:1px solid #dce4ee;border-radius:14px;padding:24px}h1{line-height:1.15;margin:12px 0}label{display:block;font-weight:600;margin:12px 0}input{display:block;width:100%;margin-top:5px;border:1px solid #b5c3d4;border-radius:7px;padding:10px;font:inherit}button{font:inherit;padding:9px 13px;border:1px solid #1254a4;border-radius:8px;cursor:pointer;background:#1254a4;color:white}button+button{background:white;color:#1254a4}a{color:#1254a4}.message{background:#edf4ff;padding:10px;border-radius:8px}
</style></head><body><main><p><a href="/">Feel Free</a></p><section>
<h1>BMW · Kusovník a CRM</h1><p>Přihlaste se nebo si vytvořte účet.</p>
${getDemoConfig() ? '<p>Na ukázku se můžete přihlásit demo účtem bez registrace.</p>' : ''}
${message ? '<p class="message" role="status">' + messages[message] + '</p>' : ''}
<form method="post" action="${path}">
${field}
<label>E-mail<input type="email" name="email" autocomplete="username" maxlength="254" required></label>
<label>Heslo<input type="password" name="password" autocomplete="current-password" maxlength="128" required></label>
<button name="action" value="login">Přihlásit se</button>
<button name="action" value="register">Vytvořit účet</button>
</form></section></main></body></html>`, status);
}

function signInMessage(message) {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: path + "?info=" + message, "Cache-Control": "no-store" }
  });
}

function goToWorkspace(session) {
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: path, "Cache-Control": "no-store" }
  });
  if (session?.access_token) {
    response.cookies.set(cookieName, session.access_token, {
      ...cookieOptions,
      maxAge: Number(session.expires_in) || 3600
    });
  } else {
    response.cookies.set(cookieName, "", { ...cookieOptions, maxAge: 0 });
  }
  return response;
}

function supabaseAuth(resource, { method = "GET", data, token } = {}) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !key) throw new Error("Supabase Auth configuration unavailable");
  return fetch(new URL("/auth/v1/" + resource, base), {
    method,
    headers: {
      apikey: key,
      ...(data && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token })
    },
    body: data ? JSON.stringify(data) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(7000)
  });
}

export async function GET(request) {
  const token = request.cookies.get(cookieName)?.value;
  if (!token) {
    const info = new URL(request.url).searchParams.get("info");
    return signInPage(request, Object.hasOwn(messages, info) ? info : undefined);
  }
  if (token.startsWith("demo.")) {
    if (!hasDemoSession(token, getDemoConfig())) return goToWorkspace();
    return workspacePage(request, "demo-interview");
  }
  try {
    const response = await supabaseAuth("user", { token });
    if (response.status === 401 || response.status === 403) return goToWorkspace();
    if (!response.ok) return signInPage(request, "unavailable", 503);
    const user = await response.json();
    if (!user.email_confirmed_at || !/^[\da-f-]{36}$/i.test(user.id || "")) return goToWorkspace();
    return workspacePage(request, user.id);
  } catch {
    return signInPage(request, "unavailable", 503);
  }
}

export async function POST(request) {
  let fields;
  try {
    fields = await request.formData();
  } catch {
    return signInMessage("fields");
  }
  const submitted = fields.get("form_token");
  const saved = request.cookies.get(formCookieName)?.value;
  const matchesForm = validFormToken(submitted) && validFormToken(saved) &&
    timingSafeEqual(Buffer.from(submitted, "hex"), Buffer.from(saved, "hex"));
  // Older tabs can still submit when the browser confirms a same-origin request.
  if (!matchesForm && request.headers.get("sec-fetch-site") !== "same-origin") {
    return signInMessage("refresh");
  }
  const action = fields.get("action");
  if (action === "logout") return goToWorkspace();

  const email = String(fields.get("email") || "").trim();
  const password = String(fields.get("password") || "");
  if (!["login", "register"].includes(action) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 || !password || password.length > 128 ||
      (action === "register" && password.length < 8)) return signInMessage("fields");

  if (email.toLowerCase() === demoEmail) {
    const demo = getDemoConfig();
    if (!demo) return signInMessage("demoExpired");
    if (action !== "login" || password !== demo.password) return signInMessage("demoInvalid");
    const now = Math.floor(Date.now() / 1000);
    const expires = Math.min(now + demoSessionSeconds, demo.expires);
    return goToWorkspace({
      access_token: "demo." + expires + "." + demoSignature(demo, expires).toString("hex"),
      expires_in: expires - now
    });
  }

  try {
    const redirect = new URL(path, "https://feelfree2.vercel.app");
    const resource = action === "register"
      ? "signup?redirect_to=" + encodeURIComponent(redirect.href)
      : "token?grant_type=password";
    const response = await supabaseAuth(resource, { method: "POST", data: { email, password } });
    if (response.status === 429) return signInMessage("limit");
    if (response.status >= 500) return signInMessage("unavailable");
    const session = await response.json();
    if (response.ok && session.access_token && session.user?.email_confirmed_at) {
      return goToWorkspace(session);
    }
    if (action === "register") {
      if (response.ok || session.error_code === "user_already_exists") return signInMessage("registered");
      return signInMessage("registration");
    }
    return signInMessage("invalid");
  } catch {
    return signInMessage("unavailable");
  }
}
