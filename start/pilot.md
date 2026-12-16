# Pilot: ny student från noll

Mål: se vad paketeringen till studenter kräver, innan kursstart VT27. Intervjuflödet testas senare.

## Upplägg (ändrat 2026-12-16: delat)
En FigJam och en databas för hela kursen. Varje student har en egen sida i FigJam och egna rader
(student_id) i databasen. Studenten får en färdig instruktion och gör bara inbjudningar, connectors,
projekt och "Starta You". Se `startguide.md`.

1. Anders kör startguiden med ett nytt Google-konto som studenten `pilot`.
2. Det som skaver rättas.
3. Erik kör samma guide utan förkunskap.

## Material
| Del | Var |
|---|---|
| Databas (delad) | Google Sheet "You · databas" `1i38zBGgWKUARA_L5qwuVOjs4qm4UEfmUgk0MvJw39H4` |
| FigJam (delad) | "You pilot" `Y6boUJFeCkToHkfPQhsYGe`. Sidan "Mall (rör ej)" är mallen, en sida per student. |
| Kurskarta | `kurs-karta.md`, kopia i Drive `1NpBr8zzPhboH57C0UVA3oYV-nXuiREX1` som Claude läser |
| Instruktionsmall | `projektinstruktion.md`, fylls i med `skapa_instruktion.py` |
| Guide | `startguide.md` |

## Lägga till en student (läraren, med Claude)
1. Klona sidan "Mall (rör ej)" i FigJam till en ny sida med studentens namn. Sätt shared plugin data
   `you` / `student_id` på sidan.
2. Lägg till en rad i Studenter (student_id, Namn, Grupp, Skapad).
3. Kör `python3 start/skapa_instruktion.py <student_id> "<Namn>" <sid-id>` och skicka texten till studenten.
4. Bjud in studenten till FigJam-filen (redigera) och databasen (redigera).

## Kända frågor att pröva
- **Figmas anropstak:** taket beror på studentens plats i teamet som äger filen. Collab/View ger 20 anrop
  i månaden. Filen behöver ligga i ett Figma Education-team där studenterna är medlemmar. Testa vad en
  inbjuden student faktiskt får.
- Räcker gratiskontot i Claude för en hel session (meddelandegräns, connectors)?
- Klarar Claude att bara röra sin egen sida och sina egna rader?
- Blir FigJam-filen tung med 25 sidor à cirka 700 objekt?
- Om kurs-karta.md ändras i repot måste kopian i Drive uppdateras.

## Notera per steg
| Steg | Tid | Fastnade / gissade | Åtgärd |
|---|---|---|---|
| 1. Tacka ja | | | |
| 2. Claude | | | |
| 3. Starta You | | | |
