// Cloudflare Worker: /mcp/<student_id>/<nyckel> är studentens MCP-adress.
// /test/<student_id>/<nyckel> och /andra/<student_id>/<nyckel> är testsidorna för Me Canvas spår 3.
// /hem/<student_id>/<nyckel> är personens startsida (src/hem.ts).
// /larare/<LINK_SECRET> är lärarvyn (src/admin/).

import karta from "../../kurs-karta.md";
import instruktion from "../../start/projektinstruktion.md";
import { hantera, type Env } from "./app.ts";
import { SheetsDb } from "./sheets.ts";

export { hantera, type Env };

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const db = new SheetsDb(env.SHEET_ID, { email: env.GOOGLE_SA_EMAIL, privateKeyPem: env.GOOGLE_SA_KEY });
    try {
      return await hantera(req, env, db, karta, new Date(), instruktion);
    } catch (e) {
      return new Response(`Serverfel: ${(e as Error).message}`, {
        status: 500,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }
  },
} satisfies ExportedHandler<Env>;
