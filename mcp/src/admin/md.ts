// Liten Markdown-till-HTML för kurskartan: rubriker, listor, tabeller, citat, kod, fet/kursiv, länkar.
// Räcker för kurs-karta.md, inte för godtycklig Markdown.

import { esc } from "../test/sidor.ts";

export function slug(s: string): string {
  // "### who.me · Me Canvas" får id "who.me", så att lärarvyn kan länka direkt till en nod.
  const nod = /^([a-z]+\.[a-z0-9_-]+) · /.exec(s);
  if (nod) return nod[1];
  return s
    .toLowerCase()
    .replace(/[^a-z0-9åäö]+/g, "-")
    .replace(/^-|-$/g, "");
}

function inline(s: string): string {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

export interface Rubrik {
  niva: number;
  text: string;
  id: string;
}

export function mdTillHtml(md: string): { html: string; rubriker: Rubrik[] } {
  let text = md.replace(/\r/g, "");
  let front = "";
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (fm) {
    front = `<dl class="front">${fm[1]
      .split("\n")
      .map((l) => /^([^:]+):\s*(.*)$/.exec(l))
      .filter(Boolean)
      .map((m) => `<dt>${esc(m![1])}</dt><dd>${inline(m![2])}</dd>`)
      .join("")}</dl>`;
    text = text.slice(fm[0].length);
  }
  const rader = text.split("\n");
  const ut: string[] = [front];
  const rubriker: Rubrik[] = [];
  let i = 0;
  while (i < rader.length) {
    const l = rader[i];
    if (!l.trim()) { i++; continue; }
    const h = /^(#{1,4}) (.*)$/.exec(l);
    if (h) {
      const niva = h[1].length;
      const id = slug(h[2]);
      rubriker.push({ niva, text: h[2], id });
      ut.push(`<h${niva + 1} id="${esc(id)}">${inline(h[2])}</h${niva + 1}>`);
      i++;
      continue;
    }
    if (/^---+$/.test(l.trim())) { ut.push("<hr>"); i++; continue; }
    if (l.startsWith("```")) {
      const kod: string[] = [];
      i++;
      while (i < rader.length && !rader[i].startsWith("```")) kod.push(rader[i++]);
      i++;
      ut.push(`<pre>${esc(kod.join("\n"))}</pre>`);
      continue;
    }
    if (l.startsWith("|")) {
      const tab: string[][] = [];
      while (i < rader.length && rader[i].startsWith("|")) {
        const celler = rader[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!celler.every((c) => /^:?-+:?$/.test(c))) tab.push(celler);
        i++;
      }
      const [huvud, ...kropp] = tab;
      ut.push(`<table><thead><tr>${huvud.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${kropp
        .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table>`);
      continue;
    }
    if (l.startsWith(">")) {
      const c: string[] = [];
      while (i < rader.length && rader[i].startsWith(">")) c.push(rader[i++].replace(/^>\s?/, ""));
      ut.push(`<blockquote>${inline(c.join(" "))}</blockquote>`);
      continue;
    }
    const lista = /^(\s*)([-*]|\d+\.) /;
    if (lista.test(l)) {
      const ordnad = /^\s*\d+\. /.test(l);
      const punkter: string[] = [];
      while (i < rader.length && rader[i].trim() && (lista.test(rader[i]) || /^\s{2,}\S/.test(rader[i]))) {
        if (lista.test(rader[i])) punkter.push(rader[i].replace(lista, ""));
        else punkter[punkter.length - 1] += " " + rader[i].trim();
        i++;
      }
      const t = ordnad ? "ol" : "ul";
      ut.push(`<${t}>${punkter.map((p) => `<li>${inline(p)}</li>`).join("")}</${t}>`);
      continue;
    }
    const p: string[] = [];
    while (i < rader.length && rader[i].trim() && !/^(#{1,4} |\||>|```|---+$|\s*([-*]|\d+\.) )/.test(rader[i])) p.push(rader[i++]);
    ut.push(`<p>${inline(p.join(" "))}</p>`);
  }
  return { html: ut.join("\n"), rubriker };
}
