// HTML för lärarvyn. Server-renderat, ingen inloggning utöver hemligheten i adressen, bara läsning.

import { esc } from "../test/sidor.ts";
import { mdTillHtml } from "./md.ts";
import type { Avvikelse, Canvas, Data, Handelse, Niva, StudentLage, Synpunkt } from "./data.ts";

export interface Lankar {
  mcp: string;
  hem: string; // startsidan, det enda personen behöver få
  test: string;
  andra: string;
  export: string; // studentens export (src/export.ts), briefen först
}

const CSS = `
*{box-sizing:border-box}body{margin:0;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e1e1e;background:#fbf7ec}
a{color:inherit}header{position:sticky;top:0;z-index:5;background:#1e1e1e;color:#fff}
header .in{max-width:1400px;margin:0 auto;padding:10px 20px;display:flex;gap:22px;align-items:center;flex-wrap:wrap}
header b{font-size:17px;letter-spacing:.02em}header nav{display:flex;gap:4px;flex-wrap:wrap}
header nav a{text-decoration:none;padding:6px 12px;border-radius:999px;color:#ddd}header nav a.akt,header nav a:hover{background:#f2c14e;color:#1e1e1e}
main{max-width:1400px;margin:0 auto;padding:24px 20px 80px}h1{font-size:28px;margin:0 0 4px}h2{font-size:19px;margin:32px 0 10px}
h3{font-size:16px;margin:18px 0 6px}.lead{color:#555;margin:0 0 20px}.liten{font-size:13px;color:#666}
.kpi{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 20px}.kpi div{background:#fff;border-radius:12px;padding:12px 16px;min-width:150px;box-shadow:0 1px 2px #0001}
.kpi b{display:block;font-size:26px;line-height:1.1}.kpi span{font-size:13px;color:#666}
.ruta{background:#fff;border-radius:12px;padding:16px 18px;margin:0 0 12px;box-shadow:0 1px 2px #0001}
table{border-collapse:collapse;background:#fff;border-radius:12px;box-shadow:0 1px 2px #0001;width:100%}
th,td{padding:7px 9px;border-bottom:1px solid #eee3c6;text-align:left;vertical-align:middle}
th{background:#f6efdc;font-size:12px;font-weight:600;white-space:nowrap;position:sticky;top:var(--hh,52px);z-index:2}
th[data-sort]{cursor:pointer}th[data-sort]:hover{background:#efe4c4}tr.dold{display:none}
.skrolla{overflow-x:auto;border-radius:12px}.skrolla th{top:0}
.skrolla th:first-child,.skrolla td:first-child{position:sticky;left:0;z-index:1;background:#fff;box-shadow:1px 0 0 #eee3c6}.skrolla th:first-child{z-index:3;background:#f6efdc}
body.fast{height:100vh;display:flex;flex-direction:column;overflow:hidden}body.fast header{flex:none}
body.fast main{flex:1;min-height:0;width:100%;display:flex;flex-direction:column;padding-bottom:16px}
body.fast .skrolla{flex:1;min-height:0;overflow:auto;background:#fff;box-shadow:0 1px 2px #0001}body.fast .skrolla table{box-shadow:none;border-radius:0}
@media(max-height:620px){body.fast{height:auto;overflow:visible}body.fast .skrolla{overflow-x:auto}}td.n{text-align:center;padding:4px}
.cell{display:inline-block;min-width:34px;padding:3px 6px;border-radius:6px;font-size:13px;font-weight:600;text-align:center}
.tom{background:#f3efe4;color:#bbb}.påbörjad{background:#f9e3b4;color:#7a5200}.klar{background:#bfe5c8;color:#14532d}
.tag.fel{background:#f8d0cc;color:#8a1c12}.tag.ny{background:#fde9b0;color:#6b4e00}.dolt{color:#999;text-decoration:line-through}
form.login{max-width:380px;margin:60px auto;background:#fff;border-radius:12px;padding:24px;box-shadow:0 1px 2px #0001}
form.login input{display:block;width:100%;font:inherit;padding:9px 12px;border:1px solid #d9d2c0;border-radius:8px;margin:4px 0 14px}.felruta{background:#f8d0cc;border-radius:8px;padding:8px 12px;margin:0 0 12px}
th .modul{display:block;font-size:10px;font-weight:400;color:#998;text-transform:uppercase;letter-spacing:.05em}
.pil{font-size:11px;color:#a05a00;display:block}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px;align-items:center}
.chip{display:inline-block;padding:4px 11px;border-radius:999px;background:#fff;border:1px solid #d9d2c0;font-size:13px;cursor:pointer;text-decoration:none}
.chip.akt{background:#1e1e1e;color:#fff;border-color:#1e1e1e}input[type=search]{font:inherit;padding:6px 12px;border:1px solid #d9d2c0;border-radius:999px;min-width:220px}
.knapp{display:inline-block;padding:7px 14px;border-radius:999px;border:1px solid #1e1e1e;background:#1e1e1e;color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-decoration:none}
.knapp.ljus{background:#fff;color:#1e1e1e}.knapp.ok{background:#cdebd3;border-color:#cdebd3;color:#1e1e1e}
.tag{display:inline-block;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:600;background:#eee;color:#444;vertical-align:middle}
.tag.claude{background:#f3dccb;color:#7a3a12}.tag.chatgpt{background:#d5eee4;color:#0f5132}.tag.test{background:#e5dcf5;color:#4b2a85}.tag.andra{background:#f7d9e6;color:#7a1f48}.tag.figjam{background:#fde9b0;color:#6b4e00}
.tag.förslag{background:#e9dcfb;color:#4b2a85}.tag.bekräftad{background:#bfe5c8;color:#14532d}.tag.avfärdad{background:#eee;color:#777;text-decoration:line-through}
.stapel{display:flex;gap:3px;flex-wrap:wrap}.stapel a{text-decoration:none}
details.canvas{background:#fff;border-radius:12px;margin:0 0 10px;box-shadow:0 1px 2px #0001}
details.canvas>summary{padding:12px 16px;cursor:pointer;display:flex;gap:10px;align-items:center;list-style:none}
details.canvas>summary::-webkit-details-marker{display:none}details.canvas>summary::before{content:"▸";color:#999}details.canvas[open]>summary::before{content:"▾"}
details.canvas .inne{padding:0 16px 14px}.falt{border-top:1px solid #f1ead6;padding:10px 0}.falt:first-child{border-top:0}
.falt .namn{font-weight:600}.falt .fraga{font-size:13px;color:#777}.falt ul{margin:6px 0 0;padding-left:18px}.falt li{margin:3px 0}
.meta{font-size:11px;color:#999;margin-left:6px;white-space:nowrap}.saknas{color:#bbb;font-size:13px;font-style:italic}
.grid2{display:grid;grid-template-columns:2fr 1fr;gap:20px}@media(max-width:900px){.grid2{grid-template-columns:1fr}}
.stick{position:sticky;top:64px}.lt{border-left:3px solid #b39ddb;padding:6px 10px;margin:0 0 8px;background:#faf7ff;border-radius:0 6px 6px 0;font-size:14px}
.bar{height:8px;background:#f3efe4;border-radius:4px;overflow:hidden;min-width:80px}.bar div{height:100%;background:#f2c14e}
.legend{display:flex;gap:10px;align-items:center;font-size:12px;color:#666;margin:8px 0 16px;flex-wrap:wrap}
.karta{display:grid;grid-template-columns:260px 1fr;gap:28px}@media(max-width:900px){.karta{grid-template-columns:1fr}.karta nav{display:none}}
.karta nav{position:sticky;top:64px;max-height:calc(100vh - 80px);overflow:auto;font-size:13px}.karta nav a{display:block;text-decoration:none;padding:3px 8px;border-radius:6px}
.karta nav a:hover{background:#f6efdc}.karta nav a.n3{padding-left:20px;color:#555}
.mdtext{background:#fff;border-radius:12px;padding:8px 28px 28px;box-shadow:0 1px 2px #0001;max-width:860px;line-height:1.55}
.mdtext h2{font-size:24px;margin:28px 0 8px}.mdtext h3{font-size:20px;margin:30px 0 8px;padding-top:12px;border-top:2px solid #f2c14e}
.mdtext h4{font-size:17px;margin:26px 0 6px;padding:8px 12px;background:#f6efdc;border-radius:8px;scroll-margin-top:60px}.mdtext h3{scroll-margin-top:60px}
.mdtext table{box-shadow:none;border:1px solid #eee3c6;margin:10px 0}.mdtext td,.mdtext th{font-size:14px;position:static}.mdtext li{margin:4px 0}
.mdtext code{background:#f6efdc;padding:1px 5px;border-radius:4px;font-size:13px}.mdtext pre{background:#f6efdc;padding:12px;border-radius:8px;overflow:auto;font-size:13px}
.mdtext blockquote{margin:10px 0;padding:8px 14px;border-left:4px solid #f2c14e;background:#fbf7ec}.mdtext hr{border:0;border-top:1px solid #eee3c6;margin:20px 0}
dl.front{display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;font-size:13px;color:#555;background:#fbf7ec;padding:12px 16px;border-radius:8px;margin:20px 0 0}dl.front dt{font-weight:600}dl.front dd{margin:0}
.ok-ruta{background:#cdebd3;border-radius:12px;padding:14px 18px}
@media print{header,.ej-print{display:none!important}body{background:#fff}main{padding:0}.ruta,details.canvas,table{box-shadow:none}}`;

