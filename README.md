# You · kursens filer

Kursen You på Berghs, i tre lager med varsin källa:

1. **Kursens struktur** (moduler, canvasar, fält med id som `who.me.rotpassion`): Google Sheet "You · databas", fliken **Fält**. Sheet vinner alltid vid konflikt.
2. **Kursens logik** (vad vi vill förstå, kopplingar, mättnad): [`kurs-karta.md`](kurs-karta.md). Läses av Claude eller annan LLM vid intervju.
3. **Studentens svar**: samma Sheet, fliken **Svar** (och **Ledtrådar**), en rad per svar med `student_id`. Nås via MCP-servern i `mcp/` (You-connectorn). FigJam är frontend där studenten drar lappar.

## Övrigt i repot
- `start/`: paketet till studenter: startguide, projektinstruktion för Claude och pilotplan.
- `mcp/`: MCP-servern (Cloudflare Worker) som ger Claude och ChatGPT kurskartan och databasen.
- `logg.md`: ändringslogg.
- `arkiv/`: sådant som inte används längre (sedan 2026-12-16/17): `kurs.yaml` och `seed.py` (första kursdefinitionen; behövs strukturen som fil, exportera Fält-fliken), `frontend/` (artifact-frontenden "You canvasar" och Apps Script mot det gamla arket, nu "ARKIV · You"), `studenter/` (påhittade teststudenten Alex Exempel).

## Ändra kursen
Beslut → ändra Fält-fliken i Sheet (struktur) och/eller `kurs-karta.md` (logik) → generera om FigJam-vyer vid behov.
