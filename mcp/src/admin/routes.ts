// Lärarvyn. Inloggning med e-post och pinkod (src/admin/inlogg.ts, hemligheten ADMIN_INLOGG) ger /larare/…
// Den gamla hemliga länken /larare/<LINK_SECRET>/… fungerar bara tills ADMIN_INLOGG är satt, sedan skickar den till inloggningen.
//   (tom)                 översikt per student och canvas (?format=tsv: länklistan som text, ?format=csv: översikten)
//   /student/<id>         en students svar, ledtrådar, rättningar och synpunkter
//   /student/<id>/brief   skickar vidare till studentens export (src/export.ts), briefen först
//   /aktivitet            senaste raderna i databasen, med rättningar och synpunkter
//   /kurs                 canvasar och fält, hur många som svarat
//   /karta                kurskartan (kurs-karta.md) som läsbar sida
//   /synpunkter           testarnas och studenternas synpunkter
//   /synk                 kontroll av att flikarna hänger ihop
//   /backup               nattliga backuper (KV), ladda ner, ta en nu (POST)
//   /backlogg             gemensam att-göra-lista (fliken Backlogg), lägga till och bocka av (POST)
//   /lankar               alla studenters länkar
// Allt utom inloggningen, POST /backup och POST /backlogg är bara läsning.

import { likaSakert, studentNyckel } from "../auth.ts";
import { hamtaBackup, listaBackuper, taBackup, type BackupKv, type HelaArket } from "../backup.ts";
import type { Db } from "../sheets.ts";
import { lankar } from "../test/routes.ts";
import { aktivitet, kontroll, lage, lasAllt } from "./data.ts";
import { andraBacklogg, backloggSida, lasBacklogg } from "./backlogg.ts";
import { anvandare, inloggad, provaInloggning, rensaCookie, skapaCookie, type Las } from "./inlogg.ts";
import {
  aktivitetSida, backupSida, kartaSida, kursSida, lankSida, loggaInSida, oversikt, oversiktCsv, studentSida, synkSida, synpunktSida,
} from "./sidor.ts";

const svar = (body: string, typ = "text/html", status = 200, extra: Record<string, string> = {}) =>
  new Response(body, {
    status,
    headers: { "content-type": `${typ}; charset=utf-8`, "cache-control": "no-store", "x-robots-tag": "noindex", ...extra },
  });
const till = (plats: string, extra: Record<string, string> = {}) =>
  new Response(null, { status: 303, headers: { location: plats, "cache-control": "no-store", ...extra } });

export function kartversion(karta: string): string {
  return /^version:\s*(.+)$/m.exec(karta)?.[1].trim() ?? "";
}

export interface LarareEnv {
  LINK_SECRET: string;
  SHEET_ID: string;
  ADMIN_INLOGG?: string;
  BACKUP?: BackupKv & Las;
}

export async function hanteraLarare(
  req: Request, delar: string[], env: LarareEnv, db: Db, karta: string, nu = new Date(),
): Promise<Response> {
  const anv = anvandare(env.ADMIN_INLOGG);
  const medInlogg = anv.size > 0;

  // Gamla hemliga länken
  if (delar[1] && likaSakert(delar[1], env.LINK_SECRET)) {
    if (medInlogg) return till("/larare/" + delar.slice(2).join("/"));
    return visa(req, delar.slice(2), `/larare/${delar[1]}`, env, db, karta, nu, "");
  }
  if (!medInlogg) return svar("Fel nyckel", "text/plain", 403);

  if (delar[1] === "logga-in") {
    if (req.method === "POST") {
      const f = await req.formData();
      const epost = String(f.get("epost") ?? "").trim().toLowerCase();
      const pin = String(f.get("pin") ?? "").trim();
      const fel = await provaInloggning(anv, epost, pin, env.BACKUP);
      if (fel) return svar(loggaInSida({ fel, epost }), "text/html", 401);
      return till("/larare", { "set-cookie": await skapaCookie(env.LINK_SECRET, epost, pin, nu) });
    }
    return svar(loggaInSida({}));
  }
  if (delar[1] === "logga-ut") return till("/larare/logga-in", { "set-cookie": rensaCookie });
  const vem = await inloggad(req, env.LINK_SECRET, anv, nu);
  if (!vem) {
    return req.method === "GET" ? till("/larare/logga-in") : svar("Inte inloggad", "text/plain", 401);
  }
  return visa(req, delar.slice(1), "/larare", env, db, karta, nu, vem);
}

