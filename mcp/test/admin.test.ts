import { test } from "node:test";
import assert from "node:assert/strict";
import { hantera } from "../src/app.ts";
import { bygg, kontroll, lage, niva } from "../src/admin/data.ts";
import { demoDb } from "./demo-db.ts";

const env = { SHEET_ID: "ark", GOOGLE_SA_EMAIL: "", GOOGLE_SA_KEY: "", LINK_SECRET: "hemlis" };
const get = (path: string) => new Request("https://x.dev" + path);
const karta = "---\nversion: 9.9 (test)\n---\n";

test("läge per del: studenten avgör klar", () => {
  assert.equal(niva(0, false), "tom");
  assert.equal(niva(1, false), "påbörjad");
  assert.equal(niva(40, false), "påbörjad");
  assert.equal(niva(1, true), "klar");
});

test("lärarvyn kräver nyckeln och är bara läsning", async () => {
  const db = demoDb();
  assert.equal((await hantera(get("/larare/fel"), env, db, karta)).status, 403);
  assert.equal((await hantera(get("/larare"), env, db, karta)).status, 403);
  assert.equal((await hantera(new Request("https://x.dev/larare/hemlis", { method: "POST" }), env, db, karta)).status, 405);
  assert.equal((await hantera(get("/larare/hemlis/okand"), env, db, karta)).status, 404);
  assert.equal((await hantera(get("/larare/hemlis/student/finnsinte"), env, db, karta)).status, 404);
});

test("alla sidor renderas", async () => {
  const db = demoDb();
  const sidor: [string, RegExp][] = [
    ["", /Översikt[\s\S]*Ada Berg[\s\S]*student\/ada\/brief/],
    ["/student/ada", /Ada Berg[\s\S]*Kopiera MCP-länk[\s\S]*Me Canvas/],
    ["/aktivitet", /Aktivitet/],
    ["/kurs", /9\.9 \(test\)[\s\S]*Target Canvas/],
    ["/synk", /Synkkontroll/],
    ["/karta", /Kurskartan[\s\S]*9\.9 \(test\)/],
    ["/lankar", /\/mcp\/ada\//],
    ["/synpunkter", /Synpunkter[\s\S]*Connectorn hittade inte min FigJam/],
    ["/backup", /Backup[\s\S]*inte kopplad/],
    ["/backlogg", /Backlogg[\s\S]*Före studentfasen[\s\S]*Gå igenom synpunkterna[\s\S]*Klart \(1\)[\s\S]*Byt Cloudflare-token/],
  ];
  for (const [p, re] of sidor) {
    const r = await hantera(get("/larare/hemlis" + p), env, db, karta);
    assert.equal(r.status, 200, p);
    assert.match(await r.text(), re, p);
  }
  const tsv = await (await hantera(get("/larare/hemlis?format=tsv"), env, db, karta)).text();
  assert.match(tsv, /^student_id\tNamn\tStartsida\tMCP\tTest\tAndras bild\tExport\npilot\t/);
  const csv = await (await hantera(get("/larare/hemlis?format=csv"), env, db, karta)).text();
  assert.match(csv, /"student_id";"Namn"/);
});

test("ersatta och senare projektdelar följs inte upp, golden circle räknas inte", async () => {
  const db = demoDb();
  const d = bygg(...(await Promise.all(["Studenter", "Canvasar", "Fält", "Svar", "Ledtrådar"].map((t) => db.read(t)))) as [any, any, any, any, any]);
  const ids = d.canvasar.map((c) => c.id);
  assert.ok(!ids.includes("projekt.project"));
  assert.ok(!ids.includes("projekt.plan"));
  assert.ok(ids.includes("projekt.brief"));
  assert.ok(!d.canvasar.find((c) => c.id === "who.me")!.falt.some((f) => f.id === "who.me.golden-circle"));
  const pilot = lage(d, d.studenter[0]);
  assert.equal(pilot.tester.bigfive, true);
  assert.equal(pilot.tester.riasec, true);
  assert.equal(pilot.tester.varden, false);
  assert.equal(pilot.tester.andra, 1);
});

test("synkkontrollen hittar avvikelser", async () => {
  const db = demoDb();
  const ren = async () => kontroll(bygg(...(await Promise.all(["Studenter", "Canvasar", "Fält", "Svar", "Ledtrådar"].map((t) => db.read(t)))) as [any, any, any, any, any]));
  assert.deepEqual(await ren(), []);
  db.tabs.Svar.rows.push(["ada-0001", "ada", "who.me.fel", "x", "", "", "claude", "", ""]);
  db.tabs.Svar.rows.push(["okand-0001", "okand", "who.me.styrkor", "", "", "", "claude", "", ""]);
  db.tabs["Ledtrådar"].rows.push(["ada-L0099", "ada", "ada-9999", "who.me.styrkor", "x", "bekräftad", "", "claude", "", ""]);
  db.tabs["Ledtrådar"].rows.push(["ada-L0098", "ada", "bo-0001", "who.me.styrkor", "x", "förslag", "", "claude", "", ""]);
  const typer = new Set((await ren()).map((a) => a.typ));
  for (const t of ["Dubblett-id", "Okänt fält", "Okänd student", "Tom text", "Från-svar finns inte", "Bekräftad utan svar", "Pekar på annan students svar"]) assert.ok(typer.has(t), t);
});

test("briefen skickar vidare till studentens export", async () => {
  const r = await hantera(get("/larare/hemlis/student/bo/brief"), env, demoDb(), karta);
  assert.equal(r.status, 302);
  assert.match(r.headers.get("location")!, /^https:\/\/x\.dev\/test\/bo\/[\w-]+\/export$/);
});

test("kurskartan renderas med ankare per nod", async () => {
  const { readFileSync } = await import("node:fs");
  const riktig = readFileSync(new URL("../../kurs-karta.md", import.meta.url), "utf8");
  const h = await (await hantera(get("/larare/hemlis/karta"), env, demoDb(), riktig)).text();
  for (const id of ["who.me", "what.target", "projekt.brief"]) assert.ok(h.includes(`id="${id}"`), id);
  assert.match(h, /<table>/);
  assert.ok(!h.includes("<script>alert"));
});

test("klar enligt studenten, dolda svar och synpunkter syns på studentsidan", async () => {
  const db = demoDb();
  db.tabs.Svar.header.push("Dold");
  db.tabs.Svar.rows[0][9] = "ja";
  const h = await (await hantera(get("/larare/hemlis/student/pilot"), env, db, karta)).text();
  assert.match(h, /Klar: Rotpassionen sitter/);
  assert.match(h, /Borttagna svar/);
  const o = await (await hantera(get("/larare/hemlis"), env, db, karta)).text();
  assert.match(o, /cell klar">✓ /);
});

test("inloggning med e-post och pinkod", async () => {
  const db = demoDb();
  const kv = new Map<string, string>();
  const BACKUP: any = {
    get: async (k: string) => kv.get(k) ?? null, put: async (k: string, v: string) => void kv.set(k, v), delete: async (k: string) => void kv.delete(k),
    list: async ({ prefix }: { prefix: string }) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name, metadata: { tid: name.slice(7), storlek: kv.get(name)!.length } })), list_complete: true }),
  };
  const e2 = { ...env, ADMIN_INLOGG: "anders@x.se 123456\nerik@y.se:654321", BACKUP };
  // Gamla länken skickar till inloggningen, utan inloggning skickas man till formuläret.
  assert.equal((await hantera(get("/larare/hemlis/kurs"), e2, db, karta)).headers.get("location"), "/larare/kurs");
  assert.equal((await hantera(get("/larare"), e2, db, karta)).headers.get("location"), "/larare/logga-in");
  assert.match(await (await hantera(get("/larare/logga-in"), e2, db, karta)).text(), /Pinkod/);
  const logga = (epost: string, pin: string) =>
    hantera(new Request("https://x.dev/larare/logga-in", { method: "POST", body: new URLSearchParams({ epost, pin }) }), e2, db, karta);
  assert.equal((await logga("anders@x.se", "000000")).status, 401);
  const ok = await logga("Erik@Y.se", "654321");
  assert.equal(ok.status, 303);
  const cookie = ok.headers.get("set-cookie")!.split(";")[0];
  const med = (path: string, init: RequestInit = {}) => hantera(new Request("https://x.dev" + path, { ...init, headers: { cookie } }), e2, db, karta);
  const sida = await med("/larare");
  assert.equal(sida.status, 200);
  assert.match(await sida.text(), /Logga ut[\s\S]*Ada Berg/);
  assert.equal((await med("/larare/student/ada")).status, 200);
  // Backup nu, sedan ladda ner.
  const b = await (await med("/larare/backup", { method: "POST" })).text();
  assert.match(b, /sparad/);
  const namn = [...kv.keys()].find((k) => k.startsWith("backup:"))!.slice(7);
  const fil = JSON.parse(await (await med("/larare/backup/" + encodeURIComponent(namn))).text());
  assert.ok(fil.flikar.some((f: any) => f.flik === "Svar" && f.values.length > 10));
  // Fem fel låser adressen, även med rätt kod.
  for (let i = 0; i < 5; i++) await logga("anders@x.se", "1");
  assert.equal((await logga("anders@x.se", "123456")).status, 401);
  // Byts pinkoden gäller inte cookien längre.
  const e3 = { ...e2, ADMIN_INLOGG: "erik@y.se 111111" };
  const r = await hantera(new Request("https://x.dev/larare", { headers: { cookie } }), e3, db, karta);
  assert.equal(r.headers.get("location"), "/larare/logga-in");
});

