# You · kursens filer

Kursen You på Berghs, i tre lager med varsin källa:

1. **Kursens struktur** (moduler, canvasar, fält med id som `who.me.rotpassion`): Google Sheet "You", fliken **Fält**. Sheet vinner alltid vid konflikt.
2. **Kursens logik** (vad vi vill förstå, kopplingar, mättnad): [`kurs-karta.md`](kurs-karta.md). Läses av Claude eller annan LLM vid intervju.
3. **Studentens svar**: Google Sheet "You", fliken **Svar** (och **Ledtrådar**). FigJam är frontend där studenten drar lappar.

## Övrigt i repot
- `start/`: paketet till studenter: startguide, projektinstruktion för Claude och pilotplan.
- `frontend/`: artifact-frontenden "You canvasar" och Apps Script mot Sheet.
- `studenter/`: påhittad teststudent (Alex Exempel) från tidigt test.
- `logg.md`: ändringslogg.
- `arkiv/`: `kurs.yaml` och `seed.py`, den första kursdefinitionen som fyllde Sheet och byggde första FigJam-tavlan. Underhålls inte längre (2026-12-16). Behövs kursstrukturen som fil, exportera Fält-fliken i stället.

## Ändra kursen
Beslut → ändra Fält-fliken i Sheet (struktur) och/eller `kurs-karta.md` (logik) → generera om FigJam-vyer vid behov.
