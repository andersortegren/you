// HTML för testsidorna. En mall, tre lägen: likert (Big Five, RIASEC), kort (värden) och andra (Andras bild).

import { BIGFIVE } from "./bigfive-sv.ts";
import { KORT, MINI_IPIP, OPPNA, RELATIONER, RIASEC, SKALA_GARNA, SKALA_STAMMER } from "./fragor.ts";

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const data = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");

const CSS = `
*{box-sizing:border-box}body{margin:0;font:17px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e1e1e;background:#fbf7ec}
main{max-width:720px;margin:0 auto;padding:32px 20px 80px}h1{font-size:32px;margin:0 0 8px}h2{font-size:20px;margin:32px 0 8px}
p.lead{color:#555;margin:0 0 24px}.kort{background:#fff;border-radius:12px;padding:16px 18px;margin:0 0 12px;box-shadow:0 1px 2px #0001}
.q{font-weight:600;margin:0 0 10px}.skala{display:flex;gap:6px;flex-wrap:wrap}
.skala button{flex:1 1 0;min-width:96px;padding:10px 6px;border:1px solid #d9d2c0;background:#fff;border-radius:8px;font:inherit;font-size:14px;cursor:pointer}
.skala button.vald{background:#1e1e1e;color:#fff;border-color:#1e1e1e}
.rad{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:24px}
.knapp{display:inline-block;padding:12px 22px;border-radius:999px;border:0;background:#1e1e1e;color:#fff;font:inherit;font-weight:600;cursor:pointer;text-decoration:none}
.knapp:disabled{opacity:.3;cursor:default}.knapp.ljus{background:#fff;color:#1e1e1e;border:1px solid #1e1e1e}
.mätare{height:6px;background:#eee3c6;border-radius:3px;overflow:hidden;margin:0 0 20px}.mätare div{height:100%;background:#f2c14e}
.räkna{display:flex;gap:8px;margin:0 0 16px;flex-wrap:wrap}.räkna span{padding:4px 10px;border-radius:999px;background:#fff;font-size:14px}
.räkna span.ok{background:#cdebd3}.räkna span.over{background:#f7d4d1;color:#b3261e;font-weight:600}
.räkna.fast{position:sticky;top:0;z-index:2;background:#fbf7ec;padding:12px 0;margin:0 0 12px;border-bottom:1px solid #eee3c6}
.räkna b{width:100%;font-size:14px}.fras{font-size:22px;font-weight:600;margin:16px 0 8px}
.skala button.full{color:#bbb;border-style:dashed}.fel{color:#b3261e;font-weight:600}textarea,select{width:100%;font:inherit;padding:10px;border:1px solid #d9d2c0;border-radius:8px}
textarea{min-height:90px}ul.res{padding-left:20px}li{margin:6px 0}.liten{font-size:14px;color:#666}
blockquote{margin:0;padding:12px 16px;background:#fff;border-left:4px solid #f2c14e;border-radius:4px}`;

export function sida(titel: string, kropp: string): string {
  return `<!DOCTYPE html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(titel)} · You</title><style>${CSS}</style></head><body><main>${kropp}</main></body></html>`;
}

export function meny(o: { fornamn: string; bas: string; andraUrl: string; gjort: string[] }): string {
  const t = (id: string, namn: string, tid: string, om: string) =>
    `<div class="kort"><div class="q">${namn}${o.gjort.includes(id) ? " ✓" : ""}</div><p class="liten">${tid}. ${om}</p>
<a class="knapp" href="${esc(o.bas)}/${id}">${o.gjort.includes(id) ? "Gör om" : "Starta"}</a></div>`;
  const medd = `Hej! I en kurs på Berghs ska jag ta reda på hur andra ser mig. Det tar ungefär 5 minuter. Var ärlig, det hjälper mig mer än att vara snäll, och det bedöms inte. ${o.andraUrl}`;
  return sida(
    "Personlighet",
    `<h1>Hej ${esc(o.fornamn)}</h1>
<p class="lead">Tre tester för Me Canvas, spår 3. De säger inte vem du är, men ger dig ord för hur du fungerar. Resultaten bedöms aldrig. Gör dem gärna vid olika tillfällen. Resultatet sparas i din databas, och sedan pratar du med Claude om vad som stämmer och vad som skaver.</p>
${t("bigfive", "Big Five", "120 påståenden, ca 15 min", "Fem stora personlighetsdrag och trettio fasetter.")}
${t("riasec", "Intressen (RIASEC)", "60 arbetsuppgifter, ca 7 min", "Vilken sorts arbete du dras till. Ger en Holland-kod med tre bokstäver.")}
${t("varden", "Värdekort", "20 kort, ca 10 min", "Vad ett jobb måste ge dig. Du måste välja, det är poängen.")}
<h2>Andras bild</h2>
<p>Skicka det här till din buddy och till en person utanför Berghs som har sett dig arbeta.</p>
<blockquote id="m">${esc(medd)}</blockquote>
<p><button class="knapp ljus" onclick="navigator.clipboard.writeText(document.getElementById('m').innerText).then(()=>this.textContent='Kopierat')">Kopiera meddelandet</button></p>`,
  );
}

