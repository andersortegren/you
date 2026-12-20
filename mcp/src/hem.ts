// /hem/<student>/<nyckel> är personens startsida: "Kom igång" (FigJam, You-connectorn, projektinstruktionen)
// och dashboarden (src/startsida.ts), testerna, Andras bild och exporten. Sidan visar MCP-länken och har därför en egen nyckel.
// POST /hem/<student>/<nyckel>/figjam sparar länken till personens FigJam i Studenter.
// POST /hem/<student>/<nyckel>/synpunkt sparar en synpunkt i fliken Synpunkter (Källa sida).

import { hemNyckel, likaSakert, studentNyckel } from "./auth.ts";
import type { Db } from "./sheets.ts";
import { nySynpunkt } from "./server.ts";
import { FALT_TEST, TECKEN, TESTER, lankar } from "./test/routes.ts";
import { esc, mittInnehall, sida } from "./test/sidor.ts";
import { DASH_CSS, framsteg, lasLage, vagar } from "./startsida.ts";
import type { StudentLage } from "./admin/data.ts";

export const FIGJAM_MALL = "https://www.figma.com/board/Y6boUJFeCkToHkfPQhsYGe";
// Reserv om "Duplicate to your drafts" lägger kopian i fel organisation: mallen som fil att importera.
// Filen ligger i mcp/public/filer/ och serveras som statisk fil av Workern.
export const FIGJAM_FIL = "/filer/you-mall.jam";
export const PLATSHALLARE = "KLISTRA IN LÄNKEN TILL DIN FIGJAM HÄR";
const FIGJAM_RE = /^https:\/\/(www\.)?figma\.com\/(board|file|design)\/[A-Za-z0-9]{10,}[^\s"'<>]*$/;

const html = (body: string, status = 200) =>
  new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
const jsonSvar = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } });
const saknas = () => new Response("Okänd länk", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
const data = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");

// start/projektinstruktion.md: allt efter första "---" är texten som klistras in.
export function instruktionText(md: string): string {
  const i = md.indexOf("\n---\n");
  return (i >= 0 ? md.slice(i + 5) : md).trim();
}

export async function hanteraHem(req: Request, delar: string[], secret: string, db: Db, instruktionMd: string): Promise<Response> {
  const [, studentId, nyckel, del] = delar;
  if (delar.length < 3 || delar.length > 4) return saknas();
  if (!likaSakert(nyckel, await hemNyckel(secret, studentId))) return saknas();
  const rad = (await db.read("Studenter")).find((r) => r["student_id"] === studentId);
  if (!rad) return saknas();

  if (del === "figjam" && req.method === "POST") {
    let figjam = "";
    try {
      figjam = String(((await req.json()) as { figjam?: unknown }).figjam ?? "").trim();
    } catch {
      return jsonSvar({ fel: "Något gick fel, försök igen" }, 400);
    }
    if (figjam.length > 400 || !FIGJAM_RE.test(figjam)) {
      return jsonSvar({ fel: "Det ser inte ut som en Figma-länk. Kopiera länken från din FigJam (Share, Copy link)." }, 400);
    }
    if (figjam.includes("Y6boUJFeCkToHkfPQhsYGe")) {
      return jsonSvar({ fel: "Det där är mallen. Duplicera den först och klistra in länken till din kopia." }, 400);
    }
    await db.update("Studenter", Number(rad._rad), { FigJam: figjam });
    return jsonSvar({ figjam });
  }
  if (del === "synpunkt" && req.method === "POST") {
    let text = "", typ = "övrigt";
    try {
      const b = (await req.json()) as { text?: unknown; typ?: unknown };
      text = String(b.text ?? "").trim();
      typ = String(b.typ ?? "övrigt");
    } catch {
      return jsonSvar({ fel: "Något gick fel, försök igen" }, 400);
    }
    if (!text || text.length > 4000) return jsonSvar({ fel: "Skriv något först (högst 4000 tecken)." }, 400);
    if (!["fel", "förslag", "fråga", "beröm", "övrigt"].includes(typ)) typ = "övrigt";
    const id = await nySynpunkt(db, studentId, text, typ, "sida");
    return jsonSvar({ sparad: id });
  }
  if (del || req.method !== "GET") return saknas();

  const url = new URL(req.url);
  const l = await lankar(secret, url.origin, studentId);
  const mcp = `${url.origin}/mcp/${studentId}/${await studentNyckel(secret, studentId)}`;
  const mina = (await db.read("Svar")).filter(
    (r) => r["student_id"] === studentId && r["fält_id"] === FALT_TEST && r["Källa"] === "test",
  );
  const gjort = TESTER.filter((t) => mina.some((r) => r["Text"].startsWith(TECKEN[t])));
  const lage = await lasLage(db, studentId);
  return html(
    hemSida({
      lage,
      fornamn: (rad["Namn"] || studentId).trim().split(/\s+/)[0],
      studentId,
      mcp,
      testBas: l.test,
      andraUrl: l.andra,
      gjort,
      figjam: rad["FigJam"] ?? "",
      instruktion: instruktionText(instruktionMd),
    }),
  );
}

export function hemSida(o: {
  lage: StudentLage | null;
  fornamn: string; studentId: string; mcp: string; testBas: string; andraUrl: string; gjort: string[];
  figjam: string; instruktion: string;
}): string {
  const steg = (n: number, rubrik: string, kropp: string) =>
    `<div class="kort steg" data-steg="${n}"><div class="q"><label><input type="checkbox" data-klar="${n}"> ${n}. ${rubrik}</label></div>${kropp}</div>`;
  const kom = [
    steg(1, "Gör en egen FigJam", `
<p>Logga in på Figma med <b>ditt eget konto</b> och öppna kursens FigJam-mall. Klicka på filnamnet högst upp och välj <b>Duplicate to your drafts</b>.</p>
<p>Kolla var kopian hamnade. Den ska ligga i <b>ditt eget konto eller team</b>, helst där du har Figma Education. Om den hamnar i en organisation du är med i genom jobb eller en byrå (till exempel North Alliance) är den inte din: ta bort den kopian och använd filen nedan i stället.</p>
<p><a class="knapp ljus" href="${FIGJAM_MALL}" target="_blank" rel="noopener">Öppna FigJam-mallen</a></p>
<details><summary class="liten">Hamnade kopian fel? Importera mallen som fil</summary><ol>
<li><a href="${FIGJAM_FIL}" download>Ladda ner mallen</a> (en .jam-fil).</li>
<li>Gå till din egen filvy i Figma, i rätt konto och team, och dra in filen i fönstret (eller välj <b>Import</b>).</li>
<li>Öppna den nya filen. Det är din FigJam.</li></ol></details>
<p class="liten">På Figmas gratisplan räcker Figma-kopplingen bara till några få ändringar i månaden, så lägg filen där du har Education eller en betald plats.</p>
<p>Klistra sedan in länken till din kopia här, så kommer den med i instruktionen i steg 3:</p>
<div class="rad" style="margin-top:0"><input id="figjam" type="url" placeholder="https://www.figma.com/board/…" value="${esc(o.figjam)}"><button class="knapp" id="sparaFigjam">Spara</button></div>
<p class="liten" id="figjamStatus">${o.figjam ? "Sparad." : ""}</p>`),
    steg(2, "Koppla You till Claude eller ChatGPT", `
<p>Det här är din personliga You-länk. Den ger din AI åtkomst till dina svar i kursen, så dela den inte med någon.</p>
<code id="mcp">${esc(o.mcp)}</code>
<p><button class="knapp ljus" data-kopiera="mcp">Kopiera länken</button></p>
<details><summary><b>Claude</b> (rekommenderas, gratiskontot räcker)</summary><ol>
<li>Gå till <b>Inställningar</b>, <b>Connectors</b> och välj <b>Lägg till anpassad connector</b>.</li>
<li>Döp den till <b>You</b>, klistra in länken och spara.</li>
<li>Koppla också <b>Figma</b> i samma vy och logga in. Då kan Claude skriva i din FigJam.</li></ol></details>
<details><summary><b>ChatGPT</b> (på chatgpt.com i webbläsaren)</summary><ol>
<li>Öppna <b>Plugins</b> i sidomenyn, klicka på <b>+</b> (eller <b>Add</b>) och välj <b>Add custom MCP server</b>.</li>
<li>Döp den till <b>You</b> och klistra in länken som adress (URL).</li>
<li>Välj <b>ingen autentisering</b> (No authentication), bocka i att du förstår varningen och klicka <b>Create as a plugin</b>.</li>
<li>I chatten: skriv <b>@</b> och välj You innan du börjar. FigJam-delen fungerar bäst i Claude.</li></ol>
<p class="liten">Använd webben. I ChatGPT-appen på datorn ser formuläret annorlunda ut (STDIO, Streamable HTTP, bearer token) och hör till Codex. Om du ändå använder det: välj <b>Streamable HTTP</b>, klistra in länken som URL och lämna övriga fält tomma. Den vägen är inte testad med You. Hittar du inte Plugins kan det bero på din plan eller arbetsyta, säg till läraren.</p></details>`),
    steg(3, "Skapa ett projekt som heter You", `
<p>Skapa ett nytt projekt och döp det till <b>You</b>. Kopiera sedan instruktionen och klistra in den som projektets instruktion. Den säger hur din AI ska använda din FigJam.</p>
<p class="liten">I ChatGPT går det inte att lägga in instruktionen när projektet skapas. Skapa projektet först, öppna det och klicka på projektets meny (tre prickar eller kugghjulet), välj <b>Instruktioner</b> och klistra in där.</p>
<p><button class="knapp ljus" data-kopiera="instruktion">Kopiera instruktionen</button> <span class="liten" id="instrStatus"></span></p>
<details><summary class="liten">Visa texten</summary><pre id="instruktion"></pre></details>`),
    steg(4, "Starta", `
<p>Öppna en ny chatt i projektet och skriv <b>Starta You</b>. Din AI läser kursen och dina svar, säger var du står och föreslår var ni börjar. Skriv <b>paus</b> när du vill sluta för dagen.</p>`),
  ].join("\n");

  return sida(
    "Startsida",
    `<style>${DASH_CSS}</style><h1>Hej ${esc(o.fornamn)}</h1>
<p class="lead">Det här är din startsida i You. Här ser du var du står i kursen. Du tar dig framåt på två sätt: i samtal med din AI eller på din FigJam. Båda skriver till samma databas, så du kan växla fritt. Spara sidan som bokmärke och dela den inte, den innehåller din personliga You-länk.</p>
<details id="komIgang" open><summary><h2 style="display:inline">Kom igång</h2> <span class="liten" id="komStatus">Gör det här en gång, ca 10 minuter.</span></summary>
${kom}</details>
${vagar(o.figjam)}
${o.lage ? framsteg(o.lage) : ""}
<h2>Bra att säga till din AI</h2>
<div class="kort"><ul class="fraser">
<li><b>Starta You</b>: läser kursen och dina svar, synkar tavlan och föreslår var ni börjar.</li>
<li><b>Synka tavlan</b>: jämför din FigJam med databasen, till exempel om du har kopierat lappar eller skrivit egna.</li>
<li><b>Läs in mina lappar</b>: tar in det du har skrivit för hand på tavlan.</li>
<li><b>Det här är fel</b> eller <b>ta bort</b>: rättar eller tar bort ett svar. Inget försvinner på riktigt.</li>
<li><b>Den här delen är klar</b>: du bestämmer själv när en del räcker, ett enda bra svar kan vara nog.</li>
<li><b>Synpunkt</b>: skickar det du säger till lärarna.</li>
<li><b>Paus</b>: sammanfattar och säger var ni börjar nästa gång.</li></ul></div>
<h2>Personlighetstester</h2>
<p class="liten">Till Me Canvas, spår 3. Resultatet sparas i databasen, sedan pratar du med din AI om vad som stämmer och vad som skaver.</p>
${mittInnehall({ bas: o.testBas, andraUrl: o.andraUrl, gjort: o.gjort })}
<h2>Synpunkter</h2>
<div class="kort"><p>Något som krånglar, är otydligt eller fungerar bra? Skriv det här, så hamnar det direkt hos lärarna. Du kan också be din AI att lämna en synpunkt.</p>
<p><select id="synTyp"><option value="fel">Något fungerar inte</option><option value="förslag">Förslag</option><option value="fråga">Fråga</option><option value="beröm">Det här var bra</option><option value="övrigt" selected>Övrigt</option></select></p>
<textarea id="synText" rows="4" style="width:100%;font:inherit;padding:8px;border-radius:8px;border:1px solid #d9d2c0" placeholder="Skriv din synpunkt …"></textarea>
<p><button class="knapp" id="synSkicka">Skicka</button> <span class="liten" id="synStatus"></span></p></div>
<script>const HEM=${data({ instruktion: o.instruktion, platshallare: PLATSHALLARE, figjam: o.figjam, id: o.studentId })};${JS}</script>`,
  );
}

const JS = `
const $=id=>document.getElementById(id),NYCKEL='you-hem:'+HEM.id;
let klara=JSON.parse(localStorage.getItem(NYCKEL)||'[]');
function instr(){const f=HEM.figjam||HEM.platshallare;$('instruktion').textContent=HEM.instruktion.split(HEM.platshallare).join(f);
  $('instrStatus').textContent=HEM.figjam?'':'Spara din FigJam-länk i steg 1 först, så står den med i texten.'}
function bockar(){document.querySelectorAll('[data-klar]').forEach(c=>{c.checked=klara.includes(c.dataset.klar)});
  const alla=klara.length>=4;$('komStatus').textContent=alla?'Klart ✓':'Gör det här en gång, ca 10 minuter.';return alla}
document.addEventListener('change',e=>{const c=e.target.closest('[data-klar]');if(!c)return;
  klara=klara.filter(k=>k!==c.dataset.klar);if(c.checked)klara.push(c.dataset.klar);localStorage.setItem(NYCKEL,JSON.stringify(klara));bockar()});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-kopiera]');if(!b)return;
  await navigator.clipboard.writeText($(b.dataset.kopiera).textContent);const t=b.textContent;b.textContent='Kopierat';setTimeout(()=>b.textContent=t,1500)});
$('sparaFigjam').onclick=async()=>{const b=$('sparaFigjam'),s=$('figjamStatus');b.disabled=true;s.textContent='Sparar …';s.className='liten';
  try{const r=await fetch(location.pathname.replace(/\\/$/,'')+'/figjam',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({figjam:$('figjam').value.trim()})});
    const d=await r.json();if(!r.ok)throw new Error(d.fel||'Något gick fel');HEM.figjam=d.figjam;s.textContent='Sparad.';instr();
    const a=document.createElement('a');a.className='knapp ljus';a.href=d.figjam;a.target='_blank';a.rel='noopener';a.textContent='Öppna min FigJam';$('minFigjam').replaceChildren(a);
  }catch(err){s.textContent=err.message;s.className='fel'}finally{b.disabled=false}};
$('synSkicka').onclick=async()=>{const b=$('synSkicka'),s=$('synStatus');b.disabled=true;s.textContent='Skickar …';s.className='liten';
  try{const r=await fetch(location.pathname.replace(/\\/$/,'')+'/synpunkt',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:$('synText').value,typ:$('synTyp').value})});
    const d=await r.json();if(!r.ok)throw new Error(d.fel||'Något gick fel');$('synText').value='';s.textContent='Tack, den är skickad.';
  }catch(err){s.textContent=err.message;s.className='fel'}finally{b.disabled=false}};
instr();if(bockar())$('komIgang').open=false;`;
