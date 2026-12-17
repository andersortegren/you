// You canvasar: webbapp ovanpå kalkylarket "You".
// Sidan (index.html) anropar api() för att läsa och skriva. Bara de flikar och ändringar som sidan behöver är tillåtna.
const SHEET_ID = '1l409RFUxKovyHe--to3XPcw-p9ESs8y5V_vfKNEpqGQ';
const READ_RANGES = ["Kurs!A2:B", "Moduler!A2:E", "Canvasar!A2:H", "'Fält'!A2:G", "Studenter!A2:G", "Svar!A2:I", "Svar!A2:A", "Svar!A2:B", "Studenter!A2:A"];
const STUDENTER = 5, SVAR = 6;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('You canvasar')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function api(tool, argsJson) {
  const args = JSON.parse(argsJson || '{}');
  if (tool === 'get_values') {
    if (READ_RANGES.indexOf(args.range) < 0) throw new Error('Otillåtet område: ' + args.range);
    const r = Sheets.Spreadsheets.Values.get(SHEET_ID, args.range);
    return JSON.stringify({ values: r.values || [] });
  }
  if (tool === 'update_spreadsheet') {
    const reqs = args.requests || [];
    if (!reqs.length || reqs.length > 200) throw new Error('Fel antal ändringar.');
    reqs.forEach(check_);
    Sheets.Spreadsheets.batchUpdate({ requests: reqs }, SHEET_ID);
    return JSON.stringify({ ok: true });
  }
  throw new Error('Okänt anrop: ' + tool);
}

// Släpper bara igenom: nya rader i Svar, ändrade celler i Svar (kolumn C–I) och Studenter (A–E), borttagna rader i Svar.
function check_(q) {
  const keys = Object.keys(q);
  if (keys.length !== 1) throw new Error('Ogiltig ändring.');
  const k = keys[0], v = q[k];
  if (k === 'appendCells') {
    if (v.sheetId !== SVAR || v.fields !== 'userEnteredValue' || v.rows.length !== 1 || v.rows[0].values.length > 9) throw new Error('Ogiltig ny rad.');
    noFormulas_(v.rows);
    return;
  }
  if (k === 'updateCells') {
    const s = v.start || {};
    if (v.fields !== 'userEnteredValue' || v.range || s.rowIndex < 1) throw new Error('Ogiltig celländring.');
    const width = v.rows[0].values.length;
    if (v.rows.length !== 1) throw new Error('Ogiltig celländring.');
    if (s.sheetId === SVAR && s.columnIndex >= 2 && s.columnIndex + width <= 9) { noFormulas_(v.rows); return; }
    if (s.sheetId === STUDENTER && s.columnIndex === 0 && width <= 5) { noFormulas_(v.rows); return; }
    throw new Error('Otillåten celländring.');
  }
  if (k === 'deleteDimension') {
    const r = v.range || {};
    if (r.sheetId === SVAR && r.dimension === 'ROWS' && r.startIndex >= 1 && r.endIndex === r.startIndex + 1) return;
    throw new Error('Otillåten borttagning.');
  }
  throw new Error('Otillåten ändring: ' + k);
}

function noFormulas_(rows) {
  rows.forEach(function (row) {
    row.values.forEach(function (c) {
      const u = c.userEnteredValue || {};
      if (u.formulaValue !== undefined) throw new Error('Formler är inte tillåtna.');
    });
  });
}
