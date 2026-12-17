// Backup av hela databasen till Cloudflare KV (bindningen BACKUP). Körs varje natt (cron i wrangler.jsonc)
// och från lärarvyns Backup-sida. Varje backup är en JSON med alla flikars rader och sparas i 60 dagar.

import { stamp } from "./server.ts";

export interface HelaArket {
  allt(): Promise<{ flik: string; values: string[][] }[]>;
}

export interface BackupKv {
  put(key: string, value: string, opts?: { expirationTtl?: number; metadata?: unknown }): Promise<void>;
  get(key: string): Promise<string | null>;
  list(opts?: { prefix?: string; cursor?: string }): Promise<{
    keys: { name: string; metadata?: unknown }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

const PREFIX = "backup:";
const DAGAR = 60;

export async function taBackup(ark: HelaArket, kv: BackupKv, sheetId: string, nu = new Date()): Promise<{ namn: string; storlek: number }> {
  const flikar = await ark.allt();
  const tid = stamp(nu);
  const json = JSON.stringify({ tid, sheetId, flikar });
  const namn = tid; // "2026-12-17 03:00"
  await kv.put(PREFIX + namn, json, { expirationTtl: DAGAR * 86400, metadata: { tid, storlek: json.length, rader: flikar.map((f) => [f.flik, f.values.length]) } });
  return { namn, storlek: json.length };
}

export async function listaBackuper(kv: BackupKv): Promise<{ namn: string; tid: string; storlek: number }[]> {
  const ut: { namn: string; tid: string; storlek: number }[] = [];
  let cursor: string | undefined;
  do {
    const r = await kv.list({ prefix: PREFIX, cursor });
    for (const k of r.keys) {
      const m = (k.metadata ?? {}) as { tid?: string; storlek?: number };
      ut.push({ namn: k.name.slice(PREFIX.length), tid: m.tid ?? "", storlek: m.storlek ?? 0 });
    }
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  return ut.sort((a, b) => (a.namn < b.namn ? 1 : -1));
}

export const hamtaBackup = (kv: BackupKv, namn: string) => kv.get(PREFIX + namn);
