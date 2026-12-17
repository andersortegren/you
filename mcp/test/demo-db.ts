// Låtsasdatabas med kursens riktiga Canvasar och Fält (dec 2026) och påhittade studenter.
// Används av admin-testet och av scripts/forhandsvisning.ts.

import type { Db, Row } from "../src/sheets.ts";

export class DemoDb implements Db {
  tabs: Record<string, { header: string[]; rows: string[][] }>;
  constructor(tabs: Record<string, { header: string[]; rows: string[][] }>) {
    this.tabs = tabs;
  }
  async read(tab: string): Promise<Row[]> {
    const t = this.tabs[tab];
    if (!t) throw new Error(`Fliken ${tab} saknas`);
    return t.rows.map((r, i) => {
      const row = { _rad: String(i + 2) } as Row;
      t.header.forEach((h, j) => (row[h] = r[j] ?? ""));
      return row;
    });
  }
  async append(tab: string, v: Record<string, string>) {
    const t = this.tabs[tab];
    t.rows.push(t.header.map((h) => v[h] ?? ""));
  }
  async update(tab: string, rad: number, v: Record<string, string>) {
    const t = this.tabs[tab];
    for (const [k, val] of Object.entries(v)) {
      if (!t.header.includes(k)) t.header.push(k);
      t.rows[rad - 2][t.header.indexOf(k)] = val;
    }
  }
  async allt() {
    return Object.entries(this.tabs).map(([flik, t]) => ({ flik, values: [t.header, ...t.rows] }));
  }
}

const CANVASAR: string[][] = [
  ["start.journeymap", "start", "Journeymap to Berghs", "klar"],
  ["start.suckerpunch", "start", "Suckerpunch", "klar"],
  ["start.intervju", "start", "Intervju i peer groups", "klar"],
  ["who.we", "who", "We Canvas", "klar"],
  ["who.passion", "who", "Passion Canvas", "klar"],
  ["who.me", "who", "Me Canvas", "klar"],
  ["what.target", "what", "Target Canvas", "klar"],
  ["what.portfolio", "what", "Portfolio Canvas", "klar"],
  ["what.branschpanel", "what", "Branschpaneler", "utkast"],
  ["how.relation", "how", "Relation Canvas", "bonus"],
  ["how.digital", "how", "Digital Canvas", "utkast"],
  ["projekt.project", "projekt", "Project Canvas", "klar"],
  ["projekt.project", "projekt", "Project Canvas", "ersatt"],
  ["projekt.brief", "projekt", "Kravspec · kreativ brief", "förslag"],
  ["projekt.plan", "projekt", "Tidplan och risk", "saknas"],
];

