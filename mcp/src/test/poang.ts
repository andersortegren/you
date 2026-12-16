// Poängräkning och texterna som skrivs till databasen. En tanke per rad.

import { BIGFIVE } from "./bigfive-sv.ts";
import {
  DOMANER, DOMAN_ORDNING, KORT, MINI_IPIP, OPPNA, RIASEC, RIASEC_NAMN, RIASEC_ORDNING, VARDEN,
  type Domän, type RiasecBokstav, type Varde,
} from "./fragor.ts";

export class Ogiltigt extends Error {}

function svar1till5(svar: unknown, antal: number): number[] {
  if (!Array.isArray(svar) || svar.length !== antal) throw new Ogiltigt(`Det ska vara ${antal} svar.`);
  return svar.map((v, i) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 5) throw new Ogiltigt(`Svar ${i + 1} saknas.`);
    return n;
  });
}

// Grova band på medelvärdet per påstående (1–5). Vi har inga svenska normer.
export function niva(summa: number, antal: number): "låg" | "mellan" | "hög" {
  const m = summa / antal;
  return m <= 2.5 ? "låg" : m >= 3.5 ? "hög" : "mellan";
}

export type BigFiveResultat = Record<Domän, { summa: number; niva: string; fasetter: number[] }>;

export function bigFive(svar: unknown): { resultat: BigFiveResultat; rader: string[] } {
  const s = svar1till5(svar, BIGFIVE.length);
  const resultat = {} as BigFiveResultat;
  for (const d of DOMAN_ORDNING) resultat[d] = { summa: 0, niva: "", fasetter: [0, 0, 0, 0, 0, 0] };
  BIGFIVE.forEach(([, d, f, nyckel], i) => {
    const p = nyckel === 1 ? s[i] : 6 - s[i];
    resultat[d].summa += p;
    resultat[d].fasetter[f - 1] += p;
  });
  const rader = DOMAN_ORDNING.map((d) => {
    const r = resultat[d];
    r.niva = niva(r.summa, 24);
    const f = r.fasetter.map((p, i) => ({ namn: DOMANER[d].fasetter[i], p }));
    const hog = [...f].sort((a, b) => b.p - a.p)[0];
    const lag = [...f].sort((a, b) => a.p - b.p)[0];
    const fas = hog.p === lag.p ? "Fasetterna är jämna." : `Högst: ${hog.namn} ${hog.p}/20. Lägst: ${lag.namn} ${lag.p}/20.`;
    return `${DOMANER[d].namn} ${r.summa}/120 (${r.niva}). ${fas}`;
  });
  return { resultat, rader };
}

export function riasec(svar: unknown): { poang: Record<RiasecBokstav, number>; kod: string; rader: string[] } {
  const s = svar1till5(svar, RIASEC.length);
  const poang = Object.fromEntries(RIASEC_ORDNING.map((b) => [b, 0])) as Record<RiasecBokstav, number>;
  RIASEC.forEach(([, b], i) => (poang[b] += s[i]));
  const ordnat = [...RIASEC_ORDNING].sort((a, b) => poang[b] - poang[a]);
  const kod = ordnat.slice(0, 3).join("-");
  const lista = ordnat.map((b) => `${b} ${poang[b]}`).join(", ");
  const namn = ordnat.slice(0, 3).map((b) => RIASEC_NAMN[b].toLowerCase()).join(", ");
  return { poang, kod, rader: [`Holland-kod ${kod} (${namn}). Poäng av 50: ${lista}.`] };
}

// svar: kort-id → kolumn 1–5, exakt fyra kort per kolumn.
export function varden(svar: unknown): { poang: Record<Varde, number>; rader: string[] } {
  if (!svar || typeof svar !== "object") throw new Ogiltigt("Svaren saknas.");
  const s = svar as Record<string, unknown>;
  const kol: Record<string, number> = {};
  const antal = [0, 0, 0, 0, 0];
  for (const k of KORT) {
    const n = Number(s[k.id]);
    if (!Number.isInteger(n) || n < 1 || n > 5) throw new Ogiltigt(`Kort ${k.id} är inte placerat.`);
    kol[k.id] = n;
    antal[n - 1]++;
  }
  if (antal.some((a) => a !== 4)) throw new Ogiltigt("Det ska vara exakt fyra kort i varje kolumn.");
  const poang = Object.fromEntries(VARDEN.map((v) => [v.varde, 0])) as Record<Varde, number>;
  for (const k of KORT) poang[k.varde] += kol[k.id];
  for (const v of VARDEN) poang[v.varde] *= v.vikt;
  const ordnat = [...VARDEN].sort((a, b) => poang[b.varde] - poang[a.varde]);
  const topp = KORT.filter((k) => kol[k.id] === 5).map((k) => k.text);
  return {
    poang,
    rader: [
      `Viktigaste värden: ${ordnat[0].varde} ${poang[ordnat[0].varde]}/30, ${ordnat[1].varde} ${poang[ordnat[1].varde]}/30. Lägst: ${ordnat[5].varde} ${poang[ordnat[5].varde]}/30.`,
      `Viktigast i mitt drömjobb är att ${topp.join("; att ")}.`,
    ],
  };
}

export function andra(
  inskick: unknown,
  fornamn: string,
): { rader: string[] } {
  if (!inskick || typeof inskick !== "object") throw new Ogiltigt("Svaren saknas.");
  const i = inskick as { svar?: unknown; relation?: unknown; oppna?: Record<string, unknown> };
  const s = svar1till5(i.svar, MINI_IPIP.length);
  const relation = String(i.relation ?? "").trim().slice(0, 60);
  if (!relation) throw new Ogiltigt("Berätta vem du är för " + fornamn + ".");
  const sum = Object.fromEntries(DOMAN_ORDNING.map((d) => [d, 0])) as Record<Domän, number>;
  MINI_IPIP.forEach(([, d, nyckel], j) => (sum[d] += nyckel === 1 ? s[j] : 6 - s[j]));
  const rader = [
    `${relation} ser mig så här: ` +
      DOMAN_ORDNING.map((d) => `${DOMANER[d].namn.toLowerCase()} ${sum[d]}/20 (${niva(sum[d], 4)})`).join(", ") + ".",
  ];
  for (const o of OPPNA) {
    const t = String(i.oppna?.[o.id] ?? "").trim().slice(0, 1000);
    if (t) rader.push(`${relation} om "${o.fraga.replace(/\{n\}/g, fornamn)}": ${t}`);
  }
  return { rader };
}