test("backloggen: lägga till, bocka av och öppna igen", async () => {
  const db = demoDb();
  const post = (f: Record<string, string>) =>
    hantera(new Request("https://x.dev/larare/hemlis/backlogg", { method: "POST", body: new URLSearchParams(f) }), env, db, karta);
  let r = await post({ gor: "ny", text: "Skriva mejlet till klassen", grupp: "Studentfasen" });
  assert.equal(r.status, 303);
  assert.match(r.headers.get("location")!, /\/larare\/hemlis\/backlogg\?ok=/);
  const rad = db.tabs.Backlogg.rows.at(-1)!;
  assert.deepEqual(rad.slice(0, 4), ["B0003", "Skriva mejlet till klassen", "Studentfasen", "öppen"]);
  assert.equal((await post({ gor: "ny", text: "  " })).status, 400);
  assert.equal((await post({ gor: "klar", id: "B0003" })).status, 303);
  assert.equal(db.tabs.Backlogg.rows.at(-1)![3], "klar");
  assert.ok(db.tabs.Backlogg.rows.at(-1)![6]);
  assert.equal((await post({ gor: "oppna", id: "B0002" })).status, 303);
  assert.deepEqual(db.tabs.Backlogg.rows[1].slice(3), ["öppen", "2026-12-17 13:00", "", "", ""]);
  assert.equal((await post({ gor: "klar", id: "B9999" })).status, 400);
  const sida = await (await hantera(get("/larare/hemlis/backlogg"), env, db, karta)).text();
  assert.match(sida, /Studentfasen[\s\S]*Byt Cloudflare-token/);
  delete (db.tabs as any).Backlogg;
  assert.match(await (await hantera(get("/larare/hemlis/backlogg"), env, db, karta)).text(), /finns inte i databasen/);
});
