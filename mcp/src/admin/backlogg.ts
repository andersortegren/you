// Backloggen i lärarvyn: gemensam att-göra-lista för Anders och Erik, i fliken Backlogg i databasen.
// Kolumner: id, Text, Grupp, Status (öppen/klar), Skapad, Av, Klar, Klar av.
// Lägga till och bocka av görs på sidan; ändra text, grupp eller ordning görs i arket. Inget raderas.

import { stamp, nextId } from "../server.ts";
import { lasValfri, type Db } from "../sheets.ts";
import { esc } from "../test/sidor.ts";
import { sida } from "./sidor.ts";

export const BACKLOGG = "Backlogg";
export const KOLUMNER = ["id", "Text", "Grupp", "Status", "Skapad", "Av", "Klar", "Klar av"];
const STANDARDGRUPP = "Att göra";

export interface Punkt {
  id: string;
  text: string;
  grupp: string;
  klar: boolean;
  skapad: string;
  av: string;
  klarTid: string;
  klarAv: string;
  rad: number;
}

export async function lasBacklogg(db: Db): Promise<{ finns: boolean; punkter: Punkt[] }> {
  let finns = true;
  const rader = await db.read(BACKLOGG).catch(() => ((finns = false), []));
  const punkter = rader
    .filter((r) => r["id"] && r["Text"])
    .map((r) => ({
      id: r["id"],
      text: r["Text"],
      grupp: r["Grupp"] || STANDARDGRUPP,
      klar: r["Status"] === "klar",
      skapad: r["Skapad"],
      av: r["Av"],
      klarTid: r["Klar"],
      klarAv: r["Klar av"],
      rad: Number(r._rad),
    }));
  return { finns, punkter };
}

/** Hanterar formulären på sidan. Returnerar ett meddelande att visa, eller ett fel. */
export async function andraBacklogg(db: Db, f: FormData, vem: string, nu = new Date()): Promise<{ ok?: string; fel?: string }> {
  const gor = String(f.get("gor") ?? "");
  if (gor === "ny") {
    const text = String(f.get("text") ?? "").trim().slice(0, 500);
    const grupp = String(f.get("grupp") ?? "").trim().slice(0, 60) || STANDARDGRUPP;
    if (!text) return { fel: "Skriv något först." };
    const rader = await lasValfri(db, BACKLOGG);
    const id = nextId(rader, "id", "B")();
    await db.append(BACKLOGG, { id, Text: text, Grupp: grupp, Status: "öppen", Skapad: stamp(nu), Av: vem });
    return { ok: `Lade till ${id}.` };
  }
  if (gor === "klar" || gor === "oppna") {
    const id = String(f.get("id") ?? "");
    const p = (await lasBacklogg(db)).punkter.find((x) => x.id === id);
    if (!p) return { fel: `Hittar inte ${id}.` };
    if (gor === "klar") await db.update(BACKLOGG, p.rad, { Status: "klar", Klar: stamp(nu), "Klar av": vem });
    else await db.update(BACKLOGG, p.rad, { Status: "öppen", Klar: "", "Klar av": "" });
    return { ok: gor === "klar" ? `${id} bockad.` : `${id} öppen igen.` };
  }
  return { fel: "Okänd åtgärd." };
}

const vemKort = (e: string) => e.split("@")[0];

export function backloggSida(o: {
  bas: string; finns: boolean; punkter: Punkt[]; sheetUrl: string; meddelande?: { ok?: string; fel?: string };
}): string {
  const { bas, finns, punkter, sheetUrl, meddelande } = o;
  const oppna = punkter.filter((p) => !p.klar);
  const klara = punkter.filter((p) => p.klar).sort((a, b) => (a.klarTid < b.klarTid ? 1 : -1));
  // Grupperna i den ordning de först förekommer i arket, så ordningen styrs där.
  const grupper = [...new Set(oppna.map((p) => p.grupp))];
  const allaGrupper = [...new Set(punkter.map((p) => p.grupp))];
  const knapp = (p: Punkt, gor: "klar" | "oppna") =>
    `<form method="post" action="${bas}/backlogg" style="display:inline"><input type="hidden" name="gor" value="${gor}"><input type="hidden" name="id" value="${esc(p.id)}">` +
    `<button class="bock${gor === "oppna" ? " gjord" : ""}" title="${gor === "klar" ? "Bocka av" : "Öppna igen"}">${gor === "klar" ? "" : "✓"}</button></form>`;
  const rad = (p: Punkt) =>
    `<li>${knapp(p, p.klar ? "oppna" : "klar")}<span${p.klar ? ' class="dolt"' : ""}>${esc(p.text)}</span>` +
    `<span class="meta">${esc(p.id)}${p.av ? " · " + esc(vemKort(p.av)) : ""}${p.klar ? ` · klar ${esc(p.klarTid.slice(0, 10))}${p.klarAv ? " av " + esc(vemKort(p.klarAv)) : ""}` : ""}</span></li>`;

  const kropp = `<style>ul.bl{list-style:none;margin:0;padding:0}ul.bl li{display:flex;gap:10px;align-items:baseline;padding:7px 0;border-top:1px solid #f1ead6}ul.bl li:first-child{border-top:0}
button.bock{width:20px;height:20px;flex:none;border:2px solid #1e1e1e;border-radius:5px;background:#fff;cursor:pointer;font-size:12px;line-height:1;padding:0;position:relative;top:3px}
button.bock:hover{background:#f2c14e}button.bock.gjord{background:#bfe5c8;border-color:#14532d;color:#14532d}
form.ny{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 20px}form.ny input{font:inherit;padding:7px 12px;border:1px solid #d9d2c0;border-radius:999px}form.ny input[name=text]{flex:1;min-width:260px}</style>
<h1>Backlogg</h1><p class="lead">Det som ska göras med kursen och verktyget, för Anders och Erik. Bocka av här. Ändra text, grupp eller ordning i fliken Backlogg i <a href="${esc(sheetUrl)}" target="_blank" rel="noopener">databasen</a>.</p>
${meddelande?.ok ? `<div class="ok-ruta" style="margin:0 0 14px">${esc(meddelande.ok)}</div>` : ""}${meddelande?.fel ? `<div class="felruta">${esc(meddelande.fel)}</div>` : ""}
${finns ? `<form class="ny ej-print" method="post" action="${bas}/backlogg"><input type="hidden" name="gor" value="ny">
<input name="text" placeholder="Ny punkt …" required maxlength="500"><input name="grupp" list="grupper" placeholder="Grupp (${STANDARDGRUPP})" maxlength="60">
<datalist id="grupper">${allaGrupper.map((g) => `<option value="${esc(g)}">`).join("")}</datalist><button class="knapp">Lägg till</button></form>`
    : `<div class="felruta">Fliken Backlogg finns inte i databasen än. Skapa den med rubrikerna ${KOLUMNER.join(", ")}.</div>`}
<div class="kpi"><div><b>${oppna.length}</b><span>öppna</span></div><div><b>${klara.length}</b><span>klara</span></div></div>
${grupper.map((g) => `<h2>${esc(g)}</h2><div class="ruta"><ul class="bl">${oppna.filter((p) => p.grupp === g).map(rad).join("")}</ul></div>`).join("")}
${finns && !oppna.length ? `<div class="ruta saknas">Inget öppet. Snyggt.</div>` : ""}
${klara.length ? `<details class="canvas" style="margin-top:28px"><summary><b>Klart (${klara.length})</b></summary><div class="inne"><ul class="bl">${klara.map(rad).join("")}</ul></div></details>` : ""}`;
  return sida("Backlogg", bas, "backlogg", kropp);
}
