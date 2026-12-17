# You · kursens filer

Kursen You på Berghs, i tre lager med varsin källa:

1. **Kursens struktur** (moduler, canvasar, fält med id som `who.me.rotpassion`): Google Sheet "You · databas", fliken **Fält**. Sheet vinner alltid vid konflikt.
2. **Kursens logik** (vad vi vill förstå, kopplingar, mättnad): [`kurs-karta.md`](kurs-karta.md). Läses av Claude eller annan LLM vid intervju.
3. **Studentens svar**: samma Sheet, fliken **Svar** (och **Ledtrådar**), en rad per svar med `student_id`. Nås via MCP-servern i `mcp/` (You-connectorn). FigJam är frontend där studenten drar lappar.

## Övrigt i repot
- `start/`: paketet till studenter: startguide, projektinstruktion för Claude och pilotplan.
- `mcp/`: MCP-servern (Cloudflare Worker) som ger Claude och ChatGPT kurskartan och databasen.
- `frontend/`: tidigt test, artifact-frontenden "You canvasar" och Apps Script mot det gamla arket "You". Används inte av studenterna.
- `studenter/`: påhittad teststudent (Alex Exempel) från tidigt test.
- `logg.md`: ändringslogg.
- `arkiv/`: `kurs.yaml` och `seed.py`, den första kursdefinitionen som fyllde Sheet och byggde första FigJam-tavlan. Underhålls inte längre (2026-12-16). Behövs kursstrukturen som fil, exportera Fält-fliken i stället.

## Ändra kursen
Beslut → ändra Fält-fliken i Sheet (struktur) och/eller `kurs-karta.md` (logik) → generera om FigJam-vyer vid behov.
