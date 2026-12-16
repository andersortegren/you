"""Fyller i projektinstruktionen för en student.

Användning:
  python3 start/skapa_instruktion.py <student_id> "<Namn>" <sid-id i FigJam, t.ex. 3:1121>

Skriver start/instruktioner/<student_id>.md. Texten under strecket skickas till studenten.
"""
import pathlib
import sys

KURS = {
    "sheet_id": "1i38zBGgWKUARA_L5qwuVOjs4qm4UEfmUgk0MvJw39H4",
    "figjam_key": "Y6boUJFeCkToHkfPQhsYGe",
    "kurskarta_id": "1NpBr8zzPhboH57C0UVA3oYV-nXuiREX1",
}

def main():
    student_id, namn, sida_id = sys.argv[1:4]
    root = pathlib.Path(__file__).parent
    text = (root / "projektinstruktion.md").read_text()
    text = text[text.index("---") + 4:]  # bara texten under strecket
    varden = dict(KURS, student_id=student_id, namn=namn, sida_id=sida_id,
                  sida_node=sida_id.replace(":", "-"))
    for k, v in varden.items():
        text = text.replace("{{" + k + "}}", v)
    if "{{" in text:
        sys.exit("Ej ifyllt: " + text[text.index("{{"):text.index("}}") + 2])
    ut = root / "instruktioner" / f"{student_id}.md"
    ut.parent.mkdir(exist_ok=True)
    ut.write_text(text.lstrip())
    print(ut)

if __name__ == "__main__":
    main()
