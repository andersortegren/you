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
      header: ["svar_id", "student_id", "fält_id", "Text", "Rad", "Kolumn", "Källa", "Skapad", "Ändrad"],
      rows: [["annan-0001", "annan", "who.me.styrkor", "Hemligt", "", "", "claude", "", ""]],
    },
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
  assert.deepEqual(tools, ["exportera", "foresla_ledtrad", "las_falt", "las_karta", "las_svar", "skriv_svar", "uppdatera_ledtrad"]);
  assert.match(txt(await c.callTool({ name: "las_karta", arguments: {} })), /## 5\. Mättnad/);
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