const JS = `
document.documentElement.style.setProperty("--hh",document.querySelector("header").offsetHeight+"px");
document.addEventListener("click",async e=>{const b=e.target.closest("[data-kopiera]");if(!b)return;e.preventDefault();
const t=b.dataset.kopiera.startsWith("#")?document.querySelector(b.dataset.kopiera).value:b.dataset.kopiera;
await navigator.clipboard.writeText(t);const o=b.textContent;b.textContent="Kopierat";b.classList.add("ok");setTimeout(()=>{b.textContent=o;b.classList.remove("ok")},1500)});
document.querySelectorAll("table[data-sortera]").forEach(t=>{t.querySelectorAll("th[data-sort]").forEach((th,i)=>th.addEventListener("click",()=>{
const kol=[...th.parentNode.children].indexOf(th),tb=t.tBodies[0],rows=[...tb.rows],up=th.dataset.dir!=="1";th.dataset.dir=up?"1":"0";
const v=r=>{const c=r.cells[kol];return c?.dataset.v??c?.textContent.trim()??""};
rows.sort((a,b)=>{const x=v(a),y=v(b),nx=parseFloat(x),ny=parseFloat(y);const r=!isNaN(nx)&&!isNaN(ny)?nx-ny:x.localeCompare(y,"sv");return up?-r:r});
rows.forEach(r=>tb.append(r))}))});
const filtrera=()=>{const g=document.querySelector(".chip.akt[data-grupp]")?.dataset.grupp??"",q=(document.querySelector("#sok")?.value??"").toLowerCase();
document.querySelectorAll("tr[data-grupp]").forEach(r=>r.classList.toggle("dold",!!(g&&r.dataset.grupp!==g)||!!(q&&!r.dataset.sok.includes(q))))};
document.querySelectorAll(".chip[data-grupp]").forEach(c=>c.addEventListener("click",()=>{document.querySelectorAll(".chip[data-grupp]").forEach(x=>x.classList.remove("akt"));c.classList.add("akt");filtrera()}));
document.querySelector("#sok")?.addEventListener("input",filtrera);
const visa=()=>{const d=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));if(d&&d.tagName==="DETAILS"){d.open=true;d.scrollIntoView()}};addEventListener("hashchange",visa);visa();`;

