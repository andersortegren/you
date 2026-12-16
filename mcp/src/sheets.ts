// Läser och skriver flikar i databasen. Kolumner hittas på rubriknamn, inte position.

import { getAccessToken, type GoogleCreds } from "./google.ts";

export type Row = Record<string, string> & { _rad: string };

export interface Db {
  read(tab: string): Promise<Row[]>;
  append(tab: string, values: Record<string, string>): Promise<void>;
  update(tab: string, rad: number, values: Record<string, string>): Promise<void>;
}

function colLetter(i: number): string {
  let s = "";
  i += 1;
  while (i > 0) {
    const m = (i - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    i = Math.floor((i - 1) / 26);
  }
  return s;
}

const q = (tab: string) => `'${tab.replace(/'/g, "''")}'`;

export class SheetsDb implements Db {
  private headers = new Map<string, string[]>();

  constructor(
    private sheetId: string,
    private creds: GoogleCreds,
  ) {}

  private async api(path: string, init: RequestInit = {}): Promise<any> {
    const token = await getAccessToken(this.creds);
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${this.sheetId}${path}`,
      {
        ...init,
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      },
    );
    if (!res.ok) throw new Error(`Sheets-fel ${res.status}: ${await res.text()}`);
    return res.json();
  }

  async read(tab: string): Promise<Row[]> {
    const data = await this.api(`/values/${encodeURIComponent(q(tab))}`);
    const values: string[][] = data.values ?? [];
    const [header = [], ...rest] = values;
    this.headers.set(tab, header);
    return rest.map((r, i) => {
      const row = { _rad: String(i + 2) } as Row;
      header.forEach((h, j) => (row[h] = r[j] ?? ""));
      return row;
    });
  }

  private async header(tab: string): Promise<string[]> {
    if (!this.headers.has(tab)) {
      const data = await this.api(`/values/${encodeURIComponent(`${q(tab)}!1:1`)}`);
      this.headers.set(tab, data.values?.[0] ?? []);
    }
    return this.headers.get(tab)!;
  }

  async append(tab: string, values: Record<string, string>): Promise<void> {
    const header = await this.header(tab);
    const row = header.map((h) => values[h] ?? "");
    await this.api(
      `/values/${encodeURIComponent(`${q(tab)}!A1`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
      { method: "POST", body: JSON.stringify({ values: [row] }) },
    );
  }

  async update(tab: string, rad: number, values: Record<string, string>): Promise<void> {
    const header = await this.header(tab);
    const data = Object.entries(values).map(([k, v]) => {
      const i = header.indexOf(k);
      if (i < 0) throw new Error(`Kolumnen ${k} finns inte i ${tab}`);
      return { range: `${q(tab)}!${colLetter(i)}${rad}`, values: [[v]] };
    });
    await this.api(`/values:batchUpdate`, {
      method: "POST",
      body: JSON.stringify({ valueInputOption: "RAW", data }),
    });
  }
}
