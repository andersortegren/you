// Startsidans dashboard: var studenten står i kursen och de två vägarna framåt (AI-samtal och FigJam).
// Visas på /hem/<student>/<nyckel> (med Kom igång och MCP-länken) och på /test/<student>/<nyckel> (utan).
// Läget räknas som i lärarvyn (src/admin/data.ts): tom, påbörjad eller klar, där klar alltid är studentens eget beslut.

import { bygg, lage, type CanvasLage, type StudentLage } from "./admin/data.ts";
import { lasValfri, type Db } from "./sheets.ts";
import { esc } from "./test/sidor.ts";

const MODUL: Record<string, string> = { start: "Start", who: "Who", what: "What", how: "How", projekt: "Projekt" };

export async function lasLage(db: Db, studentId: string): Promise<StudentLage | null> {
  const [st, ca, fa, sv, le, klart] = await Promise.all([
    db.read("Studenter"),
    lasValfri(db, "Canvasar"),
    lasValfri(db, "Fält"),
    db.read("Svar"),
    lasValfri(db, "Ledtrådar"),
    lasValfri(db, "Klart"),
  ]);
  const d = bygg(st, ca, fa, sv, le, { klart });
  const s = d.studenter.find((x) => x.id === studentId);
  return s ? lage(d, s) : null;
}

const NIVA_TEXT = { tom: "Inte påbörjad", påbörjad: "Påbörjad", klar: "Klar ✓" } as const;

function stapel(del: number, av: number): string {
  const p = av ? Math.round((100 * del) / av) : 0;
  return `<span class="stapel" title="${del} av ${av} fält"><span style="width:${p}%"></span></span>`;
}

function rad(c: CanvasLage): string {
  const n = c.canvas.falt.length;
  const led = c.oppnaLedtradar
    ? ` · <span class="led" title="Ledtrådar som din AI har fångat till den här delen">◆ ${c.oppnaLedtradar} ${c.oppnaLedtradar === 1 ? "ledtråd" : "ledtrådar"}</span>`
    : "";
  const bonus = c.canvas.status === "bonus" ? ` <span class="liten">(bonus)</span>` : "";
  return `<div class="del ${c.niva}" title="${esc(c.kommentar)}"><div class="namn">${esc(c.canvas.namn)}${bonus}</div>
${stapel(c.tackta, n)}<div class="liten">${c.antal} svar i ${c.tackta} av ${n} fält${led}</div><span class="niva ${c.niva}">${NIVA_TEXT[c.niva]}</span></div>`;
}

export const DASH_CSS = `
.vagar{display:grid;grid-template-columns:1fr 1fr;gap:12px}.vagar .kort{margin:0;display:flex;flex-direction:column}.vagar .kort p{flex:1}
@media (max-width:600px){.vagar{grid-template-columns:1fr}}
.mal{border:2px solid #1e1e1e}.mal .tal{font-size:28px;font-weight:700}
.stapel{display:block;height:6px;background:#eee3c6;border-radius:3px;overflow:hidden;margin:6px 0 4px}.stapel span{display:block;height:100%;background:#f2c14e}
.klar .stapel span{background:#5fb67a}
.modul{font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#888;margin:18px 0 6px}
.del{display:grid;grid-template-columns:1fr auto;column-gap:12px;background:#fff;border-radius:10px;padding:10px 14px;margin:0 0 6px;box-shadow:0 1px 2px #0001}
.del .namn{font-weight:600}.del .stapel,.del .liten{grid-column:1}.del .niva{grid-column:2;grid-row:1/4;align-self:center}
.niva{font-size:13px;font-weight:600;padding:3px 10px;border-radius:999px;white-space:nowrap}
.niva.tom{background:#f3efe4;color:#999}.niva.påbörjad{background:#f9e3b4;color:#7a5200}.niva.klar{background:#bfe5c8;color:#14532d}
.del.tom .namn{color:#888}.led{color:#a05a00}`;

/** "Ta dig framåt": de två sätten att arbeta. figjam är tom om studenten inte har sparat sin länk. */
export function vagar(figjam: string, saknas = "Din FigJam visas här när du har sparat länken (Kom igång, steg 1)."): string {
  const fj = figjam
    ? `<p><a class="knapp ljus" href="${esc(figjam)}" target="_blank" rel="noopener">Öppna min FigJam</a></p>`
    : `<p class="liten">${esc(saknas)}</p>`;
  return `<h2>Ta dig framåt</h2>
<div class="vagar">
<div class="kort"><div class="q">Prata med din AI</div>
<p>Öppna en chatt i ditt You-projekt och skriv <b>Starta You</b>. Din AI ser samma läge som du ser här och föreslår var ni fortsätter.</p>
<p><a class="knapp ljus" href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a> <a class="knapp ljus" href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT</a></p></div>
<div class="kort"><div class="q">Arbeta på din FigJam</div>
<p>Skriv lappar för hand, flytta och sortera. Be sedan din AI att <b>läsa in mina lappar</b>, så hamnar de i databasen.</p>
<div id="minFigjam">${fj}</div></div>
</div>`;
}

/** "Där du står": briefen som mål överst, sedan alla delar per modul. */
export function framsteg(l: StudentLage): string {
  const brief = l.canvasar.find((c) => c.canvas.id === "projekt.brief");
  const ovriga = l.canvasar.filter((c) => c.canvas.id !== "projekt.brief");
  const klara = ovriga.filter((c) => c.niva === "klar").length;
  const igang = ovriga.filter((c) => c.niva !== "tom").length;
  const oppna = l.ledtradar.filter((x) => x.status === "förslag").length;
  const mal = brief
    ? `<div class="kort mal ${brief.niva}"><div class="q">Målet: din kreativa brief</div>
<div><span class="tal">${brief.tackta}</span> av ${brief.canvas.falt.length} punkter har något svar${brief.niva === "klar" ? ", och du har sagt att den är klar ✓" : ""}.</div>
${stapel(brief.tackta, brief.canvas.falt.length)}
<p class="liten">Allt du gör i delarna nedanför matar briefen. Den lämnar du till läraren som tar emot ditt projekt.</p></div>`
    : "";
  const moduler = [...new Set(ovriga.map((c) => c.canvas.modul))];
  const lista = moduler
    .map((m) => `<div class="modul">${esc(MODUL[m] ?? m)}</div>${ovriga.filter((c) => c.canvas.modul === m).map(rad).join("")}`)
    .join("");
  return `<h2>Där du står</h2>
<p class="liten">${l.svar.length} svar i databasen · ${igang} av ${ovriga.length} delar påbörjade · ${klara} klara${oppna ? ` · ${oppna} ${oppna === 1 ? "ledtråd väntar" : "ledtrådar väntar"}` : ""}.
Det är du som avgör när en del är klar, ett enda bra svar kan räcka. Säg <b>den här delen är klar</b> till din AI.</p>
${mal}${lista}`;
}
