// Exporten av studentens kreativa brief (projekt.brief.*) till Ville.
// /ville/<villenyckel>             översikt över alla studenters briefer
// /ville/<villenyckel>/<student>   en students brief, utskriftsvänlig (Skriv ut → PDF)
//   ?format=md                     samma brief som Markdown, för Google Docs eller mejl
// Villenyckeln räknas fram ur LINK_SECRET men ger bara läsrätt till briefen, inte MCP eller testsidor.

import { likaSakert, villeNyckel } from "./auth.ts";
import type { Db, Row } from "./sheets.ts";
import { esc, sida } from "./test/sidor.ts";

const CANVAS = "projekt.brief";

export const RADER: Record<string, { namn: string; om: string }> = {
  "1": { namn: "Underlag", om: "Vem studenten är och vart hen ska, hämtat ur kursen och bekräftat av studenten." },
  "2": { namn: "Kravspec", om: "Vad projektet måste göra. Studenten är kunden." },
  "3": { namn: "Överlämning", om: "Hur vi vet att det lyckades, och vad studenten behöver från dig." },
};

// Om ett underlagsfält i briefen är tomt visas svaren från kursen i stället, märkta som obekräftade.
export const RESERV: Record<string, string[]> = {
  "projekt.brief.vem": ["who.me.rotpassion", "who.me.drivkrafter"],
  "projekt.brief.arbetsplats": ["what.target.topp3"],
  "projekt.brief.roll": ["what.target.roll", "what.target.riktning"],
  "projekt.brief.forvantningar": ["what.target.forvantningar"],
  "projekt.brief.lucka": ["what.portfolio.saknas"],
};

const VALFRIA = new Set(["projekt.brief.ide"]);

export interface BriefFalt {
  id: string;
  nr: string;
  namn: string;
  fraga: string;
  svar: string[];
  reserv: { falt: string; svar: string[] } | null;
  valfri: boolean;
}

export interface Brief {
  studentId: string;
  namn: string;
  falt: BriefFalt[];
  klara: number;
  krav: number;
  senast: string;
}

const html = (body: string, status = 200) =>
  new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
const text = (body: string, status = 200, typ = "text/plain") =>
  new Response(body, { status, headers: { "content-type": `${typ}; charset=utf-8`, "cache-control": "no-store" } });

function byggBrief(studentId: string, namn: string, falt: Row[], svar: Row[]): Brief {
  const mina = svar.filter((r) => r["student_id"] === studentId && r["Text"]);
  const texter = (id: string) => mina.filter((r) => r["fält_id"] === id).map((r) => r["Text"].trim());
  const ut: BriefFalt[] = falt
    .filter((f) => f["canvas_id"] === CANVAS && f["fält_id"])
    .sort((a, b) => a["Nr"].localeCompare(b["Nr"], "sv"))
    .map((f) => {
      const id = f["fält_id"];
      const s = texter(id);
      let reserv: BriefFalt["reserv"] = null;
      if (!s.length) {
        for (const r of RESERV[id] ?? []) {
          const t = texter(r);
          if (t.length) {
            reserv = { falt: r, svar: t };
            break;
          }
        }
      }
      return { id, nr: f["Nr"], namn: f["Namn"], fraga: f["Fråga"], svar: s, reserv, valfri: VALFRIA.has(id) };
    });
  const krav = ut.filter((f) => !f.valfri);
  const senast = mina
    .filter((r) => r["fält_id"].startsWith(CANVAS + "."))
    .map((r) => r["Ändrad"] || r["Skapad"] || "")
    .sort()
    .pop() ?? "";
  return { studentId, namn, falt: ut, klara: krav.filter((f) => f.svar.length).length, krav: krav.length, senast };
}

export async function lasBriefer(db: Db, bara?: string): Promise<Brief[]> {
  const [studenter, falt, svar] = await Promise.all([db.read("Studenter"), db.read("Fält"), db.read("Svar")]);
  return studenter
    .filter((s) => s["student_id"] && (!bara || s["student_id"] === bara))
    .map((s) => byggBrief(s["student_id"], (s["Namn"] || s["student_id"]).trim(), falt, svar));
}

export function briefMarkdown(b: Brief): string {
  const ut: string[] = [`# Kreativ brief: ${b.namn}`, ""];
  ut.push(`Kursen You, Berghs. ${b.klara} av ${b.krav} fält ifyllda${b.senast ? `, senast ändrad ${b.senast}` : ""}.`, "");
  const mening = b.falt.find((f) => f.id === "projekt.brief.en-mening");
  if (mening?.svar.length) ut.push(`> ${mening.svar.join(" ")}`, "");
  for (const [rad, info] of Object.entries(RADER)) {
    const falt = b.falt.filter((f) => f.nr.startsWith(rad));
    if (!falt.length) continue;
    ut.push(`## ${info.namn}`, "", `_${info.om}_`, "");
    for (const f of falt) {
      ut.push(`### ${f.namn}`, "", `_${f.fraga}_`, "");
      if (f.svar.length) ut.push(...f.svar.map((s) => `- ${s}`));
      else if (f.reserv) ut.push(`Ej bekräftat i briefen, från kursen (${f.reserv.falt}):`, "", ...f.reserv.svar.map((s) => `- ${s}`));
      else ut.push(f.valfri ? "_Ingen idé ännu, projektet tas fram tillsammans med Ville._" : "_Inte ifyllt ännu._");
      ut.push("");
    }
  }
  return ut.join("\n");
}

