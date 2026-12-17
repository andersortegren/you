import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { byggServer } from "../src/server.ts";
import { studentNyckel } from "../src/auth.ts";
import type { Db, Row } from "../src/sheets.ts";

const karta = readFileSync(new URL("../../kurs-karta.md", import.meta.url), "utf8");

class FakeDb implements Db {
  tabs: Record<string, { header: string[]; rows: string[][] }> = {
    "Fält": {
      header: ["fält_id", "canvas_id", "Nr", "Namn", "Fråga"],
      rows: [
        ["who.me.styrkor", "who.me", "1", "Styrkor", "Vad är du bra på?"],
        ["what.target.roll", "what.target", "3b", "Roll", "Hur ser vardagen ut?"],
      ],
    },
    Svar: {
      header: ["svar_id", "student_id", "fält_id", "Text", "Rad", "Kolumn", "Källa", "Skapad", "Ändrad", "Dold"],
      rows: [["annan-0001", "annan", "who.me.styrkor", "Hemligt", "", "", "claude", "", ""]],
    },
    "Ändringar": { header: ["Tid", "student_id", "Flik", "id", "Kolumn", "Före", "Efter", "Orsak", "Källa"], rows: [] },
    Synpunkter: { header: ["synpunkt_id", "student_id", "Typ", "Text", "Källa", "Skapad", "Status"], rows: [] },
    Klart: { header: ["student_id", "canvas_id", "Status", "Kommentar", "Källa", "Ändrad"], rows: [] },
    "Ledtrådar": {
      header: ["ledtråd_id", "student_id", "från_svar_id", "till_fält_id", "Text", "Status", "Blev_svar_id", "Källa", "Skapad", "Ändrad"],
      rows: [],
    },
  };
  async read(tab: string): Promise<Row[]> {
    const t = this.tabs[tab];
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
    for (const [k, val] of Object.entries(v)) t.rows[rad - 2][t.header.indexOf(k)] = val;
  }
}

async function klient(db: Db) {
  // Kör över riktig Streamable HTTP-transport, som i Workern.
  const fetchImpl = async (input: any, init?: any) => {
    const server = byggServer({ studentId: "pilot", karta, db });
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    return transport.handleRequest(new Request(input, init));
  };
  const { StreamableHTTPClientTransport } = await import("@modelcontextprotocol/sdk/client/streamableHttp.js");
  const c = new Client({ name: "test", version: "1" });
  await c.connect(new StreamableHTTPClientTransport(new URL("http://x/mcp/pilot/k"), { fetch: fetchImpl as any }));
  return c;
}
const txt = (r: any) => r.content[0].text as string;

