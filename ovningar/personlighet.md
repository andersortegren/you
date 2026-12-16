---
namn: Personlighet i You · förslag
version: 0.3 (2026-12-16)
status: paketet beslutat (fullt), resten förslag
---

# Personlighet i You · förslag

**Kort:** Vi kan göra hela testet i kursen i stället för att länka ut. Instrumenten bakom två av
de tre länkarna är fria att använda (även kommersiellt), och det finns redan en svensk översättning
av Big Five-testet. 16personalities bör vi släppa som test men kunna översätta om studenten redan gjort det.
Beslut: Spår 3 i Me Canvas blir större (mätningar, andras bild, stämmer och skaver), och Golden Circle tas bort.

---

## 1. Vad länkarna egentligen är

| Länk | Instrument | Får vi använda det? | Bedömning |
|---|---|---|---|
| [bigfive-test.com/sv](https://bigfive-test.com/sv) | IPIP-NEO-120 (Johnson 2014), 120 påståenden, fem domäner med sex fasetter var, poäng 24–120 per domän | Ja. IPIP är public domain ("copy, edit, translate, or use them for any purpose", [ipip.ori.org](https://www.ipip.ori.org/)). Sajtens kod och svenska översättning är MIT-licensierade (npm-paketet `@alheimsins/b5-johnson-120-ipip-neo-pi-r`, `data/sv`, 120 frågor). | **Behåll.** Det är forskningens standardmodell. Samma instrument som förut, så gamla resultat går att jämföra. |
| [openpsychometrics.org/tests/RIASEC](https://openpsychometrics.org/tests/RIASEC/) | IIP RIASEC Markers (Liao, Armstrong & Rounds 2008), 48 arbetsuppgifter, gilla/ogilla 1–5 | Ja. Public domain. Ingen svensk översättning hittad, vi får översätta själva (48 korta rader). | **Behåll.** Holland-koden är karriärvägledningens standard och pratar direkt om *vilket arbete*. |
| [16personalities.com](https://www.16personalities.com/) | Egen, stängd modell (fem skalor, sorteras i 16 typer) | Nej, frågorna är upphovsrättsskyddade. | **Släpp som test.** Typer delar in folk i fack fast de flesta ligger i mitten, och modellen saknar stabilitetsdimensionen som förutsäger mycket. I en studie med 559 personer förutsade Big Five 37 livsutfall ungefär dubbelt så bra som ett MBTI-liknande test ([Scientific American](https://scientificamerican.com/article/personality-tests-arent-all-the-same-some-work-better-than-others)). Men studenterna gillar typerna, så vi tar emot dem (se 5.4). |

Forskningen i korthet, som stöd för varför delarna hör hemma i You (från minnet, inte nyläst i dag):
öppenhet är det personlighetsdrag som hänger tydligast ihop med kreativt arbete (Feist 1998),
samvetsgrannhet förutsäger arbetsprestation brett (Barrick & Mount 1991), och att intressen matchar
arbetet förutsäger både prestation och att man stannar (Nye m.fl. 2012).

---

## 2. Andra öppna verktyg vi kan använda

| Verktyg | Vad det mäter | Licens | Varför det passar You |
|---|---|---|---|
| **O\*NET Work Importance Locator / Profiler** | Sex arbetsvärden: prestation, självständighet, erkännande, relationer, stöd, arbetsvillkor (20 behov att sortera) | CC BY 4.0 ([onetcenter.org](https://www.onetcenter.org/IPSF.html)) | Är i grunden ett **kortsorteringsspel**, perfekt för FigJam-lappar. Matar rakt in i `what.target.forvantningar` och briefens `ramar`. |
| **O\*NET Interest Profiler (kort, 60 frågor) / Mini-IP (30)** | RIASEC | CC BY 4.0 | Alternativ till IIP-markörerna om vi vill ha O\*NET:s yrkeskoppling. |
| **IPIP-VIA** | 24 karaktärsstyrkor (nyfikenhet, mod, humor ...) | Public domain | Ger ett styrkespråk som passar Spår 1. Kan vara bonus, inte kärna. |
| **Mini-IPIP (20 frågor)** | Big Five kort | Public domain | Bra som **kamratversion**: buddyn skattar studenten på 20 frågor i tredje person. |
| **Career Construction Interview (Savickas)** | Kvalitativ: förebilder, favoritmedier, favoritberättelse, motto, tidigt minne | Fri metod | Passar en LLM-intervju och kreatörer. Förebilderna säger ofta mer än testet. Kan bli ingångar i Claude-samtalet. |

HEXACO-60 och BFI-2 är bra men bara fria för icke-kommersiell forskning. Undvik dem om You ska bli produkt.

---

## 3. Beslut: ett större Spår 3 i Me Canvas

**Ändrat 2026-12-16 (Anders):** ingen egen canvas. Personligheten blir ett större Spår 3 i Me Canvas,
och **Golden Circle tas bort** (dess Why är i praktiken rotpassionen, What och How överlappar Spår 1 och Relation).
Frågan "varför gör du det du gör?" lever kvar som ingång till rotpassionen i kurskartan.

| Ruta | Fält | Fråga | Hur |
|---|---|---|---|
| 3 · Mätt (vad) | `who.me.personlighet` | Dina resultat och det som sticker ut | Big Five 120 (ca 15 min), RIASEC 60 (ca 7 min), värdekort (ca 10 min). Domäner, extrema fasetter, Holland-kod, topp 5 värdekort. |
| 3 · Andras bild (vad) | `who.me.andras-bild` | Hur ser andra dig? | Buddyn och en person utanför Berghs fyller i kortversionen om dig. Lägg det som skiljer mest. |
| 3b · Stämmer och skaver (varför) | `who.me.stammer-skaver` | Vad känner du igen, vad skaver, och varför? | Reflektion. Det som skaver är ofta det mest intressanta. |

Spår 3 matar rotpassionen som de andra spåren. `who.me.golden-circle` finns kvar i databasen för gamla svar men visas inte.

**Kopplingar (nya rader till kurskartan, avsnitt 7):**

| Från | Till | Vad som flyttas |
|---|---|---|
| who.me (spår 3) | what.target | värdekort till förväntningar, Holland-kod till roll |
| who.me (spår 3) | projekt.brief | hur jag fungerar till `ge-mig` och `ramar` |
| start.suckerpunch | who.me (spår 3) | styrkor att jämföra med testet |

**Mättnad för Spår 3:** låg = inget test gjort · mellan = test gjorda men bara siffror · hög = stämmer och skaver
i egna ord med minst ett exempel, och andras bild jämförd.

---

## 4. Var testet körs

**Rekommendation:** en enkel testsida som serveras av vår befintliga MCP-server (Cloudflare),
till exempel `/test/bigfive`, `/test/riasec`, `/test/varden`, `/test/andra?om=sara`. Sidan räknar
poängen och skriver dem till databasen med studentens `student_id`. Claude läser sedan resultatet
med `las_svar` och tar samtalet därifrån. Ingen 120-frågors-dialog i chatten, det blir segt.

**Manuellt i FigJam (utan Claude):** länka till bigfive-test.com/sv (samma instrument) och
openpsychometrics RIASEC tills vår sida finns. Värdesorteringen görs direkt på tavlan med färdiga lappar.

---

## 5. Hur Claude ska tolka (till kurskartan)

1. **Inga typer, inga diagnoser.** Prata om tendenser och spännvidd, aldrig "du är en X".
   Personlighet är ingen begränsning, den säger var det kostar mer eller mindre energi.
2. **Byt ord på neuroticism.** Säg *stresskänslighet* eller *emotionell reaktivitet*. Ett högt värde
   betyder ofta stark kvalitetskänsla och tidig varningsklocka, säg det också.
3. **Fasetterna är guldet.** Två personer med samma öppenhet kan vara höga på helt olika fasetter
   (estetik kontra intellekt). Fråga om de två högsta och två lägsta fasetterna.
4. **Från siffra till exempel.** "Du har högt på prestationsdrift. När märktes det senast i ett projekt?"
   Koppla till Passion Canvas och Journeymap.
5. **Det som skaver.** "Vad i resultatet håller du inte med om?" Låt studenten ha rätt, men fråga
   vad buddyn skulle säga.
6. **Andras bild.** Störst skillnad mellan egen och buddyns skattning är en bra fråga, inte ett fel.
7. **Holland-kod till roll.** Konstnärlig + företagsam pekar ofta mot AD/kreativ ledning,
   konstnärlig + undersökande mot UX/strategi, konstnärlig + konventionell mot produktion/design ops.
   Erbjud som hypoteser, aldrig som svar.
8. **16personalities.** Om studenten redan har en typ: översätt ungefärligt (I/E ≈ extraversion,
   N/S ≈ öppenhet, F/T ≈ vänlighet, J/P ≈ samvetsgrannhet, A/T ≈ stresskänslighet omvänt) och
   föreslå ändå vårt test för nyanserna.
9. **Normer.** Vi har inga svenska normer. Använd grova band (låg/mellan/hög) och jämför helst
   studenten med sig själv: vilka drag sticker ut *för hen*.

---

## 6. Integritet (måste beslutas)

Databasen är gemensam och alla ser allas svar. Personlighetspoäng är känsligare än en lista
med passioner. Förslag: rå poäng sparas bara om studenten vill, eller i en egen flik som bara
läraren och studentens Claude läser. I Svar skriver vi det studenten själv formulerar
(*så funkar jag*, *stämmer*, *skaver*). Säg tydligt till studenterna att testet är för
självinsikt, inte bedömning, och att det aldrig betygsätts.

---

## 7. Nästa steg om du gillar riktningen

1. ~~Bestäm paketet~~ **Beslutat 2026-12-16: fullt paket** (Big Five 120, RIASEC, värdekort, andras bild). Kvar: integritetsmodellen.
2. Lägg in `who.me.andras-bild` och `who.me.stammer-skaver` i Fält-fliken och kurskartan, dölj `who.me.golden-circle`.
3. Översätt RIASEC-markörerna och värdekorten till svenska (granskas av dig/Erik).
4. Bygg testsidorna i MCP-servern.
5. ~~Bygg i FigJam~~ Gjort 2026-12-16 i You 2027 (Alla canvasar v3). Studentmallen och "You pilot" är inte ändrade.

## Källor

- IPIP, public domain: https://www.ipip.ori.org/
- Big Five svensk översättning, MIT: npm `@alheimsins/b5-johnson-120-ipip-neo-pi-r` (data/sv)
- RIASEC-markörerna: https://openpsychometrics.org/tests/RIASEC/ (Liao, Armstrong & Rounds 2008, doi 10.1016/j.jvb.2007.12.002)
- O\*NET Interest Profiler, CC BY 4.0: https://www.onetcenter.org/IPSF.html
- Big Five mot MBTI-liknande test: https://scientificamerican.com/article/personality-tests-arent-all-the-same-some-work-better-than-others
- IPIP-VIA: https://ipip.ori.org/IPIP-VIA-R_Table.html
