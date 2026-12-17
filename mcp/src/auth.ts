// Varje student får en egen hemlig länk: /mcp/<student_id>/<nyckel>.
// Nyckeln räknas fram ur LINK_SECRET, så inget behöver lagras.

async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg)));
  let bin = "";
  for (const b of sig) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function studentNyckel(secret: string, studentId: string): Promise<string> {
  return (await hmac(secret, `student:${studentId}`)).slice(0, 24);
}

export function likaSakert(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Testsidan och Andras bild har egna nycklar, så att en delad testlänk inte ger åtkomst till MCP:n.
export async function testNyckel(secret: string, studentId: string): Promise<string> {
  return (await hmac(secret, `test:${studentId}`)).slice(0, 24);
}

export async function andraNyckel(secret: string, studentId: string): Promise<string> {
  return (await hmac(secret, `andra:${studentId}`)).slice(0, 24);
}

// Startsidan visar MCP-länken, så den har en egen nyckel och delas aldrig vidare.
export async function hemNyckel(secret: string, studentId: string): Promise<string> {
  return (await hmac(secret, `hem:${studentId}`)).slice(0, 24);
}