test("verktyg och karta", async () => {
  const c = await klient(new FakeDb());
  const tools = (await c.listTools()).tools.map((t) => t.name).sort();
  assert.deepEqual(tools, [
    "exportera", "foresla_ledtrad", "jamfor_tavla", "lamna_synpunkt", "las_falt", "las_karta", "las_svar", "markera_klar",
    "ratta_ledtrad", "ratta_svar", "skriv_svar", "uppdatera_ledtrad",
  ]);
  assert.match(txt(await c.callTool({ name: "las_karta", arguments: {} })), /## 5\. När är en del klar\?/);
  const me = txt(await c.callTool({ name: "las_karta", arguments: { avsnitt: "who.me" } }));
  assert.match(me, /^### who\.me · Me Canvas/);
  assert.doesNotMatch(me, /what\.target · Target/);
  const bad = await c.callTool({ name: "las_karta", arguments: { avsnitt: "nope" } });
  assert.equal(bad.isError, true);
});

test("skriva och läsa, bara egna rader", async () => {
  const db = new FakeDb();
  const c = await klient(db);
  const r = JSON.parse(txt(await c.callTool({ name: "skriv_svar", arguments: { falt_id: "who.me.styrkor", texter: ["Förklarar saker", "Ser mönster"], kalla: "ChatGPT" } })));
  assert.deepEqual(r.skapade, ["pilot-0001", "pilot-0002"]);
  const fel = await c.callTool({ name: "skriv_svar", arguments: { falt_id: "finns.inte", texter: ["x"], kalla: "claude" } });
  assert.equal(fel.isError, true);
  const l = JSON.parse(txt(await c.callTool({ name: "foresla_ledtrad", arguments: { till_falt_id: "what.target.roll", text: "Vill leda", fran_svar_id: "pilot-0001", kalla: "claude" } })));
  assert.equal(l.skapad, "pilot-L0001");
  assert.equal(l.fran_text, "Förklarar saker");
  // Id som inte finns, eller som är en annan students, stoppas.
  for (const id of ["pilot-0009", "annan-0001"]) {
    const g = await c.callTool({ name: "foresla_ledtrad", arguments: { till_falt_id: "what.target.roll", text: "x", fran_svar_id: id, kalla: "claude" } });
    assert.equal(g.isError, true, id);
  }
  const g2 = await c.callTool({ name: "uppdatera_ledtrad", arguments: { ledtrad_id: "pilot-L0001", status: "bekräftad", blev_svar_id: "pilot-0003" } });
  assert.equal(g2.isError, true);
  await c.callTool({ name: "skriv_svar", arguments: { falt_id: "what.target.roll", texter: ["Leda team"], kalla: "claude" } });
  await c.callTool({ name: "uppdatera_ledtrad", arguments: { ledtrad_id: "pilot-L0001", status: "bekräftad", blev_svar_id: "pilot-0003" } });
  const s = JSON.parse(txt(await c.callTool({ name: "las_svar", arguments: {} })));
  assert.equal(s.svar.length, 3);
  assert.equal(s.svar[0]["Källa"], "chatgpt");
  assert.deepEqual(s.antal_per_canvas, { "who.me": 2, "what.target": 1 });
  assert.equal(s.ledtradar[0].Status, "bekräftad");
  assert.ok(!JSON.stringify(s).includes("Hemligt"));
});

test("rätta, dölja och logga", async () => {
  const db = new FakeDb();
  const c = await klient(db);
  await c.callTool({ name: "skriv_svar", arguments: { falt_id: "who.me.styrkor", texter: ["Förklarar sakr", "Fel fält", "Ta bort"], kalla: "claude" } });
  const r1 = JSON.parse(txt(await c.callTool({ name: "ratta_svar", arguments: { svar_id: "pilot-0001", ny_text: "Förklarar saker", orsak: "stavfel", kalla: "claude" } })));
  assert.deepEqual(r1.andrat, { Text: "Förklarar saker" });
  await c.callTool({ name: "ratta_svar", arguments: { svar_id: "pilot-0002", nytt_falt_id: "what.target.roll", orsak: "fel fält", kalla: "claude" } });
  await c.callTool({ name: "ratta_svar", arguments: { svar_id: "pilot-0003", dolj: true, orsak: "vill inte ha den", kalla: "claude" } });
  // Andras svar, okända fält och ingen ändring stoppas.
  for (const a of [
    { svar_id: "annan-0001", ny_text: "x" }, { svar_id: "pilot-0001", nytt_falt_id: "finns.inte" }, { svar_id: "pilot-0001", ny_text: "Förklarar saker" },
  ]) assert.equal((await c.callTool({ name: "ratta_svar", arguments: { ...a, orsak: "x", kalla: "claude" } })).isError, true, JSON.stringify(a));
  const s = JSON.parse(txt(await c.callTool({ name: "las_svar", arguments: {} })));
  assert.deepEqual(s.svar.map((x: any) => [x.svar_id, x["fält_id"], x.Text]), [
    ["pilot-0001", "who.me.styrkor", "Förklarar saker"], ["pilot-0002", "what.target.roll", "Fel fält"],
  ]);
  assert.equal(s.dolda_svar, 1);
  assert.equal(db.tabs.Svar.rows.length, 4); // inget raderat
  const logg = db.tabs["Ändringar"].rows.map((r) => [r[3], r[4], r[5], r[6]]);
  assert.deepEqual(logg, [
    ["pilot-0001", "Text", "Förklarar sakr", "Förklarar saker"], ["pilot-0002", "fält_id", "who.me.styrkor", "what.target.roll"], ["pilot-0003", "Dold", "", "ja"],
  ]);
  // Ledtråd med fel koppling rättas.
  await c.callTool({ name: "foresla_ledtrad", arguments: { till_falt_id: "what.target.roll", text: "Förklarar", fran_svar_id: "pilot-0002", kalla: "claude" } });
  const l = JSON.parse(txt(await c.callTool({ name: "ratta_ledtrad", arguments: { ledtrad_id: "pilot-L0001", fran_svar_id: "pilot-0001", orsak: "fel svar", kalla: "claude" } })));
  assert.equal(l.fran_text, "Förklarar saker");
  assert.equal((await c.callTool({ name: "ratta_ledtrad", arguments: { ledtrad_id: "pilot-L0001", fran_svar_id: "annan-0001", orsak: "x", kalla: "c" } })).isError, true);
});

test("klar, synpunkt och tavlan", async () => {
  const db = new FakeDb();
  const c = await klient(db);
  await c.callTool({ name: "markera_klar", arguments: { canvas_id: "who.me", status: "klar", kommentar: "Rotpassionen sitter", kalla: "claude" } });
  await c.callTool({ name: "markera_klar", arguments: { canvas_id: "who.me", status: "klar", kommentar: "Nu sitter den", kalla: "claude" } });
  assert.equal(db.tabs.Klart.rows.length, 1);
  assert.equal((await c.callTool({ name: "markera_klar", arguments: { canvas_id: "nej", status: "klar", kalla: "c" } })).isError, true);
  const s = JSON.parse(txt(await c.callTool({ name: "las_svar", arguments: {} })));
  assert.deepEqual(s.klara_delar, [{ canvas_id: "who.me", Kommentar: "Nu sitter den", "Ändrad": s.klara_delar[0]["Ändrad"] }]);
  const sp = JSON.parse(txt(await c.callTool({ name: "lamna_synpunkt", arguments: { text: "Länken krånglade", typ: "fel", kalla: "claude" } })));
  assert.equal(sp.sparad, "pilot-S0001");

  await c.callTool({ name: "skriv_svar", arguments: { falt_id: "who.me.styrkor", texter: ["Ser mönster", "Lyssnar", "Skissar"], kalla: "claude" } });
  const lappar = [
    { nod: "1", id: "pilot-0001", falt_id: "who.me.styrkor", text: "Ser mönster" },
    { nod: "2", id: "pilot-0001", falt_id: "who.me.styrkor", text: "Ser mönster" }, // kopia
    { nod: "3", id: "pilot-0001", falt_id: "who.me.styrkor", text: "Leder workshops" }, // ny tanke, ärvt id
    { nod: "4", id: "pilot-0002", falt_id: "what.target.roll", text: "Lyssnar noga" }, // ändrad och flyttad
    { nod: "5", falt_id: "who.me.styrkor", text: "Skrev själv" },
    { nod: "6", id: "annan-0001", text: "Hemligt" },
  ];
  const t = JSON.parse(txt(await c.callTool({ name: "jamfor_tavla", arguments: { lappar } })));
  const typ = (n: string) => t.atgarder.filter((a: any) => a.nod === n).map((a: any) => a.typ).sort();
  assert.deepEqual(typ("2"), ["dubblett_kopia"]);
  assert.deepEqual(typ("3"), ["dubblett_ny"]);
  assert.deepEqual(typ("4"), ["flyttad", "text_andrad"]);
  assert.deepEqual(typ("5"), ["utan_id_ny"]);
  assert.deepEqual(typ("6"), ["okant_id"]);
  assert.deepEqual(t.atgarder.filter((a: any) => a.typ === "saknar_lapp").map((a: any) => a.id), ["pilot-0003"]);
  assert.equal(t.sammanfattning.i_synk, 0);
  // En lapp utan id med samma text som en rad utan lapp paras ihop.
  const t2 = JSON.parse(txt(await c.callTool({ name: "jamfor_tavla", arguments: { lappar: [{ nod: "9", text: "  skissar " }] } })));
  assert.deepEqual(t2.atgarder.find((a: any) => a.nod === "9"), { ...t2.atgarder.find((a: any) => a.nod === "9"), typ: "utan_id_matchar", id: "pilot-0003" });
});

test("nyckel är stabil och per student", async () => {
  const a = await studentNyckel("s", "pilot");
  assert.equal(a, await studentNyckel("s", "pilot"));
  assert.notEqual(a, await studentNyckel("s", "alice"));
  assert.equal(a.length, 24);
});

test("nyckeln tål olika inklistringar", async () => {
  const { pemToDer } = await import("../src/google.ts");
  const { generateKeyPairSync } = await import("node:crypto");
  const pem = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" }) as string;
  const json = JSON.stringify({ client_email: "x@y", private_key: pem });
  const inJson = json.slice(json.indexOf('"-----'), json.lastIndexOf('"') + 1); // med citattecken, bokstavliga \n
  const varianter = [pem, json, inJson, inJson.slice(1, -1), `"private_key": ${inJson},`, pem.replace(/\n/g, "\\n")];
  const facit = Buffer.from(pemToDer(pem)).toString("hex");
  for (const v of varianter) {
    const der = pemToDer(v);
    assert.equal(Buffer.from(der).toString("hex"), facit, v.slice(0, 40));
    await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  }
});