const FALT: string[][] = [["start.journeymap.ide", "start.journeymap", "", "Idé"], ["start.journeymap.ansokan", "start.journeymap", "", "Ansökan"], ["start.journeymap.ar1", "start.journeymap", "", "Första året"], ["start.journeymap.ar2", "start.journeymap", "", "Andra året"], ["start.journeymap.examen", "start.journeymap", "", "Examen"], ["start.journeymap.livet", "start.journeymap", "", "Livet"], ["start.suckerpunch.styrkor", "start.suckerpunch", "", "Styrkor"], ["start.suckerpunch.passion", "start.suckerpunch", "", "Passion"], ["start.suckerpunch.roll", "start.suckerpunch", "", "Roll"], ["start.suckerpunch.arbetsplats", "start.suckerpunch", "", "Arbetsplats"], ["start.suckerpunch.dromkund", "start.suckerpunch", "", "Drömkund"], ["start.intervju.bra-pa", "start.intervju", "", "Bra på"], ["start.intervju.roligt", "start.intervju", "", "Roligt"], ["start.intervju.som-bast", "start.intervju", "", "Som bäst"], ["start.intervju.jobbigt", "start.intervju", "", "Jobbigt"], ["start.intervju.utbildning", "start.intervju", "", "Utbildningen"], ["start.intervju.varfor", "start.intervju", "", "Varför"], ["who.we.medlemmar", "who.we", "1", "Medlemmar"], ["who.we.behov", "who.we", "2", "Behov"], ["who.we.forvantningar", "who.we", "3", "Förväntningar"], ["who.we.kultur", "who.we", "4", "Kultur"], ["who.we.loften", "who.we", "5", "Löften"], ["who.passion.projekt", "who.passion", "1", "Projekt"], ["who.passion.sjalvskattning", "who.passion", "2", "Självskattning"], ["who.passion.insikter", "who.passion", "3", "Insikter"], ["who.me.kunskaper", "who.me", "1", "Mina kunskaper"], ["who.me.styrkor", "who.me", "1b", "Mina styrkor och förmågor"], ["who.me.passioner", "who.me", "2", "Mina passioner och intressen"], ["who.me.drivkrafter", "who.me", "2b", "Drivkrafter"], [], ["who.me.personlighet", "who.me", "3", "Mätt"], ["who.me.golden-circle", "who.me", "", "Golden Circle (används inte)"], ["who.me.bucketlist", "who.me", "4b", "Bucketlist"], ["who.me.rotpassion", "who.me", "5", "Min rotpassion"], ["what.target.kompetenser", "what.target", "1", "Kompetenser"], ["what.target.kunder", "what.target", "2", "Kunder"], ["what.target.arbetsplatser", "what.target", "3", "Arbetsplatser"], ["what.target.roll", "what.target", "3b", "Roll i första jobbet"], ["what.target.riktning", "what.target", "3c", "Riktning"], ["what.target.forvantningar", "what.target", "4", "Förväntningar"], ["what.target.topp3", "what.target", "5", "Topp 3"], ["what.portfolio.mal", "what.portfolio", "1", "Mål"], ["what.portfolio.nycklar", "what.portfolio", "2", "Nycklar"], ["what.portfolio.lyfta", "what.portfolio", "3", "Projekt att lyfta"], ["what.portfolio.poang", "what.portfolio", "4", "Poäng"], ["what.portfolio.forsta-femman", "what.portfolio", "5", "Första femman"], ["what.portfolio.saknas", "what.portfolio", "6", "Saknas"], ["what.branschpanel.junior", "what.branschpanel", "1", "Juniorpanelen"], ["what.branschpanel.senior", "what.branschpanel", "2", "Seniorpanelen"], ["what.branschpanel.lardomar", "what.branschpanel", "3", "Lärdomar"], ["how.relation.mal", "how.relation", "1", "Mål"], ["how.relation.nycklar", "how.relation", "2", "Nycklar"], ["how.relation.pitch", "how.relation", "3", "Elevator pitch"], ["how.relation.nyckelord", "how.relation", "4", "Nyckelord"], ["how.relation.kanaler", "how.relation", "5", "Kanaler"], ["how.relation.prioriterade", "how.relation", "6", "Prioriterade kanaler"], ["how.relation.aktion", "how.relation", "7", "Aktion och syfte"], ["how.relation.frekvens", "how.relation", "8", "Mål och frekvens"], ["how.digital.portfolio", "how.digital", "1", "Portfolio"], ["how.digital.cv", "how.digital", "2", "CV"], ["how.digital.profil", "how.digital", "3", "Profiltext"], ["projekt.project.mal", "projekt.project", "1", "Mål"], ["projekt.brief.vem", "projekt.brief", "1a", "Vem jag är"], ["projekt.brief.arbetsplats", "projekt.brief", "1b", "Arbetsplats"], ["projekt.brief.roll", "projekt.brief", "1c", "Roll"], ["projekt.brief.forvantningar", "projekt.brief", "1d", "Förväntningar"], ["projekt.brief.lucka", "projekt.brief", "1e", "Luckan"], ["projekt.brief.bevisa", "projekt.brief", "2a", "Projektet måste bevisa"], ["projekt.brief.ge-mig", "projekt.brief", "2b", "Projektet måste ge mig"], ["projekt.brief.mottagare", "projekt.brief", "2c", "Vem ska övertygas"], ["projekt.brief.ramar", "projekt.brief", "2d", "Ramar"], ["projekt.brief.leverans", "projekt.brief", "2e", "Leverans"], ["projekt.brief.lyckat", "projekt.brief", "3a", "Lyckat om …"], ["projekt.brief.hjalp", "projekt.brief", "3b", "Hjälp jag behöver"], ["projekt.brief.en-mening", "projekt.brief", "3c", "En mening"], ["projekt.brief.ide", "projekt.brief", "3d", "Första idé (valfri)"], ["projekt.plan.tidplan", "projekt.plan", "", "Tidplan"], ["who.me.andras-bild", "who.me", "3", "Andras bild"], ["who.me.stammer-skaver", "who.me", "3b", "Stämmer och skaver"], ["who.me.mera-mindre", "who.me", "4", "Mera av / mindre av"]];

const NAMN = ["Ada Berg", "Bo Ek", "Cleo Holm", "Dani Lund", "Elis Sjö", "Fia Strand", "Gus Ås", "Hilma Dal"];
const TEXTER = [
  "Ser mönster där andra ser brus", "Gillar att skissa snabbt och mycket", "Vill jobba nära människor",
  "Blir som bäst när det är bråttom", "Tycker om att förklara svåra saker enkelt", "Vill bygga något eget",
  "Behöver frihet att pröva", "Tappar fokus i långa möten", "Drivs av att se resultat",
];

