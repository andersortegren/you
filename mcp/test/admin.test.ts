import { test } from "node:test";
import assert from "node:assert/strict";
import { hantera } from "../src/app.ts";
import { bygg, kontroll, lage, niva } from "../src/admin/data.ts";
import { demoDb } from "./demo-db.ts";

const env = { SHEET_ID: "ark", GOOGLE_SA_EMAIL: "", GOOGLE_SA_KEY: "", LINK_SECRET: "hemlis" };
const get = (path: string) => new Request("https://x.dev" + path);
const karta = "---\nversion: 9.9 (test)\n---\n";

test("mättnadsnivåer", () => {
  assert.equal(niva(6, 0, 0), "tom");
  assert.equal(niva(6, 2, 8), "låg");
  assert.equal(niva(6, 3, 5), "mellan");
  assert.equal(niva(6, 5, 12), "hög");
  assert.equal(niva(6, 5, 9), "mellan");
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
    ["/student/ada/brief", /Kreativ brief · Ada Berg/],
    ["/aktivitet", /Aktivitet/],
    ["/kurs", /9\.9 \(test\)[\s\S]*Target Canvas/],
    ["/synk", /Synkkontroll/],
    ["/lankar", /\/mcp\/ada\//],
  ];
  for (const [p, re] of sidor) {
    const r = await hantera(get("/larare/hemlis" + p), env, db, karta);
    assert.equal(r.status, 200, p);
    assert.match(await r.text(), re, p);
  }
  const tsv = await (await hantera(get("/larare/hemlis?format=tsv"), env, db, karta)).text();
  assert.match(tsv, /^student_id\tNamn\tMCP\tTest\tAndras bild\npilot\t/);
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
  const typer = new Set((await ren()).map((a) => a.typ));
  for (const t of ["Dubblett-id", "Okänt fält", "Okänd student", "Tom text", "Från-svar finns inte", "Bekräftad utan svar"]) assert.ok(typer.has(t), t);
});

test("briefen använder underlag när fältet är tomt", async () => {
  const db = demoDb();
  db.tabs.Svar.rows.push(["bo-0900", "bo", "what.target.topp3", "Studio X", "", "", "claude", "2026-12-17 10:00", ""]);
  db.tabs.Svar.rows.push(["bo-0901", "bo", "projekt.brief.roll", "Junior AD", "", "", "claude", "2026-12-17 10:00", ""]);
  const h = await (await hantera(get("/larare/hemlis/student/bo/brief"), env, db, karta)).text();
  assert.match(h, /Underlag, inte bekräftat[^<]*\(från Topp 3\)[\s\S]*Studio X/);
  assert.match(h, /Junior AD/);
});
