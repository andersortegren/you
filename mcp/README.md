# You · MCP-server

Ger Claude och ChatGPT tillgång till kursens kunskap (`kurs-karta.md`) och studentens rader i databasen
("You · databas"). Körs som en Cloudflare Worker, gratisnivån räcker.

## Verktyg

| Verktyg | Gör |
|---|---|
| `las_karta` | Kurskartan: `grund` (avsnitt 1–5), `kopplingar`, ett `canvas_id` eller `allt` |
| `las_falt` | Fält-fliken (facit för vilka fält som finns) |
| `las_svar` | Studentens Svar och Ledtrådar, antal per canvas och delar studenten markerat klara. Dolda svar visas inte |
| `skriv_svar` | Lägger till svar (`<student_id>-0001` …). Skriver aldrig över |
| `ratta_svar` | Rättar ett svar: ny text, annat fält eller dölj (Dold = ja). Id:t behålls, före och efter loggas i `Ändringar` |
| `foresla_ledtrad` | Lägger till ledtråd (`<student_id>-L0001`), status förslag |
| `uppdatera_ledtrad` | Sätter bekräftad/avfärdad och Blev_svar_id |
| `ratta_ledtrad` | Rättar en ledtråds text, från_svar_id eller till_fält_id, loggas i `Ändringar` |
| `jamfor_tavla` | Tar lapparna från studentens FigJam och säger vad som skiljer mot databasen: dubbletter med ärvt id, lappar utan id, ändrad text, flyttade lappar, rader utan lapp. Ändrar inget |
| `markera_klar` | Studentens egen bedömning att en del (canvas) är klar, eller öppen igen. Fliken `Klart` |
| `lamna_synpunkt` | Sparar studentens synpunkt till lärarna i fliken `Synpunkter` (`<student_id>-S0001`) |
| `mina_lankar` | Studentens testsida, Andras bild-länk och exportsidan, plus meddelandet att skicka |
| `exportera` | Snapshot av allt studenten har i databasen som Markdown, briefen först. Underlag för en presentation |

Prompten `intervju` startar ett samtal (syns som snabbkommando i Claude).

## Adresser

- Student: `https://<worker>/mcp/<student_id>/<nyckel>`. Nyckeln räknas fram ur `LINK_SECRET`,
  så länken ger bara åtkomst till den studentens rader. Läcker en länk: byt `LINK_SECRET`, alla länkar byts.
- Testsida: `https://<worker>/test/<student_id>/<testnyckel>`. Big Five (120), RIASEC (60) och värdekort (20)
  för Me Canvas spår 3. Poängen räknas på servern och bara resultatet skrivs till Svar
  (`who.me.personlighet`, Källa `test`), en rad per domän/resultat. Enskilda svar sparas inte.
- Andras bild: `https://<worker>/andra/<student_id>/<andranyckel>`. 20 påståenden (Mini-IPIP i tredje person)
  och tre öppna frågor, skrivs till `who.me.andras-bild` med Källa `andra`. Namnet på den som svarar sparas inte.
- Test- och andranyckeln är egna HMAC-nycklar, så en delad testlänk ger inte åtkomst till MCP:n.
  Frågorna ligger i `src/test/` (svensk Big Five från `@alheimsins/b5-johnson-120-ipip-neo-pi-r`, MIT).
- Export: `https://<worker>/test/<student_id>/<testnyckel>/export` är studentens snapshot: kreativa briefen först
  (tomma underlagsfält visar kursens svar märkta "inte bekräftat"), sedan alla svar per canvas. Knapp för Skriv ut → PDF,
  och `?format=md` laddar ner samma sak som Markdown-fil. Länkas från testsidans meny och `mina_lankar`.
- Lärare: `https://<worker>/larare` är lärarvyn (`src/admin/`), med inloggning: e-post och personlig pinkod ur hemligheten
  `ADMIN_INLOGG` (en rad per person, `namn@exempel.se 123456`). Inloggningen gäller 30 dagar per enhet, fem fel låser
  adressen i 15 minuter, och en ändrad pinkod loggar ut den personen. Utan `ADMIN_INLOGG` gäller den gamla hemliga länken
  `/larare/<LINK_SECRET>`; när den är satt skickar den gamla länken till inloggningen.
  - **Översikt**: alla studenter × canvasar med antal svar och om studenten själv sagt att delen är klar (✓). Antalet säger
    inget om kvalitet. Öppna ledtrådar, tester, filter på grupp, sök, sortering och CSV (`?format=csv`).
  - **Student** (`/student/<id>`): alla svar per canvas och fält med källa och datum, ledtrådar, tester, länkar,
    borttagna (dolda) svar, rättningar och synpunkter.
  - **Synpunkter**: allt testarna och studenterna skickat (via sin AI eller startsidan). Status ändras i fliken.
  - **Backup**: nattliga backuper, ladda ner som JSON, ta en direkt.
  - **Aktivitet** (med rättningar och synpunkter), **Kursen** (hur många som svarat per fält), **Synk** (id:n, fält och ledtrådar som inte hänger ihop),
    **Kurskartan** (kurs-karta.md som läsbar sida med innehållsförteckning och ankare per nod, länkad från Kursen och studentsidan) och **Länkar** (alla studenters länkar och export; `?format=tsv` på översikten ger dem som text).
  - Studentsidan, översiktens Brief-kolumn och `/student/<id>/brief` går till studentens export (se Export ovan).
  - Förhandsvisning utan databas: `node --experimental-strip-types scripts/forhandsvisning.ts /tmp/vy` skriver sidorna med demodata.

## Backup

Varje natt kl. 03 (cron `0 2 * * *` UTC) läser Workern alla flikar och sparar dem som en JSON i Cloudflare KV
(bindningen `BACKUP`, skapas automatiskt av wrangler vid första deploy). Varje backup sparas i 60 dagar.
Lärarvyns Backup-sida listar dem, laddar ner och kan ta en direkt. Google Sheets egen versionshistorik finns också.

## Driftsättning

Varje push till `main` som rör `mcp/` eller `kurs-karta.md` deployar via GitHub Actions
(Cloudflare-tokenen behöver även rätt att skriva Workers KV)
(`.github/workflows/mcp-deploy.yml`). Kartan byggs in vid deploy, så en ändrad karta kräver ingen annan åtgärd.

GitHub-hemligheter (Settings → Secrets and variables → Actions):

| Namn | Värde |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API-token, mallen "Edit Cloudflare Workers" |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare konto-id |
| `GOOGLE_SA_EMAIL` | Tjänstekontots e-post (`client_email` i JSON-nyckeln) |
| `GOOGLE_SA_KEY` | Hela JSON-nyckelfilen (enklast), eller bara dess `private_key` |
| `LINK_SECRET` | Lång slumpsträng |
| `ADMIN_INLOGG` | Valfri. Lärarnas inloggning, en rad per person: `namn@exempel.se 123456` |

Tjänstekontot måste ha Sheets API påslaget i sitt Google Cloud-projekt, och databasen måste vara delad
med tjänstekontots e-post som redigerare.

## Koppla in

- **Claude:** Inställningar → Connectors → Lägg till anpassad connector → klistra in studentens länk.
  Gratiskonto räcker (max en egen connector).
- **ChatGPT:** Inställningar → Appar → Avancerat → Developer mode på → Skapa app → länken, autentisering
  "Ingen". Kräver Plus eller högre och görs i webbläsaren.

## Lokalt

```
cd mcp && npm ci
npm test            # verktygen mot en låtsasdatabas
npx wrangler dev    # kräver .dev.vars med de tre hemligheterna
```
