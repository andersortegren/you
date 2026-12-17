# Pilot: ny student från noll

Mål: se vad paketeringen till studenter kräver, innan kursstart VT27. Intervjuflödet testas senare.

## Upplägg (ändrat 2026-12-16 kväll: You-connectorn)
- **Databas:** gemensam "You · databas". Studenten når bara sina egna rader via You-connectorn
  (MCP-servern i `mcp/`, personlig länk per student från lärarlistan). Ingen Google-koppling hos studenten.
- **FigJam:** varje student duplicerar mallen "You pilot" (`Y6boUJFeCkToHkfPQhsYGe`) till sitt eget
  Education-konto. Länken klistras in i projektinstruktionen.
- **Claude:** samma projektinstruktion för alla (FigJam-regler), i Drive "You · startpaket".
  Första "Starta You" lägger "Mina länkar" (testsida, Andras bild) i studentens FigJam.

1. Anders kör startguiden med ett nytt konto som studenten `pilot`.
2. Det som skaver rättas.
3. Erik kör samma guide utan förkunskap.

## Lägga till en student
Lägg till en rad i Studenter. Den personliga länken syns sedan i lärarlistan.

## Kända frågor att pröva
- **Figmas anropstak:** taket beror på studentens plan och plats i teamet som äger filen. Studentens
  egen Education-plan ger 200 anrop/dag. Kontrollera att kopian hamnar där och inte i ett Starter-team.
- Räcker gratiskontot i Claude för en hel session (meddelandegräns, connectors)?
- Klarar Claude att bara röra sina egna rader?
- Kurskartan byggs in i MCP-servern vid varje deploy från main. Kopian i Drive behövs inte längre.

## Notera per steg
| Steg | Tid | Fastnade / gissade | Åtgärd |
|---|---|---|---|
| 1. Figma Education | | | |
| 2. FigJam | | | |
| 3. Claude | | | |
| 4. Starta You | | | |
