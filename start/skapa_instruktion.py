"""Fyller i projektinstruktionen för studenter.

Användning:
  python3 start/skapa_instruktion.py <student_id> "<Namn>" [<student_id> "<Namn>" ...]

Skriver start/instruktioner/<student_id>.md (ignoreras av git, innehåller namn).
"""
import pathlib
import sys

KURS = {
    "sheet_id": "1i38zBGgWKUARA_L5qwuVOjs4qm4UEfmUgk0MvJw39H4",
    "kurskarta_id": "1NpBr8zzPhboH57C0UVA3oYV-nXuiREX1",
}

def skapa(root, mall, student_id, namn):
    text = mall
    for k, v in dict(KURS, student_id=student_id, namn=namn).items():
        text = text.replace("{{" + k + "}}", v)
    if "{{" in text:
        sys.exit("Ej ifyllt: " + text[text.index("{{"):text.index("}}") + 2])
    ut = root / "instruktioner" / f"{student_id}.md"
    ut.parent.mkdir(exist_ok=True)
    ut.write_text(text)
    return ut

def main():
    args = sys.argv[1:]
    if not args or len(args) % 2:
        sys.exit(__doc__)
    root = pathlib.Path(__file__).parent
    mall = (root / "projektinstruktion.md").read_text()
    mall = mall[mall.index("\n---\n") + 5:].lstrip()  # bara texten under strecket
    for sid, namn in zip(args[::2], args[1::2]):
        print(skapa(root, mall, sid, namn))

if __name__ == "__main__":
    main()
