// /larare/<LINK_SECRET>[/…]: lärarvyn. Bara läsning, allt hämtas ur databasen vid varje sidvisning.
//   (tom)                 översikt per student och canvas (?format=tsv: länklistan som text, ?format=csv: översikten)
//   /student/<id>         en students svar, ledtrådar och tester
//   /student/<id>/brief   skickar vidare till Villes briefsida för studenten (src/brief.ts)
//   /aktivitet            senaste raderna i databasen
//   /kurs                 canvasar och fält, hur många som svarat
//   /karta                kurskartan (kurs-karta.md) som läsbar sida
//   /synk                 kontroll av att flikarna hänger ihop
//   /lankar               alla studenters länkar

import { likaSakert, studentNyckel, villeNyckel } from "../auth.ts";
import type { Db } from "../sheets.ts";
import { lankar } from "../test/routes.ts";
import { aktivitet, kontroll, lage, lasAllt } from "./data.ts";
import { aktivitetSida, kartaSida, kursSida, lankSida, oversikt, oversiktCsv, studentSida, synkSida } from "./sidor.ts";

const svar = (body: string, typ = "text/html", status = 200, extra: Record<string, string> = {}) =>
  new Response(body, {
    status,
    headers: { "content-type": `${typ}; charset=utf-8`, "cache-control": "no-store", "x-robots-tag": "noindex", ...extra },
  });

export function kartversion(karta: string): string {
  return /^version:\s*(.+)$/m.exec(karta)?.[1].trim() ?? "";
}

export async function hanteraLarare(
  req: Request, delar: string[], env: { LINK_SECRET: string; SHEET_ID: string }, db: Db, karta: string, nu = new Date(),
): Promise<Response> {
  const [, nyckel, sida, id, under] = delar;
  if (!nyckel || !likaSakert(nyckel, env.LINK_SECRET)) return svar("Fel nyckel", "text/plain", 403);
  if (req.method !== "GET") return svar("Bara läsning", "text/plain", 405);
  const url = new URL(req.url);
  const bas = `/larare/${nyckel}`;
  const ville = `${url.origin}/ville/${await villeNyckel(env.LINK_SECRET)}`;
  const alla = async (s: { id: string }) => ({
    mcp: `${url.origin}/mcp/${s.id}/${await studentNyckel(env.LINK_SECRET, s.id)}`,
    ...(await lankar(env.LINK_SECRET, url.origin, s.id)),
    brief: `${ville}/${s.id}`,
  });

  if (sida === "karta" && delar.length === 3) return svar(kartaSida({ bas, karta, version: kartversion(karta) }));

  const data = await lasAllt(db);
  const lagen = () => data.studenter.map((s) => lage(data, s));

  if (!sida) {
    const format = url.searchParams.get("format");
    if (format === "tsv") {
      const rader = await Promise.all(data.studenter.map(async (s) => ({ ...s, ...(await alla(s)) })));
      return svar(
        "student_id\tNamn\tMCP\tTest\tAndras bild\tBrief\n" +
          rader.map((r) => [r.id, r.namn, r.mcp, r.test, r.andra, r.brief].join("\t")).join("\n") + "\n",
        "text/plain",
      );
    }
    if (format === "csv") {
      return svar(oversiktCsv(data, lagen()), "text/csv", 200, { "content-disposition": 'attachment; filename="you-oversikt.csv"' });
    }
    return svar(oversikt({ bas, data, lagen: lagen(), nu, ville }));
  }

  if (sida === "student" && id && delar.length <= 5) {
    const s = data.studenter.find((x) => x.id === id);
    if (!s) return svar("Okänd student", "text/plain", 404);
    const l = lage(data, s);
    if (under === "brief") return Response.redirect(`${ville}/${s.id}`, 302);
    if (under) return svar("Okänd sida", "text/plain", 404);
    return svar(studentSida({ bas, data, l, lankar: await alla(s), nu }));
  }
  if (delar.length > 3) return svar("Okänd sida", "text/plain", 404);
  if (sida === "aktivitet") return svar(aktivitetSida({ bas, data, h: aktivitet(data), nu }));
  if (sida === "kurs") return svar(kursSida({ bas, data, lagen: lagen(), kartversion: kartversion(karta) }));
  if (sida === "synk") {
    return svar(synkSida({
      bas, data, avv: kontroll(data), kartversion: kartversion(karta),
      sheetUrl: `https://docs.google.com/spreadsheets/d/${env.SHEET_ID}/edit`,
    }));
  }
  if (sida === "lankar") {
    const rader = await Promise.all(data.studenter.map(async (s) => ({ id: s.id, namn: s.namn, grupp: s.grupp, ...(await alla(s)) })));
    return svar(lankSida({ bas, rader, ville }));
  }
  return svar("Okänd sida", "text/plain", 404);
}
