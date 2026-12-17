// Skriver lärarvyns sidor med demodata till en mapp, för att titta på dem utan Worker och databas.
// node --experimental-strip-types scripts/forhandsvisning.ts <mapp>

import { mkdirSync, writeFileSync } from "node:fs";
import { hantera } from "../src/app.ts";
import { demoDb } from "../test/demo-db.ts";

const ut = process.argv[2] ?? "forhandsvisning";
mkdirSync(ut, { recursive: true });
const env = { SHEET_ID: "demo", GOOGLE_SA_EMAIL: "", GOOGLE_SA_KEY: "", LINK_SECRET: "demo" };
const db = demoDb();
const sidor: Record<string, string> = {
  "index.html": "", "student.html": "/student/ada", "brief.html": "/student/ada/brief",
  "aktivitet.html": "/aktivitet", "kurs.html": "/kurs", "synk.html": "/synk", "lankar.html": "/lankar",
};
const karta = "version: demo";
for (const [fil, p] of Object.entries(sidor)) {
  let html = await (await hantera(new Request("https://you-mcp.example/larare/demo" + p), env, db, karta, new Date("2026-12-17T10:00:00+01:00"))).text();
  // Gör länkarna mellan sidorna lokala.
  for (const [f2, p2] of Object.entries(sidor).sort((a, b) => b[1].length - a[1].length)) html = html.replaceAll(`"/larare/demo${p2}"`, `"${f2}"`).replaceAll(`"/larare/demo${p2}#`, `"${f2}#`);
  html = html.replace(/href="\/larare\/demo\/student\/[a-z-]+(#[^"]*)?"/g, (_, h) => `href="student.html${h ?? ""}"`).replace(/href="\/larare\/demo\/student\/[a-z-]+\/brief"/g, 'href="brief.html"');
  writeFileSync(`${ut}/${fil}`, html);
}
console.log(`Skrev ${Object.keys(sidor).length} sidor till ${ut}/`);
