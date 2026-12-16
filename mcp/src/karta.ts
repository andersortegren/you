// Plockar ut delar av kurs-karta.md.

export function nodIds(karta: string): string[] {
  return [...karta.matchAll(/^### ([a-z]+\.[a-z0-9_-]+) · /gm)].map((m) => m[1]);
}

/** Avsnitt: "allt", "grund" (avsnitt 1–5), "kopplingar" (avsnitt 7) eller ett canvas_id. */
export function avsnitt(karta: string, val: string): string | null {
  if (!val || val === "allt") return karta;
  const lines = karta.split("\n");
  const find = (re: RegExp) => lines.findIndex((l) => re.test(l));

  if (val === "grund") {
    const end = find(/^## 6\./);
    return lines.slice(0, end < 0 ? undefined : end).join("\n").trim();
  }
  if (val === "kopplingar") {
    const start = find(/^## 7\./);
    if (start < 0) return null;
    const rest = lines.slice(start + 1).findIndex((l) => /^## /.test(l));
    return lines.slice(start, rest < 0 ? undefined : start + 1 + rest).join("\n").trim();
  }
  const esc = val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const start = find(new RegExp(`^### ${esc} · `));
  if (start < 0) return null;
  const rest = lines.slice(start + 1).findIndex((l) => /^#{2,3} /.test(l));
  return lines.slice(start, rest < 0 ? undefined : start + 1 + rest).join("\n").trim();
}
