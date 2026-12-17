// Jämför lapparna i studentens FigJam med databasen och säger vad som ska göras med varje avvikelse.
// Ren funktion: modellen läser tavlan med Figma-connectorn och skickar lapparna hit (verktyget jamfor_tavla).
// Databasen vinner alltid, men det som bara finns på tavlan kan vara studentens egna tankar och tas upp, inte kastas.

import type { Row } from "./sheets.ts";

export interface Lapp {
  nod?: string; // FigJam-nodens id, så att modellen hittar tillbaka till lappen
  id?: string; // svar_id eller ledtrad_id ur plugindata (eller lagernamnet)
  falt_id?: string; // fältet lappen ligger i (sektionens plugindata falt_id)
  text: string;
}

export type Typ =
  | "dubblett_kopia" // samma id och samma text som en annan lapp: en kopia
  | "dubblett_ny" // samma id men annan text: en ny tanke som ärvt id när lappen duplicerades
  | "utan_id_matchar" // lapp utan id vars text redan finns i databasen utan lapp
  | "utan_id_ny" // lapp utan id: studenten har skrivit själv på tavlan
  | "okant_id" // id som inte finns bland studentens rader
  | "text_andrad" // lappens text skiljer sig från databasen
  | "flyttad" // lappen ligger i ett annat fält än i databasen
  | "dold_i_databasen" // svaret är dolt men lappen finns kvar
  | "saknar_lapp"; // raden finns i databasen men inte på tavlan

export interface Atgard {
  typ: Typ;
  nod?: string;
  id?: string;
  falt_id?: string;
  text: string;
  databasen?: string; // det som står i databasen, när det skiljer sig
  gor: string;
}

const GOR: Record<Typ, string> = {
  dubblett_kopia: "Ta bort kopian på tavlan (samma text som originalet). Databasen ändras inte.",
  dubblett_ny:
    "En ny tanke som ärvt id:t när lappen duplicerades. Bekräfta med studenten, skriv den med skriv_svar (Källa figjam) och sätt det nya id:t som plugindata och lagernamn på just den här lappen.",
  utan_id_matchar: "Samma text finns redan i databasen utan lapp. Sätt id:t som plugindata och lagernamn på lappen, inget nytt svar.",
  utan_id_ny:
    "Studenten har skrivit själv på tavlan. Fråga om den ska med, skriv den med skriv_svar (Källa figjam) och sätt id:t på lappen. Vill studenten inte ha den: låt den ligga, utan id.",
  okant_id:
    "Id:t finns inte bland studentens rader (t.ex. kopierad från mallen eller någon annan). Behandla som en lapp utan id: fråga, skriv med skriv_svar och ersätt id:t.",
  text_andrad:
    "Fråga vilken version som gäller. Lappen: rätta databasen med ratta_svar (ny_text). Databasen: skriv tillbaka databasens text på lappen.",
  flyttad: "Fråga om lappen ska ligga i det nya fältet. Ja: ratta_svar med nytt_falt_id. Nej: flytta tillbaka lappen.",
  dold_i_databasen: "Svaret är borttaget (dolt) i databasen. Ta bort lappen, eller visa svaret igen med ratta_svar (dolj false) om studenten vill.",
  saknar_lapp:
    "Lägg till lappen i rätt fält (regel 8). Har studenten tagit bort lappen med flit: fråga, och dölj svaret med ratta_svar (dolj true).",
};

const norm = (t: string) =>
  (t ?? "").replace(/^\s*ledtråd:\s*/i, "").replace(/\s+/g, " ").trim().toLowerCase();

export function jamforTavla(studentId: string, svar: Row[], ledtradar: Row[], lappar: Lapp[]): {
  sammanfattning: Record<string, number>;
  atgarder: Atgard[];
} {
  const mina = svar.filter((r) => r["student_id"] === studentId && r["svar_id"]);
  const synliga = new Map(mina.filter((r) => r["Dold"] !== "ja").map((r) => [r["svar_id"], r]));
  const dolda = new Map(mina.filter((r) => r["Dold"] === "ja").map((r) => [r["svar_id"], r]));
  const led = new Map(
    ledtradar.filter((r) => r["student_id"] === studentId && r["ledtråd_id"]).map((r) => [r["ledtråd_id"], r]),
  );
  const ut: Atgard[] = [];
  const add = (typ: Typ, l: Partial<Atgard> & { text: string }) => ut.push({ typ, ...l, gor: GOR[typ] });

  const medText = lappar.filter((l) => norm(l.text));
  const perId = new Map<string, Lapp[]>();
  const utanId: Lapp[] = [];
  for (const l of medText) {
    const id = (l.id ?? "").trim();
    if (!id) utanId.push(l);
    else perId.set(id, [...(perId.get(id) ?? []), l]);
  }

  const paTavlan = new Set<string>();
  for (const [id, ls] of perId) {
    const rad = synliga.get(id);
    const ledRad = led.get(id);
    if (!rad && !ledRad) {
      if (dolda.has(id)) {
        for (const l of ls) add("dold_i_databasen", { nod: l.nod, id, falt_id: l.falt_id, text: l.text });
        continue;
      }
      for (const l of ls) add("okant_id", { nod: l.nod, id, falt_id: l.falt_id, text: l.text });
      continue;
    }
    paTavlan.add(id);
    const facit = rad ? rad["Text"] : ledRad!["Text"];
    // Originalet är lappen med samma text som databasen, annars den första.
    const orig = ls.find((l) => norm(l.text) === norm(facit)) ?? ls[0];
    for (const l of ls) {
      if (l === orig) continue;
      add(norm(l.text) === norm(orig.text) ? "dubblett_kopia" : "dubblett_ny", { nod: l.nod, id, falt_id: l.falt_id, text: l.text });
    }
    if (norm(orig.text) !== norm(facit)) add("text_andrad", { nod: orig.nod, id, falt_id: orig.falt_id, text: orig.text, databasen: facit });
    const dbFalt = rad ? rad["fält_id"] : ledRad!["till_fält_id"];
    if (orig.falt_id && dbFalt && orig.falt_id !== dbFalt) {
      add("flyttad", { nod: orig.nod, id, falt_id: orig.falt_id, text: orig.text, databasen: dbFalt });
    }
  }

  // Lappar utan id: para ihop med en rad som saknar lapp om texten är densamma.
  const utanLapp = new Map([...synliga].filter(([id]) => !paTavlan.has(id)));
  for (const l of utanId) {
    const traff = [...utanLapp.values()].find(
      (r) => norm(r["Text"]) === norm(l.text) && (!l.falt_id || l.falt_id === r["fält_id"]),
    );
    if (traff) {
      utanLapp.delete(traff["svar_id"]);
      add("utan_id_matchar", { nod: l.nod, id: traff["svar_id"], falt_id: traff["fält_id"], text: l.text });
    } else add("utan_id_ny", { nod: l.nod, falt_id: l.falt_id, text: l.text });
  }
  for (const r of utanLapp.values()) add("saknar_lapp", { id: r["svar_id"], falt_id: r["fält_id"], text: r["Text"] });

  const sammanfattning: Record<string, number> = { lappar: medText.length, i_synk: 0 };
  for (const a of ut) sammanfattning[a.typ] = (sammanfattning[a.typ] ?? 0) + 1;
  sammanfattning.i_synk = [...perId.keys()].filter(
    (id) => paTavlan.has(id) && !ut.some((a) => a.id === id && a.typ !== "saknar_lapp"),
  ).length;
  return { sammanfattning, atgarder: ut };
}
