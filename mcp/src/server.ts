// MCP-servern för en student: läsa kurskartan, läsa och lägga till svar och ledtrådar.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { avsnitt, nodIds } from "./karta.ts";
import { lasValfri, type Db, type Row } from "./sheets.ts";
import { lasSnapshot, snapshotMarkdown } from "./export.ts";
import { jamforTavla } from "./tavla.ts";

export const INSTRUKTIONER = `You · kursens intervjuare.
Du intervjuar en student i kursen You (Berghs) och hjälper hen formulera sin egen kreativa brief.
1. Börja varje samtal med las_karta (avsnitt "grund") och las_svar. Fråga aldrig om sådant som redan står i svaren.
2. Läs nodens avsnitt i kartan (las_karta med canvas_id) innan du går in i en ny del.
3. Databasen vinner alltid över ditt minne och samtalet. Lyft avvikelser, skriv aldrig över tyst.
4. Skriv med studentens egna ord, en tanke per svar, med skriv_svar. Bekräfta tolkningar innan du skriver dem.
5. Fånga ledtrådar till senare delar med foresla_ledtrad, och avgör dem med uppdatera_ledtrad.
6. Studentens personliga länkar (testsidan för Me Canvas spår 3 och Andras bild) får du med mina_lankar.
   I första samtalet: lägg dem i studentens FigJam som en sektion "Mina länkar" om du når tavlan, annars ge dem i chatten.
7. Når du studentens FigJam: varje rad du skriver blir en lapp i rätt fält med svar_id som plugindata och lagernamn (regel 8 i kartan).
   I början av samtalet: läs alla lappar och skicka dem till jamfor_tavla. Gör det verktyget säger, och fråga studenten innan du skriver något nytt.
8. Fel i databasen rättas med ratta_svar (ny text, annat fält, dölj) och ratta_ledtrad. Inget raderas, allt loggas. Ändra lappen i FigJam i samma tur.
9. När studenten tycker att en del är klar: markera_klar. Det är studentens bedömning, inte din och inte antalet svar. Fråga gärna, bestäm aldrig.
10. Säger studenten något om kursen, verktyget eller dig (fel, förslag, frustration, beröm): erbjud att spara det med lamna_synpunkt, med studentens ord.
11. Vill studenten ha en snapshot eller bygga en presentation: använd exportera (Markdown, briefen först), och ge länken till exportsidan från mina_lankar om hen vill ha PDF.
Studentens data nås bara via verktygen. Sheet-id:n som nämns i kartan gäller inte här.
Säg "databasen" till studenten, inte Sheet eller fliknamn.`;

const SVAR = "Svar";
const LEDTRADAR = "Ledtrådar";
const ANDRINGAR = "Ändringar";
const SYNPUNKTER = "Synpunkter";
const KLART = "Klart";
const dold = (r: Row) => r["Dold"] === "ja";

export function stamp(d = new Date()): string {
  // "2026-12-16 15:22", svensk tid
  return d
    .toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", hour12: false })
    .slice(0, 16);
}