async function visa(
  req: Request, delar: string[], bas: string, env: LarareEnv, db: Db, karta: string, nu: Date, vem: string,
): Promise<Response> {
  const [sida, id, under] = delar;
  const url = new URL(req.url);
  const sheetUrl = `https://docs.google.com/spreadsheets/d/${env.SHEET_ID}/edit`;

  if (sida === "backup") {
    const kv = env.BACKUP;
    if (req.method === "POST" && delar.length === 1) {
      if (!kv || !("allt" in db)) return svar("Backup är inte uppsatt", "text/plain", 503);
      const b = await taBackup(db as unknown as HelaArket, kv, env.SHEET_ID, nu);
      return svar(backupSida({ bas, lista: await listaBackuper(kv), har: true, sheetUrl, meddelande: `Backup ${b.namn} sparad (${Math.round(b.storlek / 1024)} kB).` }));
    }
    if (req.method !== "GET" || delar.length > 2) return svar("Okänd sida", "text/plain", 404);
    if (id) {
      const innehall = kv ? await hamtaBackup(kv, decodeURIComponent(id)) : null;
      if (!innehall) return svar("Hittar ingen sådan backup", "text/plain", 404);
      const fil = `you-databas-${decodeURIComponent(id).replace(/[^0-9]/g, "")}.json`;
      return svar(innehall, "application/json", 200, { "content-disposition": `attachment; filename="${fil}"` });
    }
    return svar(backupSida({ bas, lista: kv ? await listaBackuper(kv) : [], har: !!kv && "allt" in db, sheetUrl }));
  }

  if (sida === "backlogg" && delar.length === 1) {
    let meddelande: { ok?: string; fel?: string } | undefined;
    if (req.method === "POST") {
      meddelande = await andraBacklogg(db, await req.formData(), vem, nu);
      // Efter en lyckad ändring: tillbaka till sidan, så att uppdatera inte skickar formuläret igen.
      if (meddelande.ok) return till(`${bas}/backlogg?ok=${encodeURIComponent(meddelande.ok)}`);
    } else if (req.method !== "GET") return svar("Okänd metod", "text/plain", 405);
    const ok = url.searchParams.get("ok");
    if (!meddelande && ok) meddelande = { ok: ok.slice(0, 80) };
    const { finns, punkter } = await lasBacklogg(db);
    return svar(backloggSida({ bas, finns, punkter, sheetUrl, meddelande }), "text/html", meddelande?.fel ? 400 : 200);
  }

  if (req.method !== "GET") return svar("Bara läsning", "text/plain", 405);
  const alla = async (s: { id: string }) => ({
    mcp: `${url.origin}/mcp/${s.id}/${await studentNyckel(env.LINK_SECRET, s.id)}`,
    ...(await lankar(env.LINK_SECRET, url.origin, s.id)),
  });

  if (sida === "karta" && delar.length === 1) return svar(kartaSida({ bas, karta, version: kartversion(karta) }));

  const data = await lasAllt(db);
  const lagen = () => data.studenter.map((s) => lage(data, s));
  if (!sida) {
    const format = url.searchParams.get("format");
    if (format === "tsv") {
      const rader = await Promise.all(data.studenter.map(async (s) => ({ ...s, ...(await alla(s)) })));
      return svar(
        "student_id\tNamn\tStartsida\tMCP\tTest\tAndras bild\tExport\n" +
          rader.map((r) => [r.id, r.namn, r.hem, r.mcp, r.test, r.andra, r.export].join("\t")).join("\n") + "\n",
        "text/plain",
      );
    }
    if (format === "csv") {
      return svar(oversiktCsv(data, lagen()), "text/csv", 200, { "content-disposition": 'attachment; filename="you-oversikt.csv"' });
    }
    return svar(oversikt({ bas, data, lagen: lagen(), nu }));
  }

  if (sida === "student" && id && delar.length <= 3) {
    const s = data.studenter.find((x) => x.id === id);
    if (!s) return svar("Okänd student", "text/plain", 404);
    const l = lage(data, s);
    if (under === "brief") return Response.redirect((await alla(s)).export, 302);
    if (under) return svar("Okänd sida", "text/plain", 404);
    return svar(studentSida({ bas, data, l, lankar: await alla(s), nu }));
  }
  if (delar.length > 1) return svar("Okänd sida", "text/plain", 404);
  if (sida === "synpunkter") return svar(synpunktSida({ bas, data, nu, sheetUrl }));
  if (sida === "aktivitet") return svar(aktivitetSida({ bas, data, h: aktivitet(data), nu }));
  if (sida === "kurs") return svar(kursSida({ bas, data, lagen: lagen(), kartversion: kartversion(karta) }));
  if (sida === "synk") {
    return svar(synkSida({
      bas, data, avv: kontroll(data), kartversion: kartversion(karta), sheetUrl,
    }));
  }
  if (sida === "lankar") {
    const rader = await Promise.all(data.studenter.map(async (s) => ({ id: s.id, namn: s.namn, grupp: s.grupp, ...(await alla(s)) })));
    return svar(lankSida({ bas, rader }));
  }
  return svar("Okänd sida", "text/plain", 404);
}
