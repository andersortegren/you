// Cloudflare Worker: /mcp/<student_id>/<nyckel> är studentens MCP-adress.
// /test/<student_id>/<nyckel> och /andra/<student_id>/<nyckel> är testsidorna för Me Canvas spår 3.
// /hem/<student_id>/<nyckel> är personens startsida (src/hem.ts).
// /larare är lärarvyn (src/admin/), med inloggning. Varje natt tas en backup av databasen (src/backup.ts).

import karta from "../../kurs-karta.md";
import instruktion from "../../start/projektinstruktion.md";
import { hantera, type Env } from "./app.ts";
import { SheetsDb } from "./sheets.ts";
import { taBackup } from "./backup.ts";

export { hantera, type Env };

const oppna = (env: Env) => new SheetsDb(env.SHEET_ID, { email: env.GOOGLE_SA_EMAIL, privateKeyPem: env.GOOGLE_SA_KEY });

export default {
  // Nattlig backup (cron i wrangler.jsonc).
  async scheduled(_ev: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    if (env.BACKUP) ctx.waitUntil(taBackup(oppna(env), env.BACKUP, env.SHEET_ID).then(() => undefined));
  },

  async fetch(req: Request, env: Env): Promise<Response> {
    const db = oppna(env);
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
