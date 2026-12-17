// Lärarvyn: läser hela databasen en gång per sidvisning och räknar fram läget per student och canvas.
// Allt här är rena funktioner utan nätverk, så att det går att testa med en låtsasdatabas.

import { lasValfri, type Db, type Row } from "../sheets.ts";
import { FALT_ANDRA, FALT_TEST, TECKEN, TESTER } from "../test/routes.ts";

export interface Falt {
  id: string;
  canvas: string;
  nr: string;
  namn: string;
  fraga: string;
}

export interface Canvas {
  id: string;
  modul: string;
  namn: string;
  status: string;
  falt: Falt[];
}

export interface Svar {
  id: string;
  student: string;
  falt: string;
  text: string;
  kalla: string;
  skapad: string;
  andrad: string;
}

export interface Ledtrad {
  id: string;
  student: string;
  fran: string;
  till: string;
  text: string;
  status: string;
  blev: string;
  kalla: string;
  skapad: string;
}

export interface Student {
  id: string;
  namn: string;
  grupp: string;
  inriktning: string;
  figjam: string;
}

export interface Synpunkt {
  id: string;
  student: string;
  typ: string;
  text: string;
  kalla: string;
  skapad: string;
  status: string;
}

export interface Andring {
  tid: string;
  student: string;
  flik: string;
  id: string;
  kolumn: string;
  fore: string;
  efter: string;
  orsak: string;
  kalla: string;
}

export interface Data {
  studenter: Student[];
  canvasar: Canvas[]; // bara de som följs upp i kursen, i kursordning
  allaFalt: Map<string, Falt>;
  svar: Svar[]; // synliga svar (Dold är inte ja)
  dolda: Svar[]; // svar som studenten tagit bort
  ledtradar: Ledtrad[];
  klart: Map<string, Map<string, string>>; // student → canvas_id → kommentar, för delar studenten markerat klara
  synpunkter: Synpunkt[];
  andringar: Andring[];
  rader: { svar: Row[]; ledtradar: Row[]; studenter: Row[] }; // råa rader för synkkontrollen
}

export interface Extra {
  klart?: Row[];
  synpunkter?: Row[];
  andringar?: Row[];
}

// Canvasar som inte följs upp i lärarvyn: ersatta, och projektdelarna efter briefen (sker utanför kursen VT27).
const UTANFOR = /^projekt\.(?!brief$)/;

export async function lasAllt(db: Db): Promise<Data> {
  const [st, ca, fa, sv, le, klart, synpunkter, andringar] = await Promise.all([
    db.read("Studenter"),
    db.read("Canvasar"),
    db.read("Fält"),
    db.read("Svar"),
    db.read("Ledtrådar"),
    lasValfri(db, "Klart"),
    lasValfri(db, "Synpunkter"),
    lasValfri(db, "Ändringar"),
  ]);
  return bygg(st, ca, fa, sv, le, { klart, synpunkter, andringar });
}