export function nextId(rows: Row[], col: string, prefix: string): (n?: number) => string {
  const re = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\d+)$`);
  let max = 0;
  for (const r of rows) {
    const m = re.exec(r[col] ?? "");
    if (m) max = Math.max(max, Number(m[1]));
  }
  return () => `${prefix}${String(++max).padStart(4, "0")}`;
}

const json = (data: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
});
const fel = (msg: string) => ({ content: [{ type: "text" as const, text: msg }], isError: true });

function urval(r: Row, cols: string[]): Record<string, string> {
  const o: Record<string, string> = {};
  for (const c of cols) if (r[c]) o[c] = r[c];
  return o;
}

export async function nySynpunkt(db: Db, studentId: string, text: string, typ: string, kalla: string): Promise<string> {
  const rows = await db.read(SYNPUNKTER);
  const id = nextId(rows, "synpunkt_id", `${studentId}-S`)();
  await db.append(SYNPUNKTER, {
    synpunkt_id: id, student_id: studentId, Typ: typ, Text: text.trim(), "Källa": kalla.toLowerCase(), Skapad: stamp(), Status: "ny",
  });
  return id;
}

export function byggServer(opts: {
  studentId: string;
  karta: string;
  db: Db;
  lankar?: () => Promise<{ test: string; andra: string; export?: string }>;
}): McpServer {
  const { studentId, karta, db, lankar } = opts;
  const server = new McpServer(
    { name: "you-kurs", version: "0.1.0" },
    { instructions: INSTRUKTIONER },
  );

  const las = { readOnlyHint: true, openWorldHint: false };
  const skriv = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };

  async function faltIds(): Promise<Set<string>> {
    return new Set((await db.read("Fält")).map((r) => r["fält_id"]).filter(Boolean));
  }

  // Ett svar_id måste finnas bland studentens egna svar. Annars gissar modellen id (så blev pilot-L0001 fel).
  async function egetSvar(id: string): Promise<Row | undefined> {
    return (await db.read(SVAR)).find((r) => r["svar_id"] === id && r["student_id"] === studentId);
  }
  const okantSvar = (id: string) =>
    fel(`Svaret ${id} finns inte bland studentens svar. Skriv svaret först med skriv_svar och använd id:t du får tillbaka.`);

  server.registerTool(
    "las_karta",
    {
      title: "Läs kurskartan",
      description:
        'Kursens logik för intervjun. avsnitt: "grund" (roll, mål, regler, navigering, mättnad; läs alltid först), ' +
        '"kopplingar", ett canvas_id (t.ex. "who.me") eller "allt".',
      inputSchema: { avsnitt: z.string().optional().describe('Standard "grund"') },
      annotations: las,
    },
    async ({ avsnitt: val }) => {
      const text = avsnitt(karta, val ?? "grund");
      if (text === null) {
        return fel(`Hittar inget avsnitt "${val}". Giltiga: grund, kopplingar, allt, ${nodIds(karta).join(", ")}`);
      }
      return { content: [{ type: "text", text }] };
    },
  );

  server.registerTool(
    "las_falt",
    {
      title: "Läs kursens fält",
      description:
        "Alla fält (fält_id, namn, fråga) från databasen, som är facit för vilka fält som finns. Filtrera med canvas_id.",
      inputSchema: { canvas_id: z.string().optional() },
      annotations: las,
    },
    async ({ canvas_id }) => {
      const rows = await db.read("Fält");
      const out = rows
        .filter((r) => r["fält_id"] && (!canvas_id || r["canvas_id"] === canvas_id))
        .map((r) => urval(r, ["fält_id", "canvas_id", "Nr", "Namn", "Fråga"]));
      return json(out);
    },
  );

  server.registerTool(
    "las_svar",
    {
      title: "Läs studentens svar",
      description:
        "Studentens svar och ledtrådar i databasen, antal svar per canvas och vilka delar studenten markerat klara. " +
        "Dolda (borttagna) svar visas inte. Läs alltid innan du frågar. " +
        "Filtrera med prefix på fält_id, t.ex. \"who.me\".",
      inputSchema: { falt_prefix: z.string().optional() },
      annotations: las,
    },
    async ({ falt_prefix }) => {
      const [svar, ledtradar, klart] = await Promise.all([db.read(SVAR), db.read(LEDTRADAR), lasValfri(db, KLART)]);
      const p = falt_prefix ?? "";
      const egna = svar.filter((r) => r["student_id"] === studentId);
      const mina = egna.filter((r) => !dold(r) && r["fält_id"].startsWith(p));
      const per: Record<string, number> = {};
      for (const r of egna.filter((r) => !dold(r))) {
        const c = r["fält_id"].split(".").slice(0, 2).join(".");
        per[c] = (per[c] ?? 0) + 1;
      }
      return json({
        student_id: studentId,
        antal_per_canvas: per,
        klara_delar: klart
          .filter((r) => r["student_id"] === studentId && r["Status"] === "klar")
          .map((r) => urval(r, ["canvas_id", "Kommentar", "Ändrad"])),
        dolda_svar: egna.filter(dold).length,
        svar: mina.map((r) => urval(r, ["svar_id", "fält_id", "Text", "Källa", "Skapad", "Ändrad"])),
        ledtradar: ledtradar
          .filter((r) => r["student_id"] === studentId && r["till_fält_id"].startsWith(p))
          .map((r) =>
            urval(r, ["ledtråd_id", "från_svar_id", "till_fält_id", "Text", "Status", "Blev_svar_id", "Källa"]),
          ),
      });
    },
  );

  server.registerTool(
    "skriv_svar",
    {
      title: "Lägg till svar",
      description:
        "Lägger till ett eller flera svar i ett fält, ett per rad, med studentens egna ord. Skriver aldrig över. " +
        "Bekräfta med studenten först om det är din tolkning.",
      inputSchema: {
        falt_id: z.string().describe("Fältets fält_id, t.ex. who.me.styrkor"),
        texter: z.array(z.string().min(1)).min(1).max(20).describe("En tanke per text"),
        kalla: z.string().describe("Din tjänst, t.ex. claude eller chatgpt"),
      },
      annotations: skriv,
    },
    async ({ falt_id, texter, kalla }) => {
      if (!(await faltIds()).has(falt_id)) return fel(`Fältet ${falt_id} finns inte. Kolla las_falt.`);
      const svar = await db.read(SVAR);
      const ny = nextId(svar, "svar_id", `${studentId}-`);
      const nu = stamp();
      const skapade: string[] = [];
      for (const text of texter) {
        const id = ny();
        await db.append(SVAR, {
          svar_id: id,
          student_id: studentId,
          "fält_id": falt_id,
          Text: text.trim(),
          "Källa": kalla.toLowerCase(),
          Skapad: nu,
          "Ändrad": nu,
        });
        skapade.push(id);
      }
      return json({ skapade, falt_id });
    },
  );

  server.registerTool(
    "foresla_ledtrad",
    {
      title: "Föreslå ledtråd",
      description:
        "Sparar en iakttagelse som pekar mot ett senare fält, med status förslag. Fråga inte om den nu, följ samtalet.",
      inputSchema: {
        till_falt_id: z.string(),
        text: z.string().min(1),
        fran_svar_id: z
          .string()
          .optional()
          .describe("Svaret ledtråden kommer från, om något: ett id som skriv_svar har returnerat. Gissa aldrig."),
        kalla: z.string(),
      },
      annotations: skriv,
    },
    async ({ till_falt_id, text, fran_svar_id, kalla }) => {
      if (!(await faltIds()).has(till_falt_id)) return fel(`Fältet ${till_falt_id} finns inte. Kolla las_falt.`);
      const fran = fran_svar_id ? await egetSvar(fran_svar_id) : undefined;
      if (fran_svar_id && !fran) return okantSvar(fran_svar_id);
      const rows = await db.read(LEDTRADAR);
      const id = nextId(rows, "ledtråd_id", `${studentId}-L`)();
      const nu = stamp();
      await db.append(LEDTRADAR, {
        "ledtråd_id": id,
        student_id: studentId,
        "från_svar_id": fran_svar_id ?? "",
        "till_fält_id": till_falt_id,
        Text: text.trim(),
        Status: "förslag",
        "Källa": kalla.toLowerCase(),
        Skapad: nu,
        "Ändrad": nu,
      });
      // Texten på källsvaret skickas tillbaka så att modellen ser om kopplingen stämmer.
      return json({ skapad: id, fran_svar_id: fran_svar_id ?? "", fran_text: fran?.Text ?? "" });
    },
  );

  server.registerTool(
    "uppdatera_ledtrad",
    {
      title: "Avgör ledtråd",
      description:
        "Sätter status på en av studentens ledtrådar: bekräftad (skriv först svaret med skriv_svar och ange blev_svar_id) eller avfärdad. Inget raderas.",
      inputSchema: {
        ledtrad_id: z.string(),
        status: z.enum(["bekräftad", "avfärdad"]),
        blev_svar_id: z.string().optional(),
      },
      annotations: { ...skriv, idempotentHint: true },
    },
    async ({ ledtrad_id, status, blev_svar_id }) => {
      const rows = await db.read(LEDTRADAR);
      const r = rows.find((r) => r["ledtråd_id"] === ledtrad_id && r["student_id"] === studentId);
      if (!r) return fel(`Hittar ingen ledtråd ${ledtrad_id} för den här studenten.`);
      if (blev_svar_id && !(await egetSvar(blev_svar_id))) return okantSvar(blev_svar_id);
      const values: Record<string, string> = { Status: status, "Ändrad": stamp() };
      if (blev_svar_id) values["Blev_svar_id"] = blev_svar_id;
      await db.update(LEDTRADAR, Number(r._rad), values);
      return json({ ledtrad_id, status });
    },
  );


  async function logga(rader: { flik: string; id: string; kolumn: string; fore: string; efter: string }[], orsak: string, kalla: string) {
    const nu = stamp();
    for (const r of rader) {
      await db.append(ANDRINGAR, {
        Tid: nu, student_id: studentId, Flik: r.flik, id: r.id, Kolumn: r.kolumn, "Före": r.fore, Efter: r.efter,
        Orsak: orsak.trim(), "Källa": kalla.toLowerCase(),
      });
    }
  }

  server.registerTool(
    "ratta_svar",
    {
      title: "Rätta eller dölj svar",
      description:
        "Rättar ett av studentens svar: ny text, flytt till ett annat fält, eller dölj (ta bort) det. Id:t behålls, så lappen i FigJam " +
        "följer med. Inget raderas, före och efter loggas. Bara när studenten har bett om det eller bekräftat det.",
      inputSchema: {
        svar_id: z.string(),
        ny_text: z.string().min(1).optional(),
        nytt_falt_id: z.string().optional(),
        dolj: z.boolean().optional().describe("true döljer svaret (studenten tar bort det), false visar det igen"),
        orsak: z.string().min(1).describe("Kort, med studentens ord om möjligt"),
        kalla: z.string(),
      },
      annotations: { ...skriv, idempotentHint: true },
    },
    async ({ svar_id, ny_text, nytt_falt_id, dolj, orsak, kalla }) => {
      const r = await egetSvar(svar_id);
      if (!r) return fel(`Hittar inget svar ${svar_id} för den här studenten. Kolla las_svar.`);
      if (nytt_falt_id && !(await faltIds()).has(nytt_falt_id)) return fel(`Fältet ${nytt_falt_id} finns inte. Kolla las_falt.`);
      const andr: Record<string, string> = {};
      if (ny_text !== undefined && ny_text.trim() !== r.Text) andr.Text = ny_text.trim();
      if (nytt_falt_id && nytt_falt_id !== r["fält_id"]) andr["fält_id"] = nytt_falt_id;
      if (dolj !== undefined && dolj !== dold(r)) andr.Dold = dolj ? "ja" : "";
      if (!Object.keys(andr).length) return fel("Inget att ändra: ange ny_text, nytt_falt_id eller dolj som skiljer sig från det som står.");
      await db.update(SVAR, Number(r._rad), { ...andr, "Ändrad": stamp() });
      await logga(
        Object.entries(andr).map(([k, v]) => ({ flik: SVAR, id: svar_id, kolumn: k, fore: r[k] ?? "", efter: v })),
        orsak,
        kalla,
      );
      return json({
        svar_id,
        andrat: andr,
        figjam: andr.Dold === "ja"
          ? "Ta bort lappen med det här id:t från tavlan."
          : "Uppdatera lappen med det här id:t (text, eller flytta den till det nya fältet).",
      });
    },
  );

  server.registerTool(
    "ratta_ledtrad",
    {
      title: "Rätta ledtråd",
      description:
        "Rättar en av studentens ledtrådar: text, vilket svar den kommer från (fran_svar_id, tom sträng tar bort kopplingen) " +
        "eller vilket fält den pekar mot. Status ändras med uppdatera_ledtrad. Före och efter loggas.",
      inputSchema: {
        ledtrad_id: z.string(),
        text: z.string().min(1).optional(),
        fran_svar_id: z.string().optional(),
        till_falt_id: z.string().optional(),
        orsak: z.string().min(1),
        kalla: z.string(),
      },
      annotations: { ...skriv, idempotentHint: true },
    },
    async ({ ledtrad_id, text, fran_svar_id, till_falt_id, orsak, kalla }) => {
      const rows = await db.read(LEDTRADAR);
      const r = rows.find((x) => x["ledtråd_id"] === ledtrad_id && x["student_id"] === studentId);
      if (!r) return fel(`Hittar ingen ledtråd ${ledtrad_id} för den här studenten.`);
      if (fran_svar_id && !(await egetSvar(fran_svar_id))) return okantSvar(fran_svar_id);
      if (till_falt_id && !(await faltIds()).has(till_falt_id)) return fel(`Fältet ${till_falt_id} finns inte. Kolla las_falt.`);
      const andr: Record<string, string> = {};
      if (text !== undefined && text.trim() !== r.Text) andr.Text = text.trim();
      if (fran_svar_id !== undefined && fran_svar_id !== r["från_svar_id"]) andr["från_svar_id"] = fran_svar_id;
      if (till_falt_id && till_falt_id !== r["till_fält_id"]) andr["till_fält_id"] = till_falt_id;
      if (!Object.keys(andr).length) return fel("Inget att ändra.");
      await db.update(LEDTRADAR, Number(r._rad), { ...andr, "Ändrad": stamp() });
      await logga(
        Object.entries(andr).map(([k, v]) => ({ flik: LEDTRADAR, id: ledtrad_id, kolumn: k, fore: r[k] ?? "", efter: v })),
        orsak,
        kalla,
      );
      const fran = andr["från_svar_id"] ? await egetSvar(andr["från_svar_id"]) : undefined;
      return json({ ledtrad_id, andrat: andr, fran_text: fran?.Text ?? "" });
    },
  );

  server.registerTool(
    "jamfor_tavla",
    {
      title: "Jämför FigJam med databasen",
      description:
        "Skicka alla lappar i studentens FigJam (utom platshållare): nod-id, id ur plugindata (svar_id/ledtrad_id), " +
        "fältets falt_id och texten. Svaret säger vad som skiljer och vad du ska göra: dubbletter som ärvt id, lappar utan id, " +
        "ändrad text, flyttade lappar och rader som saknar lapp. Ändrar ingenting själv.",
      inputSchema: {
        lappar: z
          .array(
            z.object({
              nod: z.string().optional(),
              id: z.string().optional(),
              falt_id: z.string().optional(),
              text: z.string(),
            }),
          )
          .max(1000),
      },
      annotations: las,
    },
    async ({ lappar }) => {
      const [svar, ledtradar] = await Promise.all([db.read(SVAR), db.read(LEDTRADAR)]);
      return json(jamforTavla(studentId, svar, ledtradar, lappar));
    },
  );

  server.registerTool(
    "markera_klar",
    {
      title: "Markera del som klar",
      description:
        "Studentens egen bedömning av att en del (canvas) känns klar, eller öppen igen. Bara när studenten säger det. " +
        "Ett svar räcker om det är rätt svar, antalet spelar ingen roll.",
      inputSchema: {
        canvas_id: z.string().describe('T.ex. "who.me" eller "projekt.brief"'),
        status: z.enum(["klar", "öppen"]),
        kommentar: z.string().optional().describe("Varför den känns klar, med studentens ord"),
        kalla: z.string(),
      },
      annotations: { ...skriv, idempotentHint: true },
    },
    async ({ canvas_id, status, kommentar, kalla }) => {
      const canvasar = new Set((await db.read("Fält")).map((r) => r["canvas_id"]).filter(Boolean));
      if (!canvasar.has(canvas_id)) return fel(`Delen ${canvas_id} finns inte. Giltiga: ${[...canvasar].join(", ")}`);
      const rows = await db.read(KLART);
      const r = rows.find((x) => x["student_id"] === studentId && x["canvas_id"] === canvas_id);
      const values = { Status: status, Kommentar: (kommentar ?? "").trim(), "Källa": kalla.toLowerCase(), "Ändrad": stamp() };
      if (r) await db.update(KLART, Number(r._rad), values);
      else await db.append(KLART, { student_id: studentId, canvas_id, ...values });
      return json({ canvas_id, status });
    },
  );

  server.registerTool(
    "lamna_synpunkt",
    {
      title: "Lämna synpunkt",
      description:
        "Sparar studentens synpunkt på kursen, verktyget eller samtalet till lärarna (fel, förslag, fråga, beröm). " +
        "Med studentens ord. Fråga först om den ska skickas.",
      inputSchema: {
        text: z.string().min(1).max(4000),
        typ: z.enum(["fel", "förslag", "fråga", "beröm", "övrigt"]),
        kalla: z.string(),
      },
      annotations: skriv,
    },
    async ({ text, typ, kalla }) => {
      const id = await nySynpunkt(db, studentId, text, typ, kalla);
      return json({ sparad: id, till: "lärarna" });
    },
  );

  if (lankar) {
    server.registerTool(
      "mina_lankar",
      {
        title: "Studentens länkar",
        description:
          "Studentens personliga länkar: startsidan (studentens dashboard: var hen står per del, vägarna framåt och testerna " +
          "Big Five, RIASEC, värdekort för Me Canvas spår 3) och Andras bild " +
          "(skickas till buddyn och en person utanför Berghs). Resultaten skrivs direkt till databasen.",
        inputSchema: {},
        annotations: las,
      },
      async () => {
        const l = await lankar();
        return json({
          startsida: l.test,
          testsida: l.test, // samma sida som startsida, kvar för äldre instruktioner
          andras_bild: l.andra,
          export: l.export,
          meddelande_till_andra:
            "Hej! I en kurs på Berghs ska jag ta reda på hur andra ser mig. Det tar ungefär 5 minuter. " +
            "Var ärlig, det hjälper mig mer än att vara snäll, och det bedöms inte. " + l.andra,
          figjam: 'Lägg länkarna i en sektion "Mina länkar" i studentens FigJam, bredvid starten.',
        });
      },
    );
  }

  server.registerTool(
    "exportera",
    {
      title: "Exportera snapshot",
      description:
        "En snapshot av allt studenten har i databasen som Markdown: kreativa briefen först, sedan svaren per canvas. " +
        "Använd när studenten vill ha en export eller bygga en presentation.",
      inputSchema: {},
      annotations: las,
    },
    async () => {
      const snap = await lasSnapshot(db, studentId, karta);
      if (!snap) return fel("Studenten finns inte i databasen.");
      return { content: [{ type: "text", text: snapshotMarkdown(snap) }] };
    },
  );

  server.registerPrompt(
    "intervju",
    { title: "Fortsätt intervjun", description: "Läser kartan och dina svar och fortsätter där ni slutade." },
    () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: "Läs kurskartan (grund) och mina svar i databasen. Säg kort var jag står och ställ sedan en fråga i taget.",
          },
        },
      ],
    }),
  );

  return server;
}
