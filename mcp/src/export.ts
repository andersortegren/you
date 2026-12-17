// Studentens export: en snapshot av allt i databasen, med briefen först.
// Sidan /test/<student>/<testnyckel>/export (skriv ut → PDF) och ?format=md (Markdown-fil),
// samma Markdown via MCP-verktyget exportera. Underlag för en presentation.

import { stamp } from "./server.ts";
import type { Db, Row } from "./sheets.ts";
import { esc, sida } from "./test/sidor.ts";

const BRIEF = "projekt.brief";

const RADER: Record<string, { namn: string; om: string }> = {
  "1": { namn: "Underlag", om: "Vem jag är och vart jag ska." },
  "2": { namn: "Kravspec", om: "Vad projektet måste göra. Jag är kunden." },
  "3": { namn: "Överlämning", om: "Hur vi vet att det lyckades, och vad jag behöver." },
};

// Tomma underlagsfält i briefen visar svaren från kursen i stället, märkta som obekräftade.
const RESERV: Record<string, string[]> = {
  "projekt.brief.vem": ["who.me.rotpassion", "who.me.drivkrafter"],
  "projekt.brief.arbetsplats": ["what.target.topp3"],
  "projekt.brief.roll": ["what.target.roll", "what.target.riktning"],
  "projekt.brief.forvantningar": ["what.target.forvantningar"],
  "projekt.brief.lucka": ["what.portfolio.saknas"],
};
const VALFRIA = new Set(["projekt.brief.ide"]);

export interface Falt {
  id: string;
  nr: string;
  namn: string;
  fraga: string;
  svar: string[];
  reserv?: string[];
  valfri?: boolean;
}

export interface Snapshot {
  namn: string;
  tid: string;
  brief: Falt[];
  briefKlara: number;
  briefKrav: number;
  canvasar: { id: string; namn: string; falt: Falt[] }[];
}