export function bygg(st: Row[], ca: Row[], fa: Row[], sv: Row[], le: Row[], extra: Extra = {}): Data {
  const allaFalt = new Map<string, Falt>();
  for (const r of fa) {
    if (!r["fält_id"]) continue;
    allaFalt.set(r["fält_id"], {
      id: r["fält_id"], canvas: r["canvas_id"], nr: r["Nr"] ?? "", namn: r["Namn"] || r["fält_id"], fraga: r["Fråga"] ?? "",
    });
  }
  const ersatta = new Set(ca.filter((r) => r["Status"] === "ersatt").map((r) => r["canvas_id"]));
  const canvasar: Canvas[] = [];
  for (const r of ca) {
    const id = r["canvas_id"];
    if (!id || ersatta.has(id) || UTANFOR.test(id) || canvasar.some((c) => c.id === id)) continue;
    const falt = [...allaFalt.values()]
      .filter((f) => f.canvas === id && !/används inte/i.test(f.namn))
      .sort((a, b) => a.nr.localeCompare(b.nr, "sv", { numeric: true }));
    if (!falt.length) continue;
    canvasar.push({ id, modul: r["modul_id"] ?? "", namn: r["Namn"] || id, status: r["Status"] ?? "", falt });
  }
  const studenter = st
    .filter((r) => r["student_id"])
    .map((r) => ({
      id: r["student_id"], namn: r["Namn"] || r["student_id"], grupp: r["Grupp"] ?? "", inriktning: r["Inriktning"] ?? "", figjam: r["FigJam"] ?? "",
    }));
  const allaSvar = sv
    .filter((r) => r["svar_id"] || r["Text"])
    .map((r) => ({
      id: r["svar_id"], student: r["student_id"], falt: r["fält_id"], text: r["Text"], kalla: r["Källa"] ?? "", skapad: r["Skapad"] ?? "", andrad: r["Ändrad"] ?? "",
      dold: r["Dold"] === "ja",
    }));
  const svar = allaSvar.filter((r) => !r.dold).map(({ dold: _, ...r }) => r);
  const dolda = allaSvar.filter((r) => r.dold).map(({ dold: _, ...r }) => r);
  const klart = new Map<string, Map<string, string>>();
  for (const r of extra.klart ?? []) {
    if (r["Status"] !== "klar" || !r["student_id"]) continue;
    if (!klart.has(r["student_id"])) klart.set(r["student_id"], new Map());
    klart.get(r["student_id"])!.set(r["canvas_id"], r["Kommentar"] ?? "");
  }
  const synpunkter = (extra.synpunkter ?? [])
    .filter((r) => r["Text"])
    .map((r) => ({
      id: r["synpunkt_id"] ?? "", student: r["student_id"] ?? "", typ: r["Typ"] ?? "", text: r["Text"], kalla: r["Källa"] ?? "",
      skapad: r["Skapad"] ?? "", status: r["Status"] || "ny",
    }));
  const andringar = (extra.andringar ?? [])
    .filter((r) => r["id"])
    .map((r) => ({
      tid: r["Tid"] ?? "", student: r["student_id"] ?? "", flik: r["Flik"] ?? "", id: r["id"], kolumn: r["Kolumn"] ?? "",
      fore: r["Före"] ?? "", efter: r["Efter"] ?? "", orsak: r["Orsak"] ?? "", kalla: r["Källa"] ?? "",
    }));
  const ledtradar = le
    .filter((r) => r["ledtråd_id"] || r["Text"])
    .map((r) => ({
      id: r["ledtråd_id"], student: r["student_id"], fran: r["från_svar_id"] ?? "", till: r["till_fält_id"] ?? "", text: r["Text"],
      status: r["Status"] || "förslag", blev: r["Blev_svar_id"] ?? "", kalla: r["Källa"] ?? "", skapad: r["Skapad"] ?? "",
    }));
  return {
    studenter, canvasar, allaFalt, svar, dolda, ledtradar, klart, synpunkter, andringar,
    rader: { svar: sv, ledtradar: le, studenter: st },
  };
}

// ---------- Läge per del ----------

export type Niva = "tom" | "påbörjad" | "klar";

/**
 * Om en del är klar avgör studenten själv (verktyget markera_klar, fliken Klart). En enda ren insikt kan räcka,
 * så antalet svar säger inget om kvalitet. Här skiljer vi bara på tom, påbörjad och klar enligt studenten.
 */
export function niva(antal: number, klar: boolean): Niva {
  if (klar) return "klar";
  return antal === 0 ? "tom" : "påbörjad";
}

export interface CanvasLage {
  canvas: Canvas;
  antal: number;
  tackta: number;
  niva: Niva;
  kommentar: string; // studentens egen motivering när delen markerats klar
  oppnaLedtradar: number;
}

export interface Tester {
  bigfive: boolean;
  riasec: boolean;
  varden: boolean;
  andra: number; // antal personer som svarat på Andras bild
}

export interface StudentLage {
  student: Student;
  svar: Svar[];
  ledtradar: Ledtrad[];
  canvasar: CanvasLage[];
  tester: Tester;
  senast: string;
  kallor: Record<string, number>;
  brief: { fyllda: number; av: number; klar: boolean };
  dolda: Svar[];
  synpunkter: Synpunkt[];
  andringar: Andring[];
}

