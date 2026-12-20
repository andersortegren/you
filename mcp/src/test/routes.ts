// /test/<student>/<nyckel>[/bigfive|riasec|varden] och /andra/<student>/<nyckel>.
// Svaren räknas om till poäng här och bara resultatet skrivs till Svar, en tanke per rad.

import { andraNyckel, hemNyckel, likaSakert, testNyckel } from "../auth.ts";
import { nextId, stamp } from "../server.ts";
import type { Db } from "../sheets.ts";
import { filnamn, lasSnapshot, snapshotMarkdown, snapshotSida } from "../export.ts";
import { Ogiltigt, andra, bigFive, riasec, varden } from "./poang.ts";
import { andraSida, meny, test } from "./sidor.ts";
import { DASH_CSS, framsteg, lasLage, vagar } from "../startsida.ts";

export const FALT_TEST = "who.me.personlighet";
export const FALT_ANDRA = "who.me.andras-bild";
export const TESTER = ["bigfive", "riasec", "varden"] as const;
type TestId = (typeof TESTER)[number];

const html = (body: string, status = 200) =>
  new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
const jsonSvar = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } });
const saknas = () => new Response("Okänd länk", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });

export async function lankar(secret: string, origin: string, studentId: string) {
  return {
    test: `${origin}/test/${studentId}/${await testNyckel(secret, studentId)}`,
    andra: `${origin}/andra/${studentId}/${await andraNyckel(secret, studentId)}`,
    export: `${origin}/test/${studentId}/${await testNyckel(secret, studentId)}/export`,
    // Startsidan visar MCP-länken. Den lämnas inte ut av mina_lankar och hamnar aldrig i FigJam.
    hem: `${origin}/hem/${studentId}/${await hemNyckel(secret, studentId)}`,
  };
}

async function fornamn(db: Db, studentId: string): Promise<string | null> {
  const s = (await db.read("Studenter")).find((r) => r["student_id"] === studentId);
  if (!s) return null;
  return (s["Namn"] || studentId).trim().split(/\s+/)[0];
}

async function skrivRader(db: Db, studentId: string, falt: string, kalla: string, rader: string[]) {
  const ny = nextId(await db.read("Svar"), "svar_id", `${studentId}-`);
  const nu = stamp();
  for (const text of rader) {
    await db.append("Svar", {
      svar_id: ny(), student_id: studentId, "fält_id": falt, Text: text, "Källa": kalla, Skapad: nu, "Ändrad": nu,
    });
  }
}

export const TECKEN: Record<TestId, string> = { bigfive: "Öppenhet ", riasec: "Holland-kod ", varden: "Viktigaste värden" };

export async function hanteraTest(
  req: Request, delar: string[], secret: string, db: Db, karta = "",
): Promise<Response> {
  const url = new URL(req.url);
  const [typ, studentId, nyckel, del] = delar;

  if (typ === "andra" && delar.length === 3) {
    if (!likaSakert(nyckel, await andraNyckel(secret, studentId))) return saknas();
    const namn = await fornamn(db, studentId);
    if (!namn) return saknas();
    if (req.method === "GET") return html(andraSida(namn));
    if (req.method !== "POST") return saknas();
    try {
      const { rader } = andra(await req.json(), namn);
      await skrivRader(db, studentId, FALT_ANDRA, "andra", rader);
      return jsonSvar({ rader });
    } catch (e) {
      if (e instanceof Ogiltigt || e instanceof SyntaxError) return jsonSvar({ fel: e.message }, 400);
      throw e;
    }
  }

  if (typ !== "test" || delar.length < 3 || delar.length > 4) return saknas();
  if (!likaSakert(nyckel, await testNyckel(secret, studentId))) return saknas();
  const namn = await fornamn(db, studentId);
  if (!namn) return saknas();
  const bas = `${url.origin}/test/${studentId}/${nyckel}`;

  if (!del) {
    const mina = (await db.read("Svar")).filter(
      (r) => r["student_id"] === studentId && r["fält_id"] === FALT_TEST && r["Källa"] === "test",
    );
    const gjort = TESTER.filter((t) => mina.some((r) => r["Text"].startsWith(TECKEN[t])));
    const { andra: andraUrl } = await lankar(secret, url.origin, studentId);
    const l = await lasLage(db, studentId);
    const dash = l ? vagar(l.student.figjam, "Din FigJam visas här när du har sparat länken på sidan Kom igång.") + framsteg(l) : "";
    return html(meny({ fornamn: namn, bas, andraUrl, gjort, dash, css: DASH_CSS }));
  }

  if (del === "export" && req.method === "GET") {
    const snap = await lasSnapshot(db, studentId, karta);
    if (!snap) return saknas();
    if (url.searchParams.get("format") === "md") {
      return new Response(snapshotMarkdown(snap), {
        headers: {
          "content-type": "text/markdown; charset=utf-8",
          "content-disposition": `attachment; filename="${filnamn(studentId, snap.tid)}"`,
          "cache-control": "no-store",
        },
      });
    }
    return html(snapshotSida(snap, bas));
  }

  if (!(TESTER as readonly string[]).includes(del)) return saknas();
  const id = del as TestId;
  if (req.method === "GET") return html(test(id, bas));
  if (req.method !== "POST") return saknas();
  try {
    const kropp = (await req.json()) as { svar?: unknown };
    const rader =
      id === "bigfive" ? bigFive(kropp.svar).rader : id === "riasec" ? riasec(kropp.svar).rader : varden(kropp.svar).rader;
    await skrivRader(db, studentId, FALT_TEST, "test", rader);
    return jsonSvar({ rader });
  } catch (e) {
    if (e instanceof Ogiltigt || e instanceof SyntaxError) return jsonSvar({ fel: e.message }, 400);
    throw e;
  }
}