type Flik = "oversikt" | "aktivitet" | "kurs" | "karta" | "synk" | "lankar" | "synpunkter" | "backup" | "backlogg" | "";

// Lärarvyn visar "Logga ut" när man är inloggad (bas = /larare), inte på den gamla hemliga länken.
export function sida(titel: string, bas: string, flik: Flik, kropp: string, fast = false): string {
  const l = (f: Flik, href: string, namn: string) => `<a href="${bas}${href}"${f === flik ? ' class="akt"' : ""}>${namn}</a>`;
  const ut = bas === "/larare" ? `<a href="/larare/logga-ut" style="margin-left:auto;color:#aaa;font-size:13px">Logga ut</a>` : "";
  return `<!DOCTYPE html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(titel)} · You lärare</title><style>${CSS}</style></head><body${fast ? ' class="fast"' : ""}>
<header><div class="in"><b>You · lärare</b><nav>${l("oversikt", "", "Översikt")}${l("aktivitet", "/aktivitet", "Aktivitet")}${l("kurs", "/kurs", "Kursen")}${l("karta", "/karta", "Kurskartan")}${l("synpunkter", "/synpunkter", "Synpunkter")}${l("backlogg", "/backlogg", "Backlogg")}${l("synk", "/synk", "Synk")}${l("backup", "/backup", "Backup")}${l("lankar", "/lankar", "Länkar")}</nav>${ut}</div></header>
<main>${kropp}</main><script>${JS}</script></body></html>`;
}

const kort = (c: Canvas) => c.namn.replace(/ Canvas$/, "").replace(/^Kravspec · .*/, "Brief").replace(/ to Berghs$/, "").replace(/ i peer groups$/, "");
const MODUL: Record<string, string> = { start: "Start", who: "Who", what: "What", how: "How", projekt: "Projekt" };
const kallTag = (k: string) => `<span class="tag ${esc(k)}">${esc(k || "okänd")}</span>`;
const datum = (t: string) => t.slice(0, 16);
const NIVA_ORDNING: Record<Niva, number> = { tom: 0, påbörjad: 1, klar: 2 };

function sedan(t: string, nu: Date): string {
  if (!t) return "aldrig";
  const d = new Date(t.replace(" ", "T") + ":00+01:00");
  const dagar = Math.floor((nu.getTime() - d.getTime()) / 86400000);
  if (isNaN(dagar)) return t;
  if (dagar <= 0) return "i dag";
  if (dagar === 1) return "i går";
  return `${dagar} dagar sedan`;
}

function legend(): string {
  return `<div class="legend"><span class="cell tom">0</span> inga svar <span class="cell påbörjad">4</span> påbörjad <span class="cell klar">✓ 2</span> klar enligt studenten själv
· siffran är antal svar, inte kvalitet · <span class="pil" style="display:inline">◆2</span> öppna ledtrådar till canvasen</div>`;
}

// ---------- Översikt ----------