export function lage(d: Data, s: Student): StudentLage {
  const svar = d.svar.filter((r) => r.student === s.id);
  const ledtradar = d.ledtradar.filter((r) => r.student === s.id);
  const perFalt = new Map<string, number>();
  for (const r of svar) perFalt.set(r.falt, (perFalt.get(r.falt) ?? 0) + 1);
  const klara = d.klart.get(s.id) ?? new Map<string, string>();
  const canvasar = d.canvasar.map((c) => {
    const antal = c.falt.reduce((n, f) => n + (perFalt.get(f.id) ?? 0), 0);
    const tackta = c.falt.filter((f) => perFalt.get(f.id)).length;
    const oppnaLedtradar = ledtradar.filter((l) => l.status === "förslag" && l.till.startsWith(c.id + ".")).length;
    return { canvas: c, antal, tackta, niva: niva(antal, klara.has(c.id)), kommentar: klara.get(c.id) ?? "", oppnaLedtradar };
  });
  const test = svar.filter((r) => r.falt === FALT_TEST && r.kalla === "test");
  const har = (t: (typeof TESTER)[number]) => test.some((r) => r.text.startsWith(TECKEN[t]));
  const tester: Tester = {
    bigfive: har("bigfive"),
    riasec: har("riasec"),
    varden: har("varden"),
    // En sammanfattningsrad ("… ser mig så här:") per person som svarat.
    andra: svar.filter((r) => r.falt === FALT_ANDRA && r.kalla === "andra" && / ser mig så här: /.test(r.text)).length,
  };
  const tider = [...svar.map((r) => r.andrad || r.skapad), ...ledtradar.map((l) => l.skapad)].filter(Boolean).sort();
  const kallor: Record<string, number> = {};
  for (const r of svar) kallor[r.kalla || "okänd"] = (kallor[r.kalla || "okänd"] ?? 0) + 1;
  const briefCanvas = canvasar.find((c) => c.canvas.id === "projekt.brief");
  return {
    student: s, svar, ledtradar, canvasar, tester, senast: tider.at(-1) ?? "", kallor,
    brief: { fyllda: briefCanvas?.tackta ?? 0, av: briefCanvas?.canvas.falt.length ?? 0, klar: briefCanvas?.niva === "klar" },
    dolda: d.dolda.filter((r) => r.student === s.id),
    synpunkter: d.synpunkter.filter((r) => r.student === s.id),
    andringar: d.andringar.filter((r) => r.student === s.id),
  };
}

// ---------- Synkkontroll ----------

export interface Avvikelse {
  typ: string;
  rad: string; // "Svar rad 12"
  text: string;
}

