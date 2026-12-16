---
namn: Testsida för Me Canvas spår 3 · skiss
version: 0.1 (2026-12-16)
status: skiss, Anders vill testa
---

# Testsida · skiss

## Var den bor

I **samma Cloudflare-server som MCP:n** (`you-mcp`), som nya adresser bredvid `/mcp/...`.
Ingen ny tjänst, inget nytt konto, samma databas och samma tjänstekonto för att skriva.

```
you-mcp.boldscandinavia.workers.dev
├── /mcp/<student>/<nyckel>        finns: studentens Claude/ChatGPT
├── /larare/<hemlis>               finns: lärarlista (får också testlänkarna)
├── /test/<student>/<nyckel>       NY: studentens testsida (samma nyckel som MCP-länken)
└── /andra/<student>/<andranyckel> NY: sidan buddyn och den externa personen fyller i
```

`/andra` har en egen nyckel (`andra:<student>`) så att den som skattar inte kommer åt studentens Claude-koppling.

## Hur studenten kommer åt den

1. **Via Claude (huvudvägen).** Nytt MCP-verktyg `testlank` som ger studentens personliga länkar.
   När Claude kommer till spår 3 säger hen: "Gör testet här: …, säg till när du är klar."
2. **Via läraren.** `/larare` listar även testlänkarna, om någon inte använder Claude.
3. **Andras bild.** Testsidan visar en färdig länk + meddelandet att skicka till buddyn och en person utanför Berghs.

FigJam-mallen kan inte ha personliga länkar (den är gemensam), så där står bara "be Claude om din testlänk".

## Flöde

```
Student ──► /test ──► Big Five (120) ──┐
                    RIASEC (60) ─────┤──► servern räknar poäng ──► Svar-raden i databasen
                    Värdekort (20) ──┘                          (fält who.me.personlighet, Källa "test")
Buddy ────► /andra ─► 20 påståenden + 3 frågor ──► Svar (who.me.andras-bild, Källa "andra")

Student säger "klar" till Claude ──► Claude läser Svar ──► samtal om stämmer/skaver
                                                       ──► lappar i FigJam vid nästa synk
```

## Vad som skrivs i databasen

En tanke per rad, som alla andra svar:
- Big Five: en rad per domän, t.ex. `Öppenhet 98/120 (hög). Sticker ut: estetik, fantasi.`
- RIASEC: en rad, `Holland-kod K-U-S (K 44, U 38, S 35)`.
- Värdekort: en rad med topp 5 kort och de två högsta värdena.
- Andras bild: en rad per person med domänerna, plus en rad per öppet svar (med personens roll, inte namn).

Enskilda frågesvar sparas inte (integritet, och de behövs inte). Studenten kan göra om testet, nya rader läggs till, inget skrivs över (samma regel som MCP:n).

## Sidan

- En enda HTML-sida per test, ingen inloggning, fungerar i mobilen. Kursens färger.
- Big Five: 10 påståenden per skärm, förloppsindikator, sparar i webbläsaren om man stänger.
- Visar efteråt ett kort resultat i ord (låg/mellan/hög, ingen typ), och "gå tillbaka till Claude".
- Frågorna byggs in vid deploy från `ovningar/personlighet-fragor.md` och den svenska Big Five-filen.

## Att bygga (en PR)

1. `/test` och `/andra` i `mcp/src/index.ts`, poängräkning i `mcp/src/test.ts`, med tester.
2. MCP-verktyget `testlank`, och testlänkarna i `/larare`.
3. Nya fält i databasens Fält-flik: `who.me.andras-bild`, `who.me.stammer-skaver`.
4. Kurskartan: spår 3 och när Claude ska ge länken.

## Öppet

- Anders testar sidan själv först (molnmiljön når inte workers.dev).
- RIASEC- och värdekortens svenska formuleringar är utkast.