export function oversikt(o: { bas: string; data: Data; lagen: StudentLage[]; nu: Date }): string {
  const { bas, data, lagen, nu } = o;
  const vecka = new Date(nu.getTime() - 7 * 86400000);
  const aktiva = lagen.filter((l) => l.senast && new Date(l.senast.replace(" ", "T") + ":00+01:00") >= vecka).length;
  const oppna = data.ledtradar.filter((l) => l.status === "förslag").length;
  const briefs = lagen.filter((l) => l.brief.fyllda > 0).length;
  const briefKlara = lagen.filter((l) => l.brief.klar).length;
  const nyaSynpunkter = data.synpunkter.filter((x) => x.status === "ny").length;
  const grupper = [...new Set(data.studenter.map((s) => s.grupp).filter(Boolean))];

  const thRad = `<tr><th data-sort>Student</th><th data-sort>Senast</th>${data.canvasar
    .map((c) => `<th data-sort title="${esc(c.namn)} (${c.falt.length} fält)" style="text-align:center"><span class="modul">${esc(MODUL[c.modul] ?? c.modul)}</span>${esc(kort(c))}</th>`)
    .join("")}<th data-sort>Tester</th><th data-sort title="Öppna ledtrådar">Ledtr.</th><th data-sort>Svar</th></tr>`;

  const rader = lagen
    .map((l) => {
      const s = l.student;
      const celler = l.canvasar
        .map(
          (c) => `<td class="n" data-v="${NIVA_ORDNING[c.niva] * 1000 + c.antal}" title="${esc(c.canvas.namn)}: ${c.antal} svar i ${c.tackta} av ${c.canvas.falt.length} fält, ${c.niva}${c.kommentar ? ": " + esc(c.kommentar) : ""}">
<a href="${bas}/student/${esc(s.id)}${c.canvas.id === "projekt.brief" ? `/brief" target="_blank` : `#${esc(c.canvas.id)}`}" style="text-decoration:none"><span class="cell ${c.niva}">${c.niva === "klar" ? "✓ " : ""}${c.antal}</span>${c.oppnaLedtradar ? `<span class="pil">◆${c.oppnaLedtradar}</span>` : ""}</a></td>`,
        )
        .join("");
      const t = l.tester;
      const testV = +t.bigfive + +t.riasec + +t.varden + Math.min(t.andra, 2);
      const tester = `<td data-v="${testV}" style="white-space:nowrap" title="Big Five, RIASEC, Värdekort, Andras bild (antal personer)">${[
        t.bigfive ? "B5" : "<span style='color:#ccc'>B5</span>",
        t.riasec ? "R" : "<span style='color:#ccc'>R</span>",
        t.varden ? "V" : "<span style='color:#ccc'>V</span>",
        t.andra ? `A${t.andra}` : "<span style='color:#ccc'>A</span>",
      ].join(" ")}</td>`;
      const oppnaS = l.ledtradar.filter((x) => x.status === "förslag").length;
      return `<tr data-grupp="${esc(s.grupp)}" data-sok="${esc((s.namn + " " + s.id).toLowerCase())}">
<td data-v="${esc(s.namn)}"><a href="${bas}/student/${esc(s.id)}"><b>${esc(s.namn)}</b></a><br><span class="liten">${esc(s.id)}${s.grupp ? " · " + esc(s.grupp) : ""}</span></td>
<td data-v="${esc(l.senast)}" class="liten" title="${esc(l.senast)}">${sedan(l.senast, nu)}</td>${celler}${tester}
<td data-v="${oppnaS}" class="n">${oppnaS || ""}</td><td data-v="${l.svar.length}" class="n">${l.svar.length}</td></tr>`;
    })
    .join("");

  return sida(
    "Översikt",
    bas,
    "oversikt",
    `<h1>Översikt</h1><p class="lead">Läget per student och canvas, direkt ur databasen. Klicka på en siffra för att se svaren.</p>
<div class="kpi"><div><b>${data.studenter.length}</b><span>studenter</span></div><div><b>${aktiva}</b><span>aktiva senaste 7 dagarna</span></div>
<div><b>${data.svar.length}</b><span>svar totalt</span></div><div><b>${oppna}</b><span>öppna ledtrådar</span></div><div><b>${briefs}</b><span>har börjat på briefen</span></div><div><b>${briefKlara}</b><span>säger att briefen är klar</span></div>
<div><a href="${bas}/synpunkter" style="text-decoration:none"><b>${nyaSynpunkter}</b><span>nya synpunkter</span></a></div></div>
<div class="chips ej-print"><span class="chip akt" data-grupp="">Alla</span>${grupper.map((g) => `<span class="chip" data-grupp="${esc(g)}">${esc(g)}</span>`).join("")}
<input type="search" id="sok" placeholder="Sök student …"> <a class="chip" href="${bas}?format=csv">Ladda ner CSV</a></div>
${legend()}
<div class="skrolla"><table data-sortera><thead>${thRad}</thead><tbody>${rader}</tbody></table></div>`,
    true,
  );
}

export function oversiktCsv(data: Data, lagen: StudentLage[]): string {
  const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  const head = ["student_id", "Namn", "Grupp", "Senast", "Svar", ...data.canvasar.map((c) => c.id), "Big Five", "RIASEC", "Värdekort", "Andras bild", "Öppna ledtrådar", "Brief fält", "Brief klar"];
  const rows = lagen.map((l) => [
    l.student.id, l.student.namn, l.student.grupp, l.senast, l.svar.length,
    ...l.canvasar.map((c) => `${c.antal} (${c.niva})`),
    l.tester.bigfive ? "ja" : "", l.tester.riasec ? "ja" : "", l.tester.varden ? "ja" : "", l.tester.andra,
    l.ledtradar.filter((x) => x.status === "förslag").length, `${l.brief.fyllda}/${l.brief.av}`, l.brief.klar ? "ja" : "",
  ]);
  return "\uFEFF" + [head, ...rows].map((r) => r.map(q).join(";")).join("\r\n") + "\r\n";
}

// ---------- Student ----------