export function kontroll(d: Data): Avvikelse[] {
  const ut: Avvikelse[] = [];
  const studenter = new Set(d.studenter.map((s) => s.id));
  const svarIds = new Map<string, number>();
  const svarAgare = new Map<string, string>();
  for (const r of d.rader.svar) {
    if (!r["svar_id"]) continue;
    svarIds.set(r["svar_id"], (svarIds.get(r["svar_id"]) ?? 0) + 1);
    svarAgare.set(r["svar_id"], r["student_id"]);
  }

  for (const r of d.rader.svar) {
    if (!r["svar_id"] && !r["Text"]) continue;
    const var_ = `Svar rad ${r._rad}`;
    const id = r["svar_id"];
    if (!id) ut.push({ typ: "Saknar svar_id", rad: var_, text: r["Text"] });
    else if (svarIds.get(id)! > 1) ut.push({ typ: "Dubblett-id", rad: var_, text: id });
    else if (!id.startsWith(`${r["student_id"]}-`)) ut.push({ typ: "Id matchar inte student", rad: var_, text: `${id} hos ${r["student_id"]}` });
    if (!studenter.has(r["student_id"])) ut.push({ typ: "Okänd student", rad: var_, text: r["student_id"] || "(tom)" });
    if (!d.allaFalt.has(r["fält_id"])) ut.push({ typ: "Okänt fält", rad: var_, text: r["fält_id"] || "(tomt)" });
    if (!r["Text"]?.trim()) ut.push({ typ: "Tom text", rad: var_, text: id });
    if (r["Dold"] && r["Dold"] !== "ja") ut.push({ typ: "Okänt värde i Dold", rad: var_, text: `${id}: ${r["Dold"]} (bara ja eller tomt)` });
  }

  const ledIds = new Map<string, number>();
  for (const r of d.rader.ledtradar) if (r["ledtråd_id"]) ledIds.set(r["ledtråd_id"], (ledIds.get(r["ledtråd_id"]) ?? 0) + 1);
  for (const r of d.rader.ledtradar) {
    if (!r["ledtråd_id"] && !r["Text"]) continue;
    const var_ = `Ledtrådar rad ${r._rad}`;
    const id = r["ledtråd_id"];
    if (!id) ut.push({ typ: "Saknar ledtråd_id", rad: var_, text: r["Text"] });
    else if (ledIds.get(id)! > 1) ut.push({ typ: "Dubblett-id", rad: var_, text: id });
    if (!studenter.has(r["student_id"])) ut.push({ typ: "Okänd student", rad: var_, text: r["student_id"] || "(tom)" });
    if (r["från_svar_id"] && !svarIds.has(r["från_svar_id"])) ut.push({ typ: "Från-svar finns inte", rad: var_, text: r["från_svar_id"] });
    if (r["till_fält_id"] && !d.allaFalt.has(r["till_fält_id"])) ut.push({ typ: "Okänt fält", rad: var_, text: r["till_fält_id"] });
    if (r["Blev_svar_id"] && !svarIds.has(r["Blev_svar_id"])) ut.push({ typ: "Blev-svar finns inte", rad: var_, text: r["Blev_svar_id"] });
    for (const k of ["från_svar_id", "Blev_svar_id"]) {
      const agare = svarAgare.get(r[k]);
      if (agare && agare !== r["student_id"]) ut.push({ typ: "Pekar på annan students svar", rad: var_, text: `${id}: ${k} ${r[k]} tillhör ${agare}` });
    }
    if (r["Status"] === "bekräftad" && !r["Blev_svar_id"]) ut.push({ typ: "Bekräftad utan svar", rad: var_, text: id });
    if (r["Status"] && !["förslag", "bekräftad", "avfärdad"].includes(r["Status"])) ut.push({ typ: "Okänd status", rad: var_, text: r["Status"] });
  }

  const dubbStud = new Map<string, number>();
  for (const s of d.studenter) dubbStud.set(s.id, (dubbStud.get(s.id) ?? 0) + 1);
  for (const r of d.rader.studenter) {
    const id = r["student_id"];
    if (!id) continue;
    const var_ = `Studenter rad ${r._rad}`;
    if (dubbStud.get(id)! > 1) ut.push({ typ: "Dubblett-id", rad: var_, text: id });
    if (!/^[a-z0-9-]+$/.test(id)) ut.push({ typ: "Ogiltigt student_id", rad: var_, text: `${id} (bara a–z, 0–9 och bindestreck)` });
    const faktiskt = [...d.svar, ...d.dolda].filter((s) => s.student === id).length;
    if (r["Antal svar"] !== undefined && r["Antal svar"] !== "" && Number(r["Antal svar"]) !== faktiskt) {
      ut.push({ typ: "Antal svar stämmer inte", rad: var_, text: `${id}: kolumnen säger ${r["Antal svar"]}, Svar har ${faktiskt}` });
    }
  }
  return ut;
}

// ---------- Aktivitet ----------

export interface Handelse {
  tid: string;
  student: string;
  typ: "svar" | "ledtråd" | "rättning" | "synpunkt";
  falt: string;
  text: string;
  kalla: string;
  id: string;
}

export function aktivitet(d: Data, max = 60): Handelse[] {
  const h: Handelse[] = [
    ...d.svar.map((r) => ({ tid: r.skapad, student: r.student, typ: "svar" as const, falt: r.falt, text: r.text, kalla: r.kalla, id: r.id })),
    ...d.ledtradar.map((l) => ({ tid: l.skapad, student: l.student, typ: "ledtråd" as const, falt: l.till, text: l.text, kalla: l.kalla, id: l.id })),
    ...d.andringar.map((a) => ({
      tid: a.tid, student: a.student, typ: "rättning" as const, falt: `${a.id} · ${a.kolumn}`,
      text: a.kolumn === "Dold" ? (a.efter === "ja" ? "Dolde svaret" : "Visade svaret igen") : `${a.fore} → ${a.efter}`, kalla: a.kalla, id: a.id,
    })),
    ...d.synpunkter.map((x) => ({ tid: x.skapad, student: x.student, typ: "synpunkt" as const, falt: x.typ, text: x.text, kalla: x.kalla, id: x.id })),
  ];
  return h
    .filter((x) => x.tid)
    .sort((a, b) => (a.tid < b.tid ? 1 : a.tid > b.tid ? -1 : b.id.localeCompare(a.id)))
    .slice(0, max);
}
