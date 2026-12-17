import { test } from "node:test";
import assert from "node:assert/strict";
import { hantera } from "../src/app.ts";
import { studentNyckel, villeNyckel } from "../src/auth.ts";
import type { Db, Row } from "../src/sheets.ts";

const FALT = [
  ["projekt.brief.vem", "1a", "Vem jag är"],
  ["projekt.brief.arbetsplats", "1b", "Arbetsplats"],
  ["projekt.brief.bevisa", "2a", "Projektet måste bevisa"],
  ["projekt.brief.en-mening", "3c", "En mening till Ville"],
  ["projekt.brief.ide", "3d", "Första idé (valfri)"],
];

class FakeDb implements Db {
  tabs: Record<string, { header: string[]; rows: string[][] }> = {
    Studenter: { header: ["student_id", "Namn"], rows: [["pilot", "Pia Pilot"], ["bo", "Bo <b>"]] },
    "Fält": {
      header: ["fält_id", "canvas_id", "Nr", "Namn", "Fråga"],
      rows: [...FALT.map(([id, nr, namn]) => [id, "projekt.brief", nr, namn, `Fråga ${nr}`]), ["who.me.rotpassion", "who.me", "1", "Rotpassion", "?"]],
    },
    Svar: {
      header: ["svar_id", "student_id", "fält_id", "Text", "Källa", "Skapad", "Ändrad"],
      rows: [
        ["pilot-0001", "pilot", "who.me.rotpassion", "Att få saker att hänga ihop", "claude", "2026-12-10 10:00", "2026-12-10 10:00"],
        ["pilot-0002", "pilot", "projekt.brief.arbetsplats", "Acne Studios", "claude", "2026-12-16 21:00", "2026-12-16 21:00"],
        ["pilot-0003", "pilot", "projekt.brief.en-mening", "Jag vill bevisa att jag kan leda en idé hela vägen.", "claude", "2026-12-16 21:05", "2026-12-16 21:05"],
        ["bo-0001", "bo", "projekt.brief.bevisa", "Hemligt för andra", "claude", "", ""],
      ],
    },
  };
  async read(tab: string): Promise<Row[]> {
    const t = this.tabs[tab];
    if (!t) return [];
    return t.rows.map((r, i) => {
      const row = { _rad: String(i + 2) } as Row;
      t.header.forEach((h, j) => (row[h] = r[j] ?? ""));
      return row;
    });
  }
  async append() {}
  async update() {}
}

const env = { SHEET_ID: "", GOOGLE_SA_EMAIL: "", GOOGLE_SA_KEY: "", LINK_SECRET: "hemlis" };
const get = (path: string) => hantera(new Request("https://x.dev" + path), env, new FakeDb(), "");

test("briefen: nyckel skyddar", async () => {
  assert.equal((await get("/ville/fel")).status, 404);
  assert.equal((await get(`/ville/${await studentNyckel("hemlis", "pilot")}/pilot`)).status, 404);
  const vk = await villeNyckel("hemlis");
  assert.notEqual(vk, await studentNyckel("hemlis", "ville"));
  assert.equal((await get(`/ville/${vk}/okand`)).status, 404);
});

test("briefen: översikt, en student och markdown", async () => {
  const vk = await villeNyckel("hemlis");
  const o = await (await get(`/ville/${vk}`)).text();
  assert.match(o, /Pia Pilot/);
  assert.match(o, /2\/4/); // ide är valfri och räknas inte
  assert.match(o, /Jag vill bevisa att jag kan leda/);
  assert.match(o, /Bo &lt;b&gt;/);

  const s = await (await get(`/ville/${vk}/pilot`)).text();
  assert.match(s, /Acne Studios/);
  assert.match(s, /Inte bekräftat i briefen ännu\. Från kursen:/); // vem faller tillbaka på rotpassion
  assert.match(s, /Att få saker att hänga ihop/);
  assert.match(s, /Senast ändrad 2026-12-16 21:05/);
  assert.ok(!s.includes("Hemligt för andra"));
  assert.ok(s.indexOf("Underlag") < s.indexOf("Kravspec") && s.indexOf("Kravspec") < s.indexOf("Överlämning"));

  const md = await (await get(`/ville/${vk}/pilot?format=md`)).text();
  assert.match(md, /^# Kreativ brief: Pia Pilot/);
  assert.match(md, /> Jag vill bevisa/);
  assert.match(md, /### Projektet måste bevisa\n\n_Fråga 2a_\n\n_Inte ifyllt ännu\._/);
  const alla = await (await get(`/ville/${vk}?format=md`)).text();
  assert.equal(alla.split("\n---\n").length, 2);
});

test("lärarlistan har Villes länk och briefkolumn", async () => {
  const vk = await villeNyckel("hemlis");
  const l = await (await get("/larare/hemlis/lankar")).text();
  assert.ok(l.includes(`/ville/${vk}"`));
  assert.ok(l.includes(`/ville/${vk}/pilot`));
  const tsv = await (await get("/larare/hemlis?format=tsv")).text();
  assert.match(tsv.split("\n")[0], /\tBrief$/);
});
