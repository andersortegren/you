/**
 * You · mejl vid ny synpunkt
 *
 * Kollar fliken Synpunkter i "You · databas" var 15:e minut och mejlar
 * nya rader till MOTTAGARE. Skickas från kontot som installerar skriptet.
 *
 * Installera (en gång):
 * 1. Öppna databasen → Tillägg → Apps Script. Klistra in hela filen.
 * 2. Ändra MOTTAGARE nedan (flera adresser, komma emellan).
 * 3. Välj funktionen "installera" i listan och tryck Kör. Godkänn behörigheterna.
 *    Befintliga synpunkter räknas som lästa, bara nya mejlas.
 * Testa: välj "testmejl" och tryck Kör.
 * Stäng av: välj "avinstallera" och tryck Kör.
 */

const MOTTAGARE = 'anders@exempel.se, erik@exempel.se';
const FLIK = 'Synpunkter';
const NYCKEL = 'synpunkter_lasta_rader';

function installera() {
  avinstallera();
  ScriptApp.newTrigger('kollaSynpunkter').timeBased().everyMinutes(15).create();
  PropertiesService.getScriptProperties().setProperty(NYCKEL, String(antalRader_()));
}

function avinstallera() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'kollaSynpunkter')
    .forEach(t => ScriptApp.deleteTrigger(t));
}

function kollaSynpunkter() {
  const props = PropertiesService.getScriptProperties();
  const flik = SpreadsheetApp.getActive().getSheetByName(FLIK);
  if (!flik) return;
  const data = flik.getDataRange().getValues();
  const lasta = Number(props.getProperty(NYCKEL) || data.length);
  if (data.length <= lasta) return;

  const rubrik = data[0];
  const nya = data.slice(Math.max(lasta, 1)).map(rad => {
    const o = {};
    rubrik.forEach((r, i) => (o[r] = rad[i]));
    return o;
  });

  const text = nya.map(s =>
    `${s['student_id']} · ${s['Typ']} · ${s['Källa']}\n${s['Text']}\n(${s['synpunkt_id']}, ${s['Skapad']})`
  ).join('\n\n');

  MailApp.sendEmail({
    to: MOTTAGARE,
    subject: `You: ${nya.length} ny${nya.length > 1 ? 'a' : ''} synpunkt${nya.length > 1 ? 'er' : ''}`,
    body: text + '\n\nAlla synpunkter: lärarvyn, sidan Synpunkter.',
  });
  props.setProperty(NYCKEL, String(data.length));
}

function testmejl() {
  MailApp.sendEmail({ to: MOTTAGARE, subject: 'You: testmejl', body: 'Synpunktsmejlet fungerar.' });
}

function antalRader_() {
  const flik = SpreadsheetApp.getActive().getSheetByName(FLIK);
  return flik ? flik.getLastRow() : 0;
}