export function studentSida(o: { bas: string; data: Data; l: StudentLage; lankar: Lankar; nu: Date }): string {
  const { bas, data, l, lankar, nu } = o;
  const s = l.student;
  const faltNamn = (id: string) => {
    const f = data.allaFalt.get(id);
    return f ? `${esc(data.canvasar.find((c) => c.id === f.canvas)?.namn ?? f.canvas)} · ${esc(f.namn)}` : esc(id || "(inget fält)");
  };
  const svarPerFalt = new Map<string, typeof l.svar>();
  for (const r of l.svar) svarPerFalt.set(r.falt, [...(svarPerFalt.get(r.falt) ?? []), r]);
  const ledtradTill = new Map<string, typeof l.ledtradar>();
  for (const x of l.ledtradar) ledtradTill.set(x.till, [...(ledtradTill.get(x.till) ?? []), x]);

  const svarLi = (r: (typeof l.svar)[number]) =>
    `<li>${esc(r.text)} <span class="meta">${kallTag(r.kalla)} ${esc(r.id)} · ${esc(datum(r.skapad))}</span></li>`;

  const canvasar = l.canvasar
    .map((c) => {
      const falt = c.canvas.falt
        .map((f) => {
          const sv = svarPerFalt.get(f.id) ?? [];
          const lt = (ledtradTill.get(f.id) ?? []).filter((x) => x.status === "förslag");
          return `<div class="falt"><span class="namn">${f.nr ? esc(f.nr) + ". " : ""}${esc(f.namn)}</span> <span class="fraga">${esc(f.fraga)}</span>
${sv.length ? `<ul>${sv.map(svarLi).join("")}</ul>` : `<div class="saknas">Inga svar</div>`}
${lt.map((x) => `<div class="lt" style="margin-top:6px">◆ Ledtråd: ${esc(x.text)} <span class="meta">${esc(x.id)}</span></div>`).join("")}</div>`;
        })
        .join("");
      return `<details class="canvas" id="${esc(c.canvas.id)}"><summary><span class="cell ${c.niva}">${c.niva === "klar" ? "✓ " : ""}${c.antal}</span>
<b>${esc(c.canvas.namn)}</b><span class="liten">${c.tackta} av ${c.canvas.falt.length} fält${c.niva === "klar" ? " · klar enligt studenten" : ""}${c.oppnaLedtradar ? ` · ◆${c.oppnaLedtradar} ledtrådar` : ""}</span></summary>
<div class="inne">${c.kommentar ? `<p class="lt" style="border-color:#7bc48b;background:#f1faf3">Klar: ${esc(c.kommentar)}</p>` : ""}<p class="liten" style="margin:0 0 4px"><a href="${bas}/karta#${esc(c.canvas.id)}" target="_blank">Vad kartan säger om ${esc(c.canvas.namn)} (ingångar, kopplingar, tecken på djup)</a></p>${falt}</div></details>`;
    })
    .join("");

  // Svar i fält som inte hör till någon uppföljd canvas (t.ex. ersatta eller felstavade fält).
  const kanda = new Set(data.canvasar.flatMap((c) => c.falt.map((f) => f.id)));
  const ovriga = l.svar.filter((r) => !kanda.has(r.falt));

  const oppna = l.ledtradar.filter((x) => x.status === "förslag");
  const avgjorda = l.ledtradar.filter((x) => x.status !== "förslag");
  const ltRad = (x: (typeof l.ledtradar)[number]) =>
    `<div class="lt"><span class="tag ${esc(x.status)}">${esc(x.status)}</span> → ${faltNamn(x.till)}<br>${esc(x.text)}
<div class="meta" style="margin:2px 0 0">${esc(x.id)}${x.fran ? " · från " + esc(x.fran) : ""}${x.blev ? " · blev " + esc(x.blev) : ""} · ${esc(datum(x.skapad))}</div></div>`;

  const t = l.tester;
  const ja = (b: boolean) => (b ? "✓" : "–");
  const kallor = Object.entries(l.kallor).map(([k, n]) => `${kallTag(k)} ${n}`).join(" ");
  const knapp = (href: string, namn: string) => `<a class="knapp ljus" href="${esc(href)}" target="_blank" rel="noopener">${namn}</a>`;

  return sida(
    s.namn,
    bas,
    "",
    `<p class="liten ej-print"><a href="${bas}">← Översikt</a></p>
<h1>${esc(s.namn)}</h1><p class="lead">${esc(s.id)}${s.grupp ? " · " + esc(s.grupp) : ""}${s.inriktning ? " · " + esc(s.inriktning) : ""} · senast aktiv ${sedan(l.senast, nu)}${l.senast ? ` (${esc(l.senast)})` : ""}</p>
<div class="chips ej-print"><a class="knapp" href="${esc(lankar.export)}" target="_blank" rel="noopener">Export med briefen (${l.brief.fyllda}/${l.brief.av})</a>
<button class="knapp ljus" data-kopiera="${esc(lankar.hem)}">Kopiera startsidan</button>${knapp(lankar.hem, "Startsida")}<button class="knapp ljus" data-kopiera="${esc(lankar.mcp)}">Kopiera MCP-länk</button>${knapp(lankar.test, "Testsida")}
<button class="knapp ljus" data-kopiera="${esc(lankar.andra)}">Kopiera Andras bild-länk</button>${s.figjam ? knapp(s.figjam, "FigJam") : ""}</div>
<div class="grid2"><div>
<div class="kpi"><div><b>${l.svar.length}</b><span>svar</span></div><div><b>${oppna.length}</b><span>öppna ledtrådar</span></div>
<div><b>${ja(t.bigfive)} ${ja(t.riasec)} ${ja(t.varden)}</b><span>Big Five · RIASEC · Värden</span></div><div><b>${t.andra}</b><span>har svarat på Andras bild</span></div></div>
<p class="liten">Källor: ${kallor || "inga svar än"}</p>
${legend()}
<p class="ej-print"><button class="knapp ljus" onclick="const d=[...document.querySelectorAll('details.canvas')],o=!d.every(x=>x.open);d.forEach(x=>x.open=o)">Öppna/stäng alla</button></p>
<div class="stapel ej-print" style="margin:0 0 14px">${l.canvasar.map((c) => `<a href="#${esc(c.canvas.id)}" title="${esc(c.canvas.namn)}"><span class="cell ${c.niva}">${esc(kort(c.canvas))} ${c.antal}</span></a>`).join("")}</div>
${canvasar}
${l.dolda.length ? `<h2>Borttagna svar</h2><p class="liten">Svar som studenten har tagit bort. De finns kvar i databasen (Dold = ja) men syns inte för studenten eller i exporten.</p><div class="ruta"><ul>${l.dolda.map((r) => `<li class="dolt">${esc(r.text)} <span class="meta">${esc(r.falt)} · ${esc(r.id)}</span></li>`).join("")}</ul></div>` : ""}
${l.andringar.length ? `<h2>Rättningar</h2><table><thead><tr><th>Tid</th><th>Id</th><th>Ändring</th><th>Orsak</th></tr></thead><tbody>${l.andringar.map((a) => `<tr><td class="liten" style="white-space:nowrap">${esc(datum(a.tid))}</td><td class="liten">${esc(a.id)}<br>${esc(a.kolumn)}</td><td><span class="dolt">${esc(a.fore)}</span><br>${esc(a.efter)}</td><td class="liten">${esc(a.orsak)} ${kallTag(a.kalla)}</td></tr>`).join("")}</tbody></table>` : ""}
${l.synpunkter.length ? `<h2>Synpunkter</h2>${l.synpunkter.map(synpunktRuta).join("")}` : ""}
${ovriga.length ? `<h2>Övriga svar</h2><p class="liten">Svar i fält som inte följs upp här (ersatta eller okända fält).</p><div class="ruta"><ul>${ovriga.map((r) => `<li>${esc(r.text)} <span class="meta">${esc(r.falt)} · ${kallTag(r.kalla)} ${esc(r.id)}</span></li>`).join("")}</ul></div>` : ""}
</div><div><div class="stick">
<h2 style="margin-top:0">Ledtrådar</h2>
${oppna.length ? oppna.map(ltRad).join("") : `<p class="saknas">Inga öppna ledtrådar.</p>`}
${avgjorda.length ? `<details><summary class="liten" style="cursor:pointer">${avgjorda.length} avgjorda</summary>${avgjorda.map(ltRad).join("")}</details>` : ""}
</div></div></div>`,
  );
}

