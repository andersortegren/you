// Routning för Workern, utan kurskartan inbyggd (så att den går att testa i Node).

import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { likaSakert, studentNyckel } from "./auth.ts";
import { byggServer } from "./server.ts";
import type { Db } from "./sheets.ts";
import { hanteraTest, lankar } from "./test/routes.ts";

export interface Env {
  SHEET_ID: string;
  GOOGLE_SA_EMAIL: string;
  GOOGLE_SA_KEY: string;
  LINK_SECRET: string;
}

const text = (body: string, status = 200) =>
  new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export async function hantera(req: Request, env: Env, db: Db, kartaText: string): Promise<Response> {
  const url = new URL(req.url);
  const delar = url.pathname.split("/").filter(Boolean);

  if (delar[0] === "larare" && delar.length === 2) {
    if (!likaSakert(delar[1], env.LINK_SECRET)) return text("Fel nyckel", 403);
    const studenter = (await db.read("Studenter")).filter((r) => r["student_id"]);
    const rader = await Promise.all(
      studenter.map(async (s) => {
        const l = await lankar(env.LINK_SECRET, url.origin, s["student_id"]);
        return `${s["student_id"]}\t${s["Namn"]}\t${url.origin}/mcp/${s["student_id"]}/${await studentNyckel(env.LINK_SECRET, s["student_id"])}\t${l.test}\t${l.andra}`;
      }),
    );
    return text("student_id\tNamn\tMCP\tTest\tAndras bild\n" + rader.join("\n") + "\n");
  }

  if (delar[0] === "mcp" && delar.length === 3) {
    const [, studentId, nyckel] = delar;
    if (!likaSakert(nyckel, await studentNyckel(env.LINK_SECRET, studentId))) {
      return text("Okänd länk", 404);
    }
    const server = byggServer({
      studentId,
      karta: kartaText,
      db,
      lankar: () => lankar(env.LINK_SECRET, url.origin, studentId),
    });
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    await server.connect(transport);
    return transport.handleRequest(req);
  }

  if (delar[0] === "test" || delar[0] === "andra") return hanteraTest(req, delar, env.LINK_SECRET, db);

  return text("You · MCP-server för kursen You (Berghs).\n", url.pathname === "/" ? 200 : 404);
}

