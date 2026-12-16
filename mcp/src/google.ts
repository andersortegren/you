// Inloggning mot Google med ett tjänstekonto (JWT, RS256) via WebCrypto.

export interface GoogleCreds {
  email: string;
  privateKeyPem: string;
}

let cached: { token: string; expires: number; email: string } | null = null;

function b64url(data: ArrayBuffer | Uint8Array | string): string {
  const bytes =
    typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Tål hela JSON-filen, bara private_key, med eller utan citattecken och bokstavliga \n. */
export function tolkaNyckel(raw: string): string {
  const t = raw.trim();
  if (t.startsWith("{")) {
    try {
      return (JSON.parse(t) as { private_key?: string }).private_key ?? t;
    } catch {
      /* faller igenom till textrensning */
    }
  }
  return t;
}

export function pemToDer(raw: string): ArrayBuffer {
  let pem = tolkaNyckel(raw).replace(/\\n/g, "\n");
  const m = /-----BEGIN [^-]+-----([\s\S]*?)-----END/.exec(pem);
  if (m) pem = m[1];
  const body = pem
    .replace(/[^A-Za-z0-9+/=]/g, "")
    .replace(/=+$/, "");
  const padded = body + "=".repeat((4 - (body.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

export async function getAccessToken(creds: GoogleCreds): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.email === creds.email && cached.expires - 60 > now) {
    return cached.token;
  }
  const header = { alg: "RS256", typ: "JWT" };
  const claims = {
    iss: creds.email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  };
  const unsigned = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(claims))}`;
  let key: CryptoKey;
  try {
    key = await crypto.subtle.importKey(
      "pkcs8",
      pemToDer(creds.privateKeyPem),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"],
    );
  } catch (e) {
    throw new Error(
      `GOOGLE_SA_KEY går inte att läsa (${(e as Error).message}). Klistra in hela JSON-filen som värde i stället.`,
    );
  }
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const jwt = `${unsigned}.${b64url(sig)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!res.ok) {
    throw new Error(`Google-inloggning misslyckades (${res.status}): ${await res.text()}`);
  }
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: json.access_token, expires: now + json.expires_in, email: creds.email };
  return json.access_token;
}