type Lage =
  | { typ: "likert"; fragor: string[]; skala: string[]; perSida: number }
  | { typ: "kort"; kort: { id: string; text: string }[] }
  | { typ: "andra"; fragor: string[]; skala: string[]; oppna: { id: string; fraga: string }[]; relationer: string[]; vem: string };

export function test(id: "bigfive" | "riasec" | "varden", tillbaka: string): string {
  const titel = { bigfive: "Big Five", riasec: "Intressen (RIASEC)", varden: "Värdekort" }[id];
  const lead = {
    bigfive: "Beskriv dig själv som du är i dag, inte som du vill vara. Svara snabbt, första känslan är oftast rätt.",
    riasec: "Här är 60 arbetsuppgifter. Hur gärna skulle du göra var och en som jobb? Tänk inte på om du har utbildningen för det eller vad det betalar, bara på hur lockande det känns. Svara snabbt.",
    varden:
      "Här är 20 påståenden om jobb. Ge vart och ett en siffra från 5 (viktigast för dig) till 1 (minst viktigt). Varje siffra ska användas exakt fyra gånger, så du måste välja bort. Räknaren nedanför följer med när du scrollar och visar hur många du har kvar av varje siffra.",
  }[id];
  const fras = id === "varden" ? `<p class="fras">I mitt drömjobb är det viktigt att …</p>` : "";
  const lage: Lage =
    id === "bigfive"
      ? { typ: "likert", fragor: BIGFIVE.map((f) => f[0]), skala: SKALA_STAMMER, perSida: 10 }
      : id === "riasec"
        ? { typ: "likert", fragor: RIASEC.map((f) => f[0]), skala: SKALA_GARNA, perSida: 12 }
        : { typ: "kort", kort: KORT.map((k) => ({ id: k.id, text: k.text })) };
  return sida(titel, `<h1>${titel}</h1>${fras}<p class="lead">${esc(lead)}</p><div id="app"></div>
<p class="liten"><a href="${esc(tillbaka)}">Tillbaka</a></p><script>const LAGE=${data(lage)};${JS}</script>`);
}

export function andraSida(fornamn: string): string {
  const n = (s: string) => s.replace(/\{n\}/g, fornamn);
  const lage: Lage = {
    typ: "andra",
    fragor: MINI_IPIP.map((f) => n(f[0])),
    skala: ["Stämmer inte alls", "Stämmer dåligt", "Varken eller", "Stämmer bra", "Stämmer helt"],
    oppna: OPPNA.map((o) => ({ id: o.id, fraga: n(o.fraga) })),
    relationer: RELATIONER,
    vem: `Vem är du för ${fornamn}?`,
  };
  return sida(`Hur ser du ${fornamn}?`, `<h1>Hur ser du ${esc(fornamn)}?</h1>
<p class="lead">${esc(fornamn)} går kursen You på Berghs och vill veta hur andra ser hen. Det tar ungefär 5 minuter. Svara på hur ${esc(fornamn)} brukar vara, inte hur hen borde vara. Var ärlig, det hjälper mer än att vara snäll. Ditt namn sparas inte, bara hur ni känner varandra.</p>
<div id="app"></div><script>const LAGE=${data(lage)};${JS}</script>`);
}