// ---------- Aktivitet ----------

export function aktivitetSida(o: { bas: string; data: Data; h: Handelse[]; nu: Date }): string {
  const { bas, data, h, nu } = o;
  const namn = new Map(data.studenter.map((s) => [s.id, s.namn]));
  const rader = h
    .map((x) => {
      const f = data.allaFalt.get(x.falt);
      return `<tr><td class="liten" style="white-space:nowrap">${esc(datum(x.tid))}<br>${sedan(x.tid, nu)}</td>
<td><a href="${bas}/student/${esc(x.student)}"><b>${esc(namn.get(x.student) ?? x.student)}</b></a></td>
<td class="liten">${x.typ === "ledtråd" ? "◆ ledtråd till<br>" : x.typ === "rättning" ? "✎ rättning<br>" : x.typ === "synpunkt" ? "✉ synpunkt<br>" : ""}${esc(f ? `${f.canvas} · ${f.namn}` : x.falt)}</td><td>${esc(x.text)}</td><td>${kallTag(x.kalla)}</td></tr>`;
    })
    .join("");
  return sida(
    "Aktivitet",
    bas,
    "aktivitet",
    `<h1>Aktivitet</h1><p class="lead">De senaste ${h.length} raderna som skrivits i databasen, nyast först.</p>
<table><thead><tr><th>Tid</th><th>Student</th><th>Fält</th><th>Text</th><th>Källa</th></tr></thead><tbody>${rader || `<tr><td colspan="5" class="saknas">Inget än.</td></tr>`}</tbody></table>`,
  );
}

// ---------- Kursen ----------

export function kursSida(o: { bas: string; data: Data; lagen: StudentLage[]; kartversion: string }): string {
  const { bas, data, lagen, kartversion } = o;
  const n = lagen.length || 1;
  const block = data.canvasar
    .map((c) => {
      const falt = c.falt
        .map((f) => {
          const med = lagen.filter((l) => l.svar.some((r) => r.falt === f.id)).length;
          const antal = data.svar.filter((r) => r.falt === f.id).length;
          return `<tr><td class="liten">${esc(f.nr)}</td><td><b>${esc(f.namn)}</b><br><span class="liten">${esc(f.id)}</span></td><td class="liten">${esc(f.fraga)}</td>
<td style="width:160px"><div class="bar"><div style="width:${(100 * med) / n}%"></div></div><span class="liten">${med} av ${lagen.length} studenter</span></td><td class="n">${antal}</td></tr>`;
        })
        .join("");
      const nivaer = (["tom", "påbörjad", "klar"] as Niva[])
        .map((v) => `<span class="cell ${v}">${lagen.filter((l) => l.canvasar.find((x) => x.canvas.id === c.id)?.niva === v).length}</span>`)
        .join(" ");
      return `<details class="canvas" id="${esc(c.id)}"><summary><b>${esc(c.namn)}</b><span class="liten">${esc(c.id)} · ${c.falt.length} fält · status ${esc(c.status || "–")}</span>
<a class="liten" href="${bas}/karta#${esc(c.id)}">Läs i kartan</a><span style="margin-left:auto" title="Antal studenter: inga svar, påbörjad, klar enligt studenten">${nivaer}</span></summary>
<div class="inne"><table><thead><tr><th>Nr</th><th>Fält</th><th>Fråga</th><th>Har svar</th><th>Svar</th></tr></thead><tbody>${falt}</tbody></table></div></details>`;
    })
    .join("");
  return sida(
    "Kursen",
    bas,
    "kurs",
    `<h1>Kursen</h1><p class="lead">Canvasar och fält som följs upp, med hur många studenter som har svar i varje fält. Fält där få har svar är kandidater för en lektion eller en tydligare fråga.</p>
<p class="liten">Kurskarta: ${esc(kartversion || "okänd version")} · Canvasar och fält läses från databasens flikar Canvasar och Fält.</p>
<p class="liten" style="margin:0 0 12px">Per canvas: antal studenter med <span class="cell tom">inga svar</span> <span class="cell påbörjad">påbörjad</span> <span class="cell klar">klar enligt sig själva</span></p>
${block}`,
  );
}

