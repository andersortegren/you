# Pilot: ny student från noll

Mål: se vad paketeringen till studenter kräver, innan kursstart VT27. Intervjuflödet testas senare.

## Upplägg (ändrat 2026-12-16)
- **Databas:** en gemensam för klassen, "You · databas". En Svar-flik för alla med `student_id`, svars-id
  per student (`sara-0001`). Studenter har en rad per student, kolumn H FigJam fylls i av studentens Claude.
- **FigJam:** varje student duplicerar mallen "You pilot" (`Y6boUJFeCkToHkfPQhsYGe`, en sida) till sitt
  eget Education-konto. Läraren kan inte förbereda filen, eftersom den måste ligga i studentens team för
  Figmas anropstak.
- **Claude:** varje student får en färdig instruktion (Doc med sitt namn i Drive-mappen
  "Instruktioner CD2527"), skapad med `skapa_instruktion.py`. Kurskartan läses från Drive.

1. Anders kör startguiden med ett nytt konto som studenten `pilot`.
2. Det som skaver rättas.
3. Erik kör samma guide utan förkunskap.

## Lägga till en student
1. Lägg till en rad i Studenter (student_id, Namn, Grupp, Skapad).
2. Kör `python3 start/skapa_instruktion.py <student_id> "<Namn>"` och lägg texten som Doc i instruktionsmappen.

## Kända frågor att pröva
- **Figmas anropstak:** taket beror på studentens plan och plats i teamet som äger filen. Studentens
  egen Education-plan ger 200 anrop/dag. Kontrollera att kopian hamnar där och inte i ett Starter-team.
- Kan studentens Claude skriva i databasen när den är delad med länk (alla med länken kan redigera)?
- Räcker gratiskontot i Claude för en hel session (meddelandegräns, connectors)?
- Klarar Claude att bara röra sina egna rader?
- Om kurs-karta.md ändras i repot måste kopian i Drive uppdateras.

## Notera per steg
| Steg | Tid | Fastnade / gissade | Åtgärd |
|---|---|---|---|
| 1. Figma Education | | | |
| 2. FigJam | | | |
| 3. Claude | | | |
| 4. Starta You | | | |
