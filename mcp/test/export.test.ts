import { test } from "node:test";
import assert from "node:assert/strict";
import { hantera } from "../src/app.ts";
import { andraNyckel, testNyckel } from "../src/auth.ts";
import { canvasNamn, lasSnapshot, snapshotMarkdown } from "../src/export.ts";
import type { Db, Row } from "../src/sheets.ts";

const karta = "### who.me · Me Canvas\n### what.target · Target Canvas\n### projekt.brief · Kreativ brief  ← SLUTPUNKT VT27\n";

class FakeDb implements Db {
  tabs: Record<string, { header: string[]; rows: string[][] }> = {
    Studenter: { header: ["student_id", "Namn"], rows: [["pilot", "Pia <Pilot>"], ["bo", "Bo"]] },
    "Fält": {
      header: ["fält_id", "canvas_id", "Nr", "Namn", "Fråga"],
      rows: [
        ["who.me.styrkor", "who.me", "2", "Styrkor", "Vad är du bra på?"],
        ["who.me.rotpassion", "who.me", "10", "Rotpassion", "?"],
        ["what.target.roll", "what.target", "3b", "Roll", "?"],
        ["projekt.brief.vem", "projekt.brief", "1a", "Vem jag är", "Röd tråd?"],
        ["projekt.brief.bevisa", "projekt.brief", "2a", "Projektet måste bevisa", "1–3 krav"],
        ["projekt.brief.en-mening", "projekt.brief", "3c", "En mening till Ville", "?"],
        ["projekt.brief.ide", "projekt.brief", "3d", "Första idé (valfri)", "?"],
      ],
    },
    Svar: {
      header: ["svar_id", "student_id", "fält_id", "Text"],
      rows: [
        ["pilot-0001", "pilot", "who.me.rotpassion", "Få saker att hänga ihop"],
        ["pilot-0002", "pilot", "who.me.styrkor", "Ser mönster"],
        ["pilot-0003", "pilot", "projekt.brief.bevisa", "Att jag kan leda en idé"],
        ["pilot-0004", "pilot", "projekt.brief.en-mening", "Jag vill visa att jag kan leda."],
        ["bo-0001", "bo", "who.me.styrkor", "Hemligt för andra"],
      ],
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
  async append() {}
  async update() {}
}

test("canvasnamn ur kartan", () => {
  assert.deepEqual(canvasNamn(karta), { "who.me": "Me Canvas", "what.target": "Target Canvas", "projekt.brief": "Kreativ brief" });
});

test("snapshot: briefen först, reserv, bara egna svar", async () => {
  const s = (await lasSnapshot(new FakeDb(), "pilot", karta))!;
  assert.equal(s.briefKlara, 2);
  assert.equal(s.briefKrav, 3); // idé är valfri
  assert.deepEqual(s.brief[0].reserv, ["Få saker att hänga ihop"]);
  assert.deepEqual(s.canvasar.map((c) => c.namn), ["Me Canvas"]); // Target har inga svar
  assert.deepEqual(s.canvasar[0].falt.map((f) => f.namn), ["Styrkor", "Rotpassion"]); // 2 före 10
  const md = snapshotMarkdown(s);
  assert.match(md, /^# Pia <Pilot> · You/);
  assert.ok(md.indexOf("## Kreativ brief") < md.indexOf("## Från kursen"));
  assert.match(md, /> Jag vill visa att jag kan leda\./);
  assert.match(md, /\*\*Vem jag är\*\*\n_Inte bekräftat i briefen än\. Från kursen:_\n- Få saker att hänga ihop/);
  assert.ok(!md.includes("Hemligt"));
  assert.equal(await lasSnapshot(new FakeDb(), "okand", karta), null);
});

test("exportsidan och Markdown-filen", async () => {
  const env = { SHEET_ID: "", GOOGLE_SA_EMAIL: "", GOOGLE_SA_KEY: "", LINK_SECRET: "hemlis" };
  const get = (p: string) => hantera(new Request("https://x.dev" + p), env, new FakeDb(), karta);
  const tk = await testNyckel("hemlis", "pilot");
  assert.equal((await get(`/test/pilot/${await andraNyckel("hemlis", "pilot")}/export`)).status, 404);
  const sida = await (await get(`/test/pilot/${tk}/export`)).text();
  assert.match(sida, /Pia &lt;Pilot&gt;/);
  assert.match(sida, /2 av 3 fält/);
  assert.match(sida, /Skriv ut eller spara som PDF/);
  const md = await get(`/test/pilot/${tk}/export?format=md`);
  assert.match(md.headers.get("content-disposition")!, /attachment; filename="you-pilot-\d{4}-\d{2}-\d{2}\.md"/);
  assert.match(await md.text(), /## Från kursen/);
  assert.match(await (await get(`/test/pilot/${tk}`)).text(), /Öppna exporten/);
});