const CSS = `main{max-width:760px}.huvud{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
.status{font-size:14px;padding:4px 12px;border-radius:999px;background:#eee3c6}.status.klar{background:#cdebd3}
.mening{font-size:22px;line-height:1.4;font-weight:600;margin:16px 0 8px;padding:16px 20px;background:#fff;border-left:5px solid #f2c14e;border-radius:4px}
section{margin-top:32px}section>h2{margin:0 0 2px}section>p{margin:0 0 12px;color:#666;font-size:15px}
.falt{background:#fff;border-radius:12px;padding:14px 18px;margin:0 0 10px;box-shadow:0 1px 2px #0001;break-inside:avoid}
.falt h3{margin:0;font-size:17px}.falt .fr{margin:2px 0 8px;color:#777;font-size:14px}.falt ul{margin:0;padding-left:20px}
.tom{color:#999;font-style:italic;margin:0}.reserv{color:#8a6d1a;font-size:14px;margin:0 0 4px}
.verktyg{display:flex;gap:10px;margin:20px 0 0;flex-wrap:wrap}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 2px #0001}
th,td{text-align:left;padding:10px 14px;border-bottom:1px solid #eee3c6;font-size:15px;vertical-align:top}th{background:#f6efdc;font-size:14px}
td a{color:#1e1e1e}
@media print{body{background:#fff}.verktyg,.noprint{display:none}.falt{box-shadow:none;border:1px solid #ddd}main{padding:0}}`;

export function briefSida(b: Brief, tillbaka?: string): string {
  const klar = b.klara === b.krav;
  const mening = b.falt.find((f) => f.id === "projekt.brief.en-mening");
  const sektioner = Object.entries(RADER)
    .map(([rad, info]) => {
      const falt = b.falt.filter((f) => f.nr.startsWith(rad));
      if (!falt.length) return "";
      const kort = falt
        .map((f) => {
          let inne: string;
          if (f.svar.length) inne = `<ul>${f.svar.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
          else if (f.reserv)
            inne = `<p class="reserv">Inte bekräftat i briefen ännu. Från kursen:</p><ul>${f.reserv.svar.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
          else inne = `<p class="tom">${f.valfri ? "Ingen idé ännu, projektet tas fram tillsammans med dig." : "Inte ifyllt ännu."}</p>`;
          return `<div class="falt"><h3>${esc(f.namn)}</h3><p class="fr">${esc(f.fraga)}</p>${inne}</div>`;
        })
        .join("");
      return `<section><h2>${esc(info.namn)}</h2><p>${esc(info.om)}</p>${kort}</section>`;
    })
    .join("");
  return sida(
    `Brief ${b.namn}`,
    `<style>${CSS}</style>${tillbaka ? `<p class="liten noprint"><a href="${esc(tillbaka)}">← Alla briefer</a></p>` : ""}
<div class="huvud"><h1>${esc(b.namn)}</h1><span class="status${klar ? " klar" : ""}">${b.klara} av ${b.krav} fält${klar ? " ✓" : ""}</span></div>
<p class="lead">Kreativ brief från kursen You, Berghs. Studenten är kunden, projektet görs tillsammans med dig.${b.senast ? ` Senast ändrad ${esc(b.senast)}.` : ""}</p>
${mening?.svar.length ? `<div class="mening">${esc(mening.svar.join(" "))}</div>` : ""}
${sektioner}
<div class="verktyg"><button class="knapp" onclick="print()">Skriv ut eller spara som PDF</button>
<a class="knapp ljus" href="?format=md">Som Markdown</a></div>`,
  );
}

export function oversikt(briefer: Brief[], bas: string): string {
  const tr = briefer
    .map((b) => {
      const m = b.falt.find((f) => f.id === "projekt.brief.en-mening")?.svar.join(" ") ?? "";
      const klar = b.klara === b.krav;
      return `<tr><td><a href="${esc(bas)}/${esc(b.studentId)}"><b>${esc(b.namn)}</b></a></td>
<td><span class="status${klar ? " klar" : ""}">${b.klara}/${b.krav}</span></td><td>${m ? esc(m) : '<span class="tom">–</span>'}</td>
<td class="liten">${esc(b.senast)}</td></tr>`;
    })
    .join("");
  const klara = briefer.filter((b) => b.klara === b.krav).length;
  return sida(
    "Briefer",
    `<style>${CSS}main{max-width:960px}</style><h1>Studenternas briefer</h1>
<p class="lead">${briefer.length} studenter, ${klara} med komplett brief. Klicka på ett namn för hela briefen. Sidan visar alltid det senaste i databasen.</p>
<table><thead><tr><th>Student</th><th>Ifyllt</th><th>En mening till dig</th><th>Senast ändrad</th></tr></thead><tbody>${tr}</tbody></table>
<p class="liten">Alla briefer som en Markdown-fil: lägg till <code>?format=md</code> i adressen.</p>`,
  );
}

export async function hanteraBrief(url: URL, delar: string[], secret: string, db: Db): Promise<Response> {
  const [, nyckel, studentId] = delar;
  if (delar.length < 2 || delar.length > 3 || !likaSakert(nyckel, await villeNyckel(secret))) {
    return text("Okänd länk", 404);
  }
  const md = url.searchParams.get("format") === "md";
  const bas = `${url.origin}/ville/${nyckel}`;
  if (!studentId) {
    const briefer = await lasBriefer(db);
    if (md) return text(briefer.map(briefMarkdown).join("\n\n---\n\n"), 200, "text/markdown");
    return html(oversikt(briefer, bas));
  }
  const [b] = await lasBriefer(db, studentId);
  if (!b) return text("Okänd student", 404);
  if (md) return text(briefMarkdown(b), 200, "text/markdown");
  return html(briefSida(b, bas));
}
