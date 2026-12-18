import { test } from "node:test";
import assert from "node:assert/strict";
import { hantera } from "../src/app.ts";
import { andraNyckel, studentNyckel, testNyckel } from "../src/auth.ts";
import { BIGFIVE } from "../src/test/bigfive-sv.ts";
import { KORT, MINI_IPIP, RIASEC } from "../src/test/fragor.ts";
import { bigFive, riasec, varden, andra, Ogiltigt } from "../src/test/poang.ts";
import type { Db, Row } from "../src/sheets.ts";

class FakeDb implements Db {
  tabs: Record<string, { header: string[]; rows: string[][] }> = {
    Studenter: { header: ["student_id", "Namn"], rows: [["pilot", "Pia Pilot"]] },
    Svar: {
      header: ["svar_id", "student_id", "fält_id", "Text", "Rad", "Kolumn", "Källa", "Skapad", "Ändrad"],
      rows: [["pilot-0001", "pilot", "who.me.styrkor", "Ser mönster", "", "", "claude", "", ""]],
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
  async update() {}
}

const env = { SHEET_ID: "", GOOGLE_SA_EMAIL: "", GOOGLE_SA_KEY: "", LINK_SECRET: "hemlis" };
const req = (path: string, body?: unknown) =>
  new Request("https://x.dev" + path, body === undefined ? {} : { method: "POST", body: JSON.stringify(body) });

test("frågebankerna har rätt storlek", () => {
  assert.equal(BIGFIVE.length, 120);
  for (const d of ["N", "E", "O", "A", "C"]) for (let f = 1; f <= 6; f++)
    assert.equal(BIGFIVE.filter((q) => q[1] === d && q[2] === f).length, 4, `${d}${f}`);
  assert.equal(RIASEC.length, 60);
  assert.equal(new Set(RIASEC.map((r) => r[0])).size, 60);
  assert.equal(KORT.length, 20);
  assert.equal(MINI_IPIP.length, 20);
});

test("Big Five räknar omvända påståenden", () => {
  // Svarar 5 på allt: plus-påståenden ger 5, minus ger 1.
  const { resultat, rader } = bigFive(BIGFIVE.map(() => 5));
  for (const d of ["N", "E", "O", "A", "C"] as const) {
    const plus = BIGFIVE.filter((q) => q[1] === d && q[3] === 1).length;
    assert.equal(resultat[d].summa, plus * 5 + (24 - plus) * 1);
  }
  assert.equal(rader.length, 5);
  assert.match(rader[0], /^Öppenhet \d+\/120 \((låg|mellan|hög)\)\. (Högst: .+ \d+\/20\. Lägst: .+ \d+\/20\.|Fasetterna är jämna\.)$/);
  assert.throws(() => bigFive([1, 2]), Ogiltigt);
  assert.throws(() => bigFive(BIGFIVE.map(() => 6)), Ogiltigt);
});

test("RIASEC ger Holland-kod", () => {
  const svar = RIASEC.map(([, b]) => ({ K: 5, S: 4, U: 3, F: 2, P: 1, O: 1 })[b]);
  const r = riasec(svar);
  assert.equal(r.kod, "K-S-U");
  assert.equal(r.poang.K, 50);
  assert.match(r.rader[0], /^Holland-kod K-S-U \(konstnärlig, social, undersökande\)/);
});

test("värdekort kräver fyra per kolumn och väger värdena", () => {
  const svar: Record<string, number> = {};
  KORT.forEach((k, i) => (svar[k.id] = (i % 5) + 1));
  const r = varden(svar);
  assert.equal(r.rader.length, 2);
  for (const v of Object.values(r.poang)) assert.ok(v >= 6 && v <= 30);
  assert.throws(() => varden({ ...svar, A: 5, B: 5 }), Ogiltigt);
  assert.throws(() => varden({}), Ogiltigt);
});

test("andras bild", () => {
  const r = andra({ svar: MINI_IPIP.map(() => 3), relation: "Buddy i klassen", oppna: { basta: "När hon pitchade", mer: "" } }, "Pia");
  assert.equal(r.rader.length, 2);
  assert.match(r.rader[0], /^Buddy i klassen ser mig så här: öppenhet 12\/20 \(mellan\)/);
  assert.match(r.rader[1], /Pia var som bäst/);
  assert.throws(() => andra({ svar: MINI_IPIP.map(() => 3) }, "Pia"), Ogiltigt);
});

test("testsidan: nycklar, sidor och skrivning", async () => {
  const db = new FakeDb();
  const tk = await testNyckel("hemlis", "pilot");
  const ak = await andraNyckel("hemlis", "pilot");
  assert.notEqual(tk, await studentNyckel("hemlis", "pilot"));
  assert.notEqual(tk, ak);

  assert.equal((await hantera(req(`/test/pilot/${ak}`), env, db, "")).status, 404);
  assert.equal((await hantera(req(`/test/pilot/${tk}/okand`), env, db, "")).status, 404);
  assert.equal((await hantera(req(`/test/okand/${await testNyckel("hemlis", "okand")}`), env, db, "")).status, 404);

  const m = await hantera(req(`/test/pilot/${tk}`), env, db, "");
  assert.equal(m.status, 200);
  const mh = await m.text();
  assert.match(mh, /Hej Pia/);
  assert.ok(mh.includes(`/andra/pilot/${ak}`));
  assert.match((await (await hantera(req(`/test/pilot/${tk}/bigfive`), env, db, "")).text()), /Oroar mig över saker/);

  const bad = await hantera(req(`/test/pilot/${tk}/bigfive`, { svar: [1] }), env, db, "");
  assert.equal(bad.status, 400);
  const ok = await hantera(req(`/test/pilot/${tk}/bigfive`, { svar: BIGFIVE.map(() => 3) }), env, db, "");
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).rader.length, 5);
  const nya = db.tabs.Svar.rows.slice(1);
  assert.deepEqual(nya.map((r) => r[0]), ["pilot-0002", "pilot-0003", "pilot-0004", "pilot-0005", "pilot-0006"]);
  assert.ok(nya.every((r) => r[2] === "who.me.personlighet" && r[6] === "test"));
  assert.match(await (await hantera(req(`/test/pilot/${tk}`), env, db, "")).text(), /Big Five ✓/);

  const a = await hantera(req(`/andra/pilot/${ak}`, { svar: MINI_IPIP.map(() => 4), relation: "Vän", oppna: { rakna: "Idéer" } }), env, db, "");
  assert.equal(a.status, 200);
  assert.equal(db.tabs.Svar.rows.at(-1)![2], "who.me.andras-bild");
  assert.equal(db.tabs.Svar.rows.at(-1)![6], "andra");
  assert.match(await (await hantera(req(`/andra/pilot/${ak}`), env, db, "")).text(), /Hur ser du Pia\?/);
  assert.equal((await hantera(req(`/andra/pilot/${tk}`), env, db, "")).status, 404);
});

