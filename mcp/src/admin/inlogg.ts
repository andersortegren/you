// Inloggning till lärarvyn: e-post + personlig pinkod, ur hemligheten ADMIN_INLOGG
// (en rad per person: "namn@exempel.se 123456"). Inloggad = en signerad cookie i 30 dagar.
// Byts en pinkod blir den personens cookie ogiltig. Fem fel i rad låser e-postadressen i 15 minuter (kräver KV).

import { likaSakert } from "../auth.ts";

export const COOKIE = "you_larare";
const DAGAR = 30;
const MAX_FEL = 5;
const LAS_SEK = 15 * 60;

export function anvandare(raw = ""): Map<string, string> {
  const m = new Map<string, string>();
  for (const rad of raw.split(/[\n,;]+/)) {
    const [epost, pin] = rad.trim().split(/[\s:=]+/);
    if (epost?.includes("@") && pin) m.set(epost.toLowerCase(), pin);
  }
  return m;
}

async function signera(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg)));
  let bin = "";
  for (const b of sig) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/=+$/, "");
const fran64 = (s: string) => decodeURIComponent(escape(atob(s)));

export async function skapaCookie(secret: string, epost: string, pin: string, nu = new Date()): Promise<string> {
  const exp = Math.floor(nu.getTime() / 1000) + DAGAR * 86400;
  const sig = await signera(secret, `larare:${epost}:${pin}:${exp}`);
  return `${COOKIE}=${b64(epost)}.${exp}.${sig}; Path=/larare; Max-Age=${DAGAR * 86400}; HttpOnly; Secure; SameSite=Lax`;
}

export const rensaCookie = `${COOKIE}=; Path=/larare; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

/** Inloggad e-post, eller null. */
export async function inloggad(req: Request, secret: string, anv: Map<string, string>, nu = new Date()): Promise<string | null> {
  const c = (req.headers.get("cookie") ?? "").split(/;\s*/).find((x) => x.startsWith(COOKIE + "="));
  if (!c) return null;
  const [e, exp, sig] = c.slice(COOKIE.length + 1).split(".");
  if (!e || !exp || !sig || Number(exp) < nu.getTime() / 1000) return null;
  let epost: string;
  try {
    epost = fran64(e);
  } catch {
    return null;
  }
  const pin = anv.get(epost);
  if (!pin) return null;
  return likaSakert(sig, await signera(secret, `larare:${epost}:${pin}:${exp}`)) ? epost : null;
}

export interface Las {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

/** Kontrollerar e-post och pinkod. Returnerar ett felmeddelande, eller null om det stämmer. */
export async function provaInloggning(anv: Map<string, string>, epost: string, pin: string, kv?: Las): Promise<string | null> {
  const nyckel = `inlogg-fel:${epost}`;
  const fel = Number((await kv?.get(nyckel)) ?? 0);
  if (fel >= MAX_FEL) return "För många fel försök. Vänta en kvart och försök igen.";
  const ratt = anv.get(epost);
  if (ratt && likaSakert(pin, ratt)) {
    await kv?.delete(nyckel);
    return null;
  }
  await kv?.put(nyckel, String(fel + 1), { expirationTtl: LAS_SEK });
  return "Fel e-post eller pinkod.";
}