// ---------- Kurskartan ----------

export function kartaSida(o: { bas: string; karta: string; version: string }): string {
  const { html, rubriker } = mdTillHtml(o.karta);
  const toc = rubriker
    .filter((r) => r.niva === 2 || r.niva === 3)
    .map((r) => `<a href="#${esc(r.id)}" class="n${r.niva}">${esc(r.niva === 3 && r.text.includes(" · ") ? r.text.split(" · ").slice(1).join(" · ") : r.text)}</a>`)
    .join("");
  return sida(
    "Kurskartan",
    o.bas,
    "karta",
    `<h1>Kurskartan</h1><p class="lead">Det Claude och ChatGPT läser när de intervjuar studenterna (version ${esc(o.version || "okänd")}). Så här ser kartan ut i servern just nu. Ändras i <code>kurs-karta.md</code> i repot, och går live vid nästa deploy.</p>
<div class="karta"><nav>${toc}</nav><div class="mdtext">${html}</div></div>`,
  );
}

// ---------- Synk ----------

export function synkSida(o: { bas: string; data: Data; avv: Avvikelse[]; kartversion: string; sheetUrl: string }): string {
  const { bas, data, avv, kartversion, sheetUrl } = o;
  const grupper = new Map<string, Avvikelse[]>();
  for (const a of avv) grupper.set(a.typ, [...(grupper.get(a.typ) ?? []), a]);
  const lista = [...grupper.entries()]
    .map(([typ, xs]) => `<h3>${esc(typ)} (${xs.length})</h3><table><tbody>${xs.map((a) => `<tr><td class="liten" style="width:180px">${esc(a.rad)}</td><td>${esc(a.text)}</td></tr>`).join("")}</tbody></table>`)
    .join("");
  return sida(
    "Synk",
    bas,
    "synk",
    `<h1>Synkkontroll</h1><p class="lead">Kontrollerar att databasens flikar hänger ihop: id:n, studenter, fält och ledtrådarnas kopplingar. Ändringar görs i <a href="${esc(sheetUrl)}" target="_blank" rel="noopener">databasen</a>, inte här.</p>
<div class="kpi"><div><b>${data.studenter.length}</b><span>Studenter</span></div><div><b>${data.allaFalt.size}</b><span>Fält</span></div>
<div><b>${data.svar.length}</b><span>Svar</span></div><div><b>${data.ledtradar.length}</b><span>Ledtrådar</span></div><div><b>${data.canvasar.length}</b><span>canvasar följs upp</span></div></div>
<p class="liten">Kurskarta inbyggd i servern: ${esc(kartversion || "okänd")}</p>
${avv.length ? `<p><b>${avv.length} avvikelser.</b></p>${lista}` : `<div class="ok-ruta"><b>Allt hänger ihop.</b> Inga avvikelser mellan flikarna.</div>`}`,
  );
}

// ---------- Länkar (gamla lärarlistan, inne i navigeringen) ----------

export function lankSida(o: { bas: string; rader: (Lankar & { id: string; namn: string; grupp: string })[] }): string {
  const { bas, rader } = o;
  const kop = (u: string) => `<button class="knapp ljus" data-kopiera="${esc(u)}">Kopiera</button>`;
  const tr = rader
    .map(
      (r) => `<tr data-grupp="${esc(r.grupp)}" data-sok="${esc((r.namn + " " + r.id).toLowerCase())}"><td><a href="${bas}/student/${esc(r.id)}"><b>${esc(r.namn)}</b></a><br><span class="liten">${esc(r.id)}</span></td>
<td><a class="knapp" href="${esc(r.hem)}" target="_blank" rel="noopener">Öppna</a> ${kop(r.hem)}</td><td>${kop(r.mcp)}</td><td><a class="knapp ljus" href="${esc(r.test)}" target="_blank" rel="noopener">Öppna</a> ${kop(r.test)}</td><td><a class="knapp ljus" href="${esc(r.andra)}" target="_blank" rel="noopener">Öppna</a> ${kop(r.andra)}</td>
<td><a class="knapp ljus" href="${esc(r.export)}" target="_blank" rel="noopener">Öppna</a></td></tr>`,
    )
    .join("");
  return sida(
    "Länkar",
    bas,
    "lankar",
    `<h1>Länkar</h1><p class="lead">${rader.length} studenter. Dela inte den här sidan, den ger åtkomst till allas länkar. Varje person behöver bara sin startsida: där finns FigJam-mallen, MCP-länken, instruktionen och testerna.</p>
<div class="chips"><input type="search" id="sok" placeholder="Sök student …"><a class="chip" href="${bas}?format=tsv">Som tabbseparerad text</a></div>
<table><thead><tr><th>Student</th><th>Startsida (skicka den här)</th><th>MCP (Claude/ChatGPT)</th><th>Testsida</th><th>Andras bild</th><th>Export</th></tr></thead><tbody>${tr}</tbody></table>`,
  );
}

// ---------- Synpunkter ----------

const synpunktRuta = (x: Synpunkt) =>
  `<div class="lt" style="border-color:#f2c14e;background:#fffaf0"><span class="tag ${esc(x.typ)}">${esc(x.typ || "övrigt")}</span> ${esc(x.text)}
<div class="meta" style="margin:2px 0 0">${esc(x.id)} · ${esc(datum(x.skapad))} · ${kallTag(x.kalla)} · status ${esc(x.status)}</div></div>`;