test("startsidan visar MCP-länk, instruktion och sparar FigJam", async () => {
  const { hemNyckel } = await import("../src/auth.ts");
  const db = new FakeDb();
  db.tabs.Studenter.header.push("FigJam");
  const md = "# Rubrik\n\n> Lärarnotis\n\n---\n\nDu hjälper mig.\n\n- **Min FigJam:** KLISTRA IN LÄNKEN TILL DIN FIGJAM HÄR\n";
  const nyckel = await hemNyckel("hemlis", "pilot");
  assert.equal((await hantera(req(`/hem/pilot/${await testNyckel("hemlis", "pilot")}`), env, db, "", new Date(), md)).status, 404);
  const sidan = await (await hantera(req(`/hem/pilot/${nyckel}`), env, db, "", new Date(), md)).text();
  assert.match(sidan, /Hej Pia/);
  assert.ok(sidan.includes(`https://x.dev/mcp/pilot/${await studentNyckel("hemlis", "pilot")}`));
  assert.ok(sidan.includes(`https://x.dev/test/pilot/${await testNyckel("hemlis", "pilot")}/bigfive`));
  assert.ok(sidan.includes("Du hjälper mig.") && !sidan.includes("Lärarnotis"));
  assert.match(sidan, /Bra att säga till din AI[\s\S]*Synka tavlan[\s\S]*Den här delen är klar/);
  // Synpunkt från startsidan hamnar i Synpunkter med Källa sida.
  (db.tabs as any).Synpunkter = { header: ["synpunkt_id", "student_id", "Typ", "Text", "Källa", "Skapad", "Status"], rows: [] };
  const syn = (b: unknown) => hantera(req(`/hem/pilot/${nyckel}/synpunkt`, b), env, db, "", new Date(), md);
  assert.equal((await syn({ text: " " })).status, 400);
  assert.equal((await syn({ text: "Steg 2 var otydligt", typ: "fel" })).status, 200);
  assert.deepEqual((db.tabs as any).Synpunkter.rows[0].slice(0, 5), ["pilot-S0001", "pilot", "fel", "Steg 2 var otydligt", "sida"]);
  const post = (figjam: string) => hantera(req(`/hem/pilot/${nyckel}/figjam`, { figjam }), env, db, "", new Date(), md);
  assert.equal((await post("hej")).status, 400);
  assert.equal((await post("https://www.figma.com/board/Y6boUJFeCkToHkfPQhsYGe/You-pilot")).status, 400);
  const mitt = "https://www.figma.com/board/AbCdEfGhIjKlMn/Min-You?node-id=0-1";
  assert.equal((await post(mitt)).status, 200);
  // FakeDb.update gör inget; kontrollera att rätt anrop görs.
  let anrop: unknown[] = [];
  db.update = async (...a: unknown[]) => { anrop = a; };
  await post(mitt);
  assert.deepEqual(anrop, ["Studenter", 2, { FigJam: mitt }]);
});

test("lankar() ger startsidans adress", async () => {
  const { lankar } = await import("../src/test/routes.ts");
  const l = await lankar("hemlis", "https://x.dev", "pilot");
  assert.match(l.hem, /^https:\/\/x\.dev\/hem\/pilot\//);
});

test("startsidan är en dashboard: läge per del, briefen som mål, båda vägarna", async () => {
  const { hemNyckel } = await import("../src/auth.ts");
  const { demoDb } = await import("./demo-db.ts");
  const db = demoDb();
  const sidor = [
    await (await hantera(req(`/hem/ada/${await hemNyckel("hemlis", "ada")}`), env, db, "", new Date(), "x")).text(),
    await (await hantera(req(`/test/ada/${await testNyckel("hemlis", "ada")}`), env, db, "")).text(),
  ];
  for (const s of sidor) {
    assert.match(s, /<title>Startsida · You<\/title>/);
    assert.match(s, /Ta dig framåt[\s\S]*Prata med din AI[\s\S]*Arbeta på din FigJam/);
    assert.match(s, /Där du står[\s\S]*Målet: din kreativa brief[\s\S]*Journeymap to Berghs/);
    assert.match(s, /class="niva (tom|påbörjad|klar)"/);
  }
  // MCP-länken finns bara på /hem.
  assert.ok(sidor[0].includes("/mcp/ada/") && !sidor[1].includes("/mcp/ada/"));
});
