# You: en källa, två gränssnitt (förslag v0.1)

## Idén i en mening
Kursen beskrivs en gång som strukturerad data (`kurs.yaml`). FigJam-boarden byggs från den, och Claude använder samma struktur när en student jobbar med text. Båda skriver till samma fält-id.

## Tre lager
1. **Kursdefinition** (`kurs.yaml`): moduler → canvasar → fält. Varje fält har ett id, t.ex. `who.me.rotpassion`, plus fråga, instruktion och status (klar / utkast / saknas). Det är här ni diskuterar och ändrar kursen.
2. **Studentsvar** (`studenter/<namn>.yaml`): en fil per student med svar per fält-id. Exempel:
   ```yaml
   student: Exempel Exempelsson
   svar:
     who.me.rotpassion: ["Att göra det komplexa begripligt"]
     what.target.topp3: ["Byrå A", "Inhouse B", "Startup C"]
   ```
3. **Gränssnitt**
   - **FigJam**: varje fält är en sektion som heter `<rubrik> · <fält-id>`. Stickies i sektionen = svar. Claude kan läsa stickies och spara i studentfilen, eller skriva svar från filen som stickies.
   - **Claude**: studenten svarar i text, Claude ställer canvasens frågor i ordning, sparar i studentfilen och uppdaterar boarden.

## Arbetsflöde för att ändra kursen
Stickies i "Förslag och frågor" per modul → beslut → ändring i `kurs.yaml` → boarden byggs om (struktur och texter, studenternas stickies rörs inte).

## Kända begränsningar i v1
- Canvasarna är ett rutnät av fält, inte de gamla diagonala formerna. Lättare att bygga om och synka, men mindre ikoniskt. Kan läggas på som grafik senare.
- Synken är inte automatisk än. Den körs av Claude på begäran ("synka Me Canvas för Anna").
- Kreativ brief, projektpitch, tidplan/risk och Digital Canvas saknar innehåll (status: saknas).
- Studentversionen behöver en board per student (eller per grupp). Det här är kursens mall.