// Klientkoden. Sparar svaren i webbläsaren så att man kan stänga och fortsätta.
const JS = `
const app=document.getElementById('app'),NYCKEL='you:'+location.pathname;
let st=JSON.parse(localStorage.getItem(NYCKEL)||'null')||{svar:[],kort:{},sida:0,relation:'',oppna:{}};
const spara=()=>localStorage.setItem(NYCKEL,JSON.stringify(st));
const h=(t,a={},...b)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(a)){if(k.startsWith('on'))e[k]=v;else e.setAttribute(k,v)}for(const c of b.flat())e.append(c);return e};
function skala(i,sk){return h('div',{class:'skala'},sk.map((t,j)=>h('button',{class:st.svar[i]===j+1?'vald':'',onclick:()=>{st.svar[i]=j+1;spara();rita()}},t)))}
async function skicka(kropp){
  const knapp=document.querySelector('#skicka');if(knapp){knapp.disabled=true;knapp.textContent='Sparar …'}
  try{const r=await fetch(location.pathname,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(kropp)});
    const d=await r.json();if(!r.ok)throw new Error(d.fel||'Något gick fel');
    localStorage.removeItem(NYCKEL);
    app.replaceChildren(h('div',{class:'kort'},h('div',{class:'q'},'Sparat i databasen'),h('ul',{class:'res'},d.rader.map(t=>h('li',{},t))),
      h('p',{},LAGE.typ==='andra'?'Tack! Det här hjälper verkligen.':'Gå tillbaka till Claude och säg att du är klar, så pratar ni om vad som stämmer och vad som skaver.')));
    scrollTo(0,0);
  }catch(e){if(knapp){knapp.disabled=false;knapp.textContent='Försök igen'}app.append(h('p',{class:'fel'},e.message))}
}
function rita(){
  const L=LAGE;app.replaceChildren();
  if(L.typ==='likert'){
    const n=L.fragor.length,sidor=Math.ceil(n/L.perSida),s=Math.min(st.sida,sidor-1),fr=s*L.perSida,til=Math.min(n,fr+L.perSida);
    const klara=st.svar.filter(Boolean).length;
    app.append(h('div',{class:'mätare'},h('div',{style:'width:'+(100*klara/n)+'%'})));
    for(let i=fr;i<til;i++)app.append(h('div',{class:'kort'},h('div',{class:'q'},(i+1)+'. '+L.fragor[i]),skala(i,L.skala)));
    let allt=true;for(let i=fr;i<til;i++)if(!st.svar[i])allt=false;
    const sista=s===sidor-1;
    const fram=sista?h('button',{class:'knapp',id:'skicka',onclick:()=>skicka({svar:st.svar})},'Spara resultatet')
                    :h('button',{class:'knapp',onclick:()=>{st.sida=s+1;spara();rita();scrollTo(0,0)}},'Nästa');
    fram.disabled=sista?klara<n:!allt;
    app.append(h('div',{class:'rad'},h('span',{class:'liten'},'Sida '+(s+1)+' av '+sidor),
      s>0?h('button',{class:'knapp ljus',onclick:()=>{st.sida=s-1;spara();rita();scrollTo(0,0)}},'Bakåt'):'',fram));
  } else if(L.typ==='kort'){
    const antal=[1,2,3,4,5].map(k=>Object.values(st.kort).filter(v=>v===k).length);
    const namn=k=>k===5?'5 viktigast':k===1?'1 minst':String(k);
    const status=k=>{const n=antal[k-1];return n===4?'klar ✓':n<4?(4-n)+' kvar':(n-4)+' för många'};
    const lagda=Object.keys(st.kort).length;
    app.append(h('div',{class:'räkna fast'},h('b',{},lagda+' av '+L.kort.length+' påståenden har en siffra'),
      [5,4,3,2,1].map(k=>h('span',{class:antal[k-1]===4?'ok':antal[k-1]>4?'over':''},namn(k)+': '+status(k)))));
    for(const k of L.kort)app.append(h('div',{class:'kort'},h('div',{class:'q'},'… '+k.text),
      h('div',{class:'skala'},[5,4,3,2,1].map(c=>h('button',{class:st.kort[k.id]===c?'vald':antal[c-1]>=4?'full':'',onclick:()=>{st.kort[k.id]=c;spara();rita()}},namn(c))))));
    const ok=antal.every(a=>a===4);
    const b=h('button',{class:'knapp',id:'skicka',onclick:()=>skicka({svar:st.kort})},'Spara resultatet');b.disabled=!ok;
    app.append(h('div',{class:'rad'},h('span',{class:'liten'},ok?'Klart att spara':'Varje siffra ska användas exakt fyra gånger'),b));
  } else {
    const sel=h('select',{onchange:e=>{st.relation=e.target.value;spara();rita()}},h('option',{value:''},'Välj …'),L.relationer.map(r=>{const o=h('option',{value:r},r);if(st.relation===r)o.selected=true;return o}));
    app.append(h('div',{class:'kort'},h('div',{class:'q'},L.vem),sel));
    L.fragor.forEach((f,i)=>app.append(h('div',{class:'kort'},h('div',{class:'q'},(i+1)+'. '+f),skala(i,L.skala))));
    for(const o of L.oppna){const ta=h('textarea',{oninput:e=>{st.oppna[o.id]=e.target.value;spara()}});ta.value=st.oppna[o.id]||'';
      app.append(h('div',{class:'kort'},h('div',{class:'q'},o.fraga),ta))}
    const ok=st.relation&&L.fragor.every((_,i)=>st.svar[i]);
    const b=h('button',{class:'knapp',id:'skicka',onclick:()=>skicka({svar:st.svar,relation:st.relation,oppna:st.oppna})},'Skicka');b.disabled=!ok;
    app.append(h('div',{class:'rad'},h('span',{class:'liten'},ok?'':'Svara på alla påståenden och välj vem du är för '+L.vem.slice(14,-1)),b));
  }
}
rita();`;