/** Deterministisk demo: studenterna har kommit olika långt i kedjan. */
export function demoDb(): DemoDb {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const studenter = NAMN.map((n, i) => [n.split(" ")[0].toLowerCase(), n, "", i < 6 ? "CD2527" : "AD2527", "2026-12-16", "", "", ""]);
  studenter.unshift(["pilot", "Pilot", "", "Pilot", "2026-12-16", "", "", "https://www.figma.com/board/x/You-pilot"]);
  const svar: string[][] = [];
  const led: string[][] = [];
  const ordning = CANVASAR.filter((c) => c[3] !== "ersatt").map((c) => c[0]);
  studenter.forEach(([id], si) => {
    let n = 0;
    const hur = Math.max(0, ordning.length - 1 - si); // första studenten längst, sista minst
    ordning.slice(0, hur).forEach((cid, ci) => {
      for (const f of FALT.filter((x) => x[1] === cid && !/används inte/.test(x[3]))) {
        const k = Math.floor(rnd() * (ci < 3 ? 4 : 3));
        for (let j = 0; j < k; j++) {
          const dag = 10 + Math.floor((ci / ordning.length) * 7);
          const tid = `2026-12-${String(dag).padStart(2, "0")} ${String(9 + Math.floor(rnd() * 10)).padStart(2, "0")}:${String(Math.floor(rnd() * 60)).padStart(2, "0")}`;
          const kalla = ["claude", "claude", "chatgpt", "figjam"][Math.floor(rnd() * 4)];
          svar.push([`${id}-${String(++n).padStart(4, "0")}`, id, f[0], TEXTER[Math.floor(rnd() * TEXTER.length)], "", "", kalla, tid, tid]);
        }
      }
    });
    if (n > 3) {
      led.push([`${id}-L0001`, id, `${id}-0002`, "what.target.roll", "Låter som en strategroll snarare än AD", "förslag", "", "claude", "2026-12-16 21:24", ""]);
      led.push([`${id}-L0002`, id, `${id}-0003`, "who.me.drivkrafter", "Drivs av att få andra att se nya perspektiv", si % 2 ? "bekräftad" : "förslag", si % 2 ? `${id}-0004` : "", "claude", "2026-12-16 21:27", ""]);
    }
    if (si < 3) {
      const t = "2026-12-16 23:18";
      svar.push([`${id}-${String(++n).padStart(4, "0")}`, id, "who.me.personlighet", "Öppenhet 87/120 (hög). Högst: äventyrlighet 19/20.", "", "", "test", t, t]);
      svar.push([`${id}-${String(++n).padStart(4, "0")}`, id, "who.me.personlighet", "Holland-kod P-K-U (praktisk, konstnärlig, undersökande).", "", "", "test", t, t]);
      svar.push([`${id}-${String(++n).padStart(4, "0")}`, id, "who.me.andras-bild", "Kollega eller chef ser mig så här: öppenhet 15/20 (hög).", "", "", "andra", t, t]);
    }
  });
  return new DemoDb({
    Studenter: { header: ["student_id", "Namn", "Inriktning", "Grupp", "Skapad", "Antal svar", "Senast ändrad", "FigJam"], rows: studenter },
    Canvasar: { header: ["canvas_id", "modul_id", "Namn", "Status"], rows: CANVASAR },
    "Fält": { header: ["fält_id", "canvas_id", "Nr", "Namn", "Fråga"], rows: FALT.map((f) => [...f, f.length ? "Fråga om " + f[3]?.toLowerCase() + "?" : ""]) },
    Svar: { header: ["svar_id", "student_id", "fält_id", "Text", "Rad", "Kolumn", "Källa", "Skapad", "Ändrad"], rows: svar },
    "Ledtrådar": { header: ["ledtråd_id", "student_id", "från_svar_id", "till_fält_id", "Text", "Status", "Blev_svar_id", "Källa", "Skapad", "Ändrad"], rows: led },
    Klart: { header: ["student_id", "canvas_id", "Status", "Kommentar", "Källa", "Ändrad"], rows: [["pilot", "who.me", "klar", "Rotpassionen sitter", "claude", "2026-12-17 10:00"]] },
    Synpunkter: {
      header: ["synpunkt_id", "student_id", "Typ", "Text", "Källa", "Skapad", "Status"],
      rows: [["ada-S0001", "ada", "fel", "Connectorn hittade inte min FigJam", "claude", "2026-12-17 09:12", "ny"], ["bo-S0001", "bo", "beröm", "Testsidan var kul", "sida", "2026-12-17 11:40", "läst"]],
    },
    "Ändringar": { header: ["Tid", "student_id", "Flik", "id", "Kolumn", "Före", "Efter", "Orsak", "Källa"], rows: [] },
    Backlogg: {
      header: ["id", "Text", "Grupp", "Status", "Skapad", "Av", "Klar", "Klar av"],
      rows: [
        ["B0001", "Gå igenom synpunkterna", "Före studentfasen", "öppen", "2026-12-17 21:00", "anders@x.se", "", ""],
        ["B0002", "Byt Cloudflare-token", "Före studentfasen", "klar", "2026-12-17 13:00", "", "2026-12-17 14:02", "anders@x.se"],
      ],
    },
  });
}