/** canvas_id → namn ur rubrikerna i kurskartan ("### who.me · Me Canvas"). */
export function canvasNamn(karta: string): Record<string, string> {
  const ut: Record<string, string> = {};
  for (const m of karta.matchAll(/^### ([a-z]+\.[a-z0-9_-]+) · (.+)$/gm)) ut[m[1]] = m[2].split("←")[0].trim();
  return ut;
}

const nrOrdning = (a: Row, b: Row) => a["Nr"].localeCompare(b["Nr"], "sv", { numeric: true });

export async function lasSnapshot(db: Db, studentId: string, karta: string): Promise<Snapshot | null> {
  const [studenter, faltRader, svarRader] = await Promise.all([db.read("Studenter"), db.read("Fält"), db.read("Svar")]);
  const s = studenter.find((r) => r["student_id"] === studentId);
  if (!s) return null;
  const mina = svarRader.filter((r) => r["student_id"] === studentId && r["Dold"] !== "ja" && r["Text"]?.trim());
  const texter = (id: string) => mina.filter((r) => r["fält_id"] === id).map((r) => r["Text"].trim());
  const faltAv = (r: Row): Falt => ({ id: r["fält_id"], nr: r["Nr"], namn: r["Namn"], fraga: r["Fråga"], svar: texter(r["fält_id"]) });
  const alla = faltRader.filter((r) => r["fält_id"] && r["canvas_id"]);

  const brief = alla
    .filter((r) => r["canvas_id"] === BRIEF)
    .sort(nrOrdning)
    .map((r) => {
      const f = faltAv(r);
      f.valfri = VALFRIA.has(f.id);
      if (!f.svar.length) {
        for (const k of RESERV[f.id] ?? []) {
          const t = texter(k);
          if (t.length) {
            f.reserv = t;
            break;
          }
        }
      }
      return f;
    });
  const krav = brief.filter((f) => !f.valfri);

  const namnPa = canvasNamn(karta);
  const ordning: string[] = [];
  for (const r of alla) if (r["canvas_id"] !== BRIEF && !ordning.includes(r["canvas_id"])) ordning.push(r["canvas_id"]);
  const canvasar = ordning
    .map((id) => ({
      id,
      namn: namnPa[id] ?? id,
      falt: alla.filter((r) => r["canvas_id"] === id).sort(nrOrdning).map(faltAv).filter((f) => f.svar.length),
    }))
    .filter((c) => c.falt.length);

  return {
    namn: (s["Namn"] || studentId).trim(),
    tid: stamp(),
    brief,
    briefKlara: krav.filter((f) => f.svar.length).length,
    briefKrav: krav.length,
    canvasar,
  };
}

export function snapshotMarkdown(s: Snapshot): string {
  const ut: string[] = [`# ${s.namn} · You`, "", `Snapshot ur databasen ${s.tid}. Kursen You, Berghs.`, ""];
  ut.push(`## Kreativ brief`, "", `${s.briefKlara} av ${s.briefKrav} fält ifyllda.`, "");
  const mening = s.brief.find((f) => f.id === "projekt.brief.en-mening");
  if (mening?.svar.length) ut.push(`> ${mening.svar.join(" ")}`, "");
  for (const [rad, info] of Object.entries(RADER)) {
    const falt = s.brief.filter((f) => f.nr.startsWith(rad));
    if (!falt.length) continue;
    ut.push(`### ${info.namn}`, "");
    for (const f of falt) {
      ut.push(`**${f.namn}**`);
      if (f.svar.length) ut.push(...f.svar.map((t) => `- ${t}`));
      else if (f.reserv) ut.push(`_Inte bekräftat i briefen än. Från kursen:_`, ...f.reserv.map((t) => `- ${t}`));
      else ut.push(f.valfri ? "_Ingen idé än._" : "_Inte ifyllt än._");
      ut.push("");
    }
  }
  if (s.canvasar.length) ut.push(`## Från kursen`, "");
  for (const c of s.canvasar) {
    ut.push(`### ${c.namn}`, "");
    for (const f of c.falt) ut.push(`**${f.namn}**`, ...f.svar.map((t) => `- ${t}`), "");
  }
  return ut.join("\n").trimEnd() + "\n";
}

const CSS = `main{max-width:760px}.huvud{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
.status{font-size:14px;padding:4px 12px;border-radius:999px;background:#eee3c6}.status.klar{background:#cdebd3}
.mening{font-size:22px;line-height:1.4;font-weight:600;margin:16px 0 8px;padding:16px 20px;background:#fff;border-left:5px solid #f2c14e;border-radius:4px}
h2{font-size:26px;margin:40px 0 4px}h3{font-size:19px;margin:24px 0 8px}
.falt{background:#fff;border-radius:12px;padding:14px 18px;margin:0 0 10px;box-shadow:0 1px 2px #0001;break-inside:avoid}
.falt h4{margin:0;font-size:16px}.falt .fr{margin:2px 0 8px;color:#777;font-size:14px}.falt ul{margin:0;padding-left:20px}
.tom{color:#999;font-style:italic;margin:0}.reserv{color:#8a6d1a;font-size:14px;margin:0 0 4px}
.verktyg{display:flex;gap:10px;margin:8px 0 0;flex-wrap:wrap}
@media print{body{background:#fff}.noprint{display:none}.falt{box-shadow:none;border:1px solid #ddd}main{padding:0}}`;

function kort(f: Falt): string {
  let inne: string;
  if (f.svar.length) inne = `<ul>${f.svar.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  else if (f.reserv)
    inne = `<p class="reserv">Inte bekräftat i briefen än. Från kursen:</p><ul>${f.reserv.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  else inne = `<p class="tom">${f.valfri ? "Ingen idé än." : "Inte ifyllt än."}</p>`;
  return `<div class="falt"><h4>${esc(f.namn)}</h4><p class="fr">${esc(f.fraga)}</p>${inne}</div>`;
}

export function snapshotSida(s: Snapshot, tillbaka: string): string {
  const klar = s.briefKlara === s.briefKrav;
  const mening = s.brief.find((f) => f.id === "projekt.brief.en-mening");
  const brief = Object.entries(RADER)
    .map(([rad, info]) => {
      const falt = s.brief.filter((f) => f.nr.startsWith(rad));
      return falt.length ? `<h3>${esc(info.namn)}</h3><p class="liten">${esc(info.om)}</p>${falt.map(kort).join("")}` : "";
    })
    .join("");
  const kurs = s.canvasar.map((c) => `<h3>${esc(c.namn)}</h3>${c.falt.map(kort).join("")}`).join("");
  return sida(
    `${s.namn} · export`,
    `<style>${CSS}</style><p class="liten noprint"><a href="${esc(tillbaka)}">← Tillbaka</a></p>
<h1>${esc(s.namn)}</h1>
<p class="lead">Snapshot ur databasen ${esc(s.tid)}. Allt du och Claude har skrivit, med briefen först. Använd den som underlag för en presentation.</p>
<div class="verktyg noprint"><button class="knapp" onclick="print()">Skriv ut eller spara som PDF</button>
<a class="knapp ljus" href="?format=md">Ladda ner som Markdown</a></div>
<div class="huvud"><h2>Kreativ brief</h2><span class="status${klar ? " klar" : ""}">${s.briefKlara} av ${s.briefKrav} fält${klar ? " ✓" : ""}</span></div>
${mening?.svar.length ? `<div class="mening">${esc(mening.svar.join(" "))}</div>` : ""}
${brief}
${kurs ? `<h2>Från kursen</h2>${kurs}` : ""}`,
  );
}

export function filnamn(studentId: string, tid: string): string {
  return `you-${studentId}-${tid.slice(0, 10)}.md`;
}