export interface LararRad {
  id: string;
  namn: string;
  mcp: string;
  test: string;
  andra: string;
  brief: string;
}

// Lärarlistan: en tabell med Öppna- och Kopiera-knapp per länk. ?format=tsv ger råtext.
export function lararlista(rader: LararRad[], ville: string): string {
  const kopiera = (u: string) => `<button data-u="${esc(u)}">Kopiera</button>`;
  const cell = (u: string) => `<td><a href="${esc(u)}" target="_blank" rel="noopener">Öppna</a> ${kopiera(u)}</td>`;
  const tr = rader
    .map((r) => `<tr><td><b>${esc(r.namn)}</b><br><span class="liten">${esc(r.id)}</span></td><td>${kopiera(r.mcp)}</td>${cell(r.test)}${cell(r.andra)}<td><a href="${esc(r.brief)}" target="_blank" rel="noopener">Öppna</a></td></tr>`)
    .join("");
  const css = `main{max-width:900px}table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 1px 2px #0001}
th,td{text-align:left;padding:10px 14px;border-bottom:1px solid #eee3c6;font-size:15px;vertical-align:middle}th{background:#f6efdc;font-size:14px}
button[data-u]{font:inherit;font-size:13px;padding:4px 10px;border:1px solid #d9d2c0;background:#fff;border-radius:999px;cursor:pointer;margin-left:6px}
button[data-u].ok{background:#cdebd3;border-color:#cdebd3}td a{color:#1e1e1e}`;
  return sida(
    "Lärarlista",
    `<style>${css}</style><h1>Lärarlista</h1><p class="lead">${rader.length} studenter. Dela inte den här sidan, den ger åtkomst till allas länkar.</p>
<div class="kort"><div class="q">Villes länk till briefen</div><p class="liten">Ge den här länken till Ville. Den visar alla studenters briefer (bara läsning) och ger inte åtkomst till något annat.</p>
<a class="knapp" href="${esc(ville)}" target="_blank" rel="noopener">Öppna</a> <button data-u="${esc(ville)}">Kopiera</button></div>
<table><thead><tr><th>Student</th><th>MCP (Claude/ChatGPT)</th><th>Testsida</th><th>Andras bild</th><th>Brief</th></tr></thead><tbody>${tr}</tbody></table>
<p class="liten">Som tabbseparerad text: lägg till <code>?format=tsv</code> i adressen.</p>
<script>document.addEventListener("click",async e=>{const b=e.target.closest("button[data-u]");if(!b)return;await navigator.clipboard.writeText(b.dataset.u);b.textContent="Kopierad";b.classList.add("ok");setTimeout(()=>{b.textContent="Kopiera";b.classList.remove("ok")},1500)});</script>`,
  );
}