export function synpunktSida(o: { bas: string; data: Data; nu: Date; sheetUrl: string }): string {
  const { bas, data, nu, sheetUrl } = o;
  const namn = new Map(data.studenter.map((s) => [s.id, s.namn]));
  const xs = [...data.synpunkter].sort((a, b) => (a.skapad < b.skapad ? 1 : -1));
  const typer = [...new Set(xs.map((x) => x.typ).filter(Boolean))];
  const rader = xs
    .map((x) => `<tr data-grupp="${esc(x.typ)}" data-sok="${esc((x.text + " " + (namn.get(x.student) ?? x.student)).toLowerCase())}">
<td class="liten" style="white-space:nowrap" data-v="${esc(x.skapad)}">${esc(datum(x.skapad))}<br>${sedan(x.skapad, nu)}</td>
<td><a href="${bas}/student/${esc(x.student)}"><b>${esc(namn.get(x.student) ?? x.student)}</b></a></td>
<td><span class="tag ${esc(x.typ)}">${esc(x.typ || "övrigt")}</span></td><td>${esc(x.text)}</td><td>${kallTag(x.kalla)}</td><td><span class="tag ${esc(x.status)}">${esc(x.status)}</span></td></tr>`)
    .join("");
  return sida(
    "Synpunkter",
    bas,
    "synpunkter",
    `<h1>Synpunkter</h1><p class="lead">Det testarna och studenterna har sagt om kursen och verktyget, via sin AI (lamna_synpunkt) eller startsidan. Ändra status (ny, läst, åtgärdad) i fliken Synpunkter i <a href="${esc(sheetUrl)}" target="_blank" rel="noopener">databasen</a>.</p>
<div class="chips ej-print"><span class="chip akt" data-grupp="">Alla (${xs.length})</span>${typer.map((t) => `<span class="chip" data-grupp="${esc(t)}">${esc(t)}</span>`).join("")}<input type="search" id="sok" placeholder="Sök …"></div>
<table data-sortera><thead><tr><th data-sort>Tid</th><th data-sort>Vem</th><th data-sort>Typ</th><th>Text</th><th>Via</th><th data-sort>Status</th></tr></thead>
<tbody>${rader || `<tr><td colspan="6" class="saknas">Inga synpunkter än.</td></tr>`}</tbody></table>`,
  );
}

// ---------- Backup ----------

export function backupSida(o: { bas: string; lista: { namn: string; tid: string; storlek: number }[]; har: boolean; meddelande?: string; sheetUrl: string }): string {
  const { bas, lista, har, meddelande, sheetUrl } = o;
  const rader = lista
    .map((b) => `<tr><td><b>${esc(b.namn)}</b></td><td class="liten">${esc(b.tid)}</td><td class="liten">${Math.round(b.storlek / 1024)} kB</td>
<td><a class="knapp ljus" href="${bas}/backup/${encodeURIComponent(b.namn)}">Ladda ner (JSON)</a></td></tr>`)
    .join("");
  return sida(
    "Backup",
    bas,
    "backup",
    `<h1>Backup</h1><p class="lead">Servern sparar en kopia av hela databasen (alla flikar) varje natt kl. 03 och behåller den i 60 dagar. Kopian ligger i Cloudflare, skild från Google.</p>
${meddelande ? `<div class="ok-ruta" style="margin:0 0 14px">${esc(meddelande)}</div>` : ""}
${har ? `<form method="post" action="${bas}/backup" class="ej-print" style="margin:0 0 16px"><button class="knapp">Ta en backup nu</button></form>` : `<div class="felruta">Backup-lagringen är inte kopplad till servern än (KV-bindningen BACKUP saknas).</div>`}
<table><thead><tr><th>Backup</th><th>Tagen</th><th>Storlek</th><th></th></tr></thead><tbody>${rader || `<tr><td colspan="4" class="saknas">Inga backuper än.</td></tr>`}</tbody></table>
<h2>Återställa</h2><div class="ruta"><p><b>Ett enstaka fel</b> (en rad som skrivits fel): rätta i databasen, eller be studentens AI använda ratta_svar. Varje rättning loggas i fliken Ändringar.</p>
<p><b>Mycket har gått fel</b>: Google Sheets har egen versionshistorik (Arkiv → Versionshistorik i <a href="${esc(sheetUrl)}" target="_blank" rel="noopener">databasen</a>) där hela arket kan återställas till en tidpunkt.</p>
<p><b>Arket är borta eller förstört</b>: ladda ner senaste backupen här. Filen innehåller varje flik som rader, och Claude kan läsa in den i ett nytt ark.</p></div>`,
  );
}

// ---------- Inloggning ----------

export function loggaInSida(o: { fel?: string; epost?: string }): string {
  return `<!DOCTYPE html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Logga in · You lärare</title><style>${CSS}</style></head><body>
<header><div class="in"><b>You · lärare</b></div></header><main>
<form class="login" method="post" action="/larare/logga-in"><h1 style="font-size:22px">Logga in</h1>
${o.fel ? `<div class="felruta">${esc(o.fel)}</div>` : ""}
<label>E-post<input type="email" name="epost" autocomplete="username" required value="${esc(o.epost ?? "")}"></label>
<label>Pinkod<input type="password" name="pin" inputmode="numeric" autocomplete="current-password" required></label>
<button class="knapp">Logga in</button><p class="liten" style="margin:14px 0 0">Du är inloggad i 30 dagar på den här enheten.</p></form>
</main></body></html>`;
}
