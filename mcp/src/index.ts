// Cloudflare Worker: /mcp/<student_id>/<nyckel> är studentens MCP-adress.
// /larare/<LINK_SECRET> listar alla studenters adresser.

import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import karta from "../../kurs-karta.md";
import { likaSakert, studentNyckel } from "./auth.ts";
import { byggServer } from "./server.ts";
import { SheetsDb, type Db } from "./sheets.ts";

export interface Env {
  SHEET_ID: string;
  GOOGLE_SA_EMAIL: string;
  GOOGLE_SA_KEY: string;
  LINK_SECRET: string;
}

const text = (body: string, status = 200) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export async function hantera(req: Request, env: Env, db: Db, kartaText = karta): Promise<Response> {
  const url = new URL(req.url);
  const delar = url.pathname.split("/").filter(Boolean);

  if (delar[0] === "larare" && delar.length === 2) {
    if (!likaSakert(delar[1], env.LINK_SECRET)) return text("Fel nyckel", 403);
    const studenter = (await db.read("Studenter")).filter((r) => r["student_id"]);
    const rader = await Promise.all(
      studenter.map(
        async (s) =>
          `${s["student_id"]}\t${s["Namn"]}\t${url.origin}/mcp/${s["student_id"]}/${await studentNyckel(env.LINK_SECRET, s["student_id"])}`,
      ),
    );
    return text(rader.join("\n") + "\n");
  }

  if (delar[0] === "mcp" && delar.length === 3) {
    const [, studentId, nyckel] = delar;
    if (!likaSakert(nyckel, await studentNyckel(env.LINK_SECRET, studentId))) {
      return text("Okänd länk", 404);
    }
    const server = byggServer({ studentId, karta: kartaText, db });
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    await server.connect(transport);
    return transport.handleRequest(req);
  }

  return text("You · MCP-server för kursen You (Berghs).\n", url.pathname === "/" ? 200 : 404);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const db = new SheetsDb(env.SHEET_ID, { email: env.GOOGLE_SA_EMAIL, privateKeyPem: env.GOOGLE_SA_KEY });
    try {
      return await hantera(req, env, db);
    } catch (e) {
      return text(`Serverfel: ${(e as Error).message}`, 500);
    }
  },
} satisfies ExportedHandler<Env>;
