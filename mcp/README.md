# You · MCP-server

Ger Claude och ChatGPT tillgång till kursens kunskap (`kurs-karta.md`) och studentens rader i databasen
("You · databas"). Körs som en Cloudflare Worker, gratisnivån räcker.

## Verktyg

| Verktyg | Gör |
|---|---|
| `las_karta` | Kurskartan: `grund` (avsnitt 1–5), `kopplingar`, ett `canvas_id` eller `allt` |
| `las_falt` | Fält-fliken (facit för vilka fält som finns) |
| `las_svar` | Studentens Svar och Ledtrådar, plus antal per canvas |
| `skriv_svar` | Lägger till svar (`<student_id>-0001` …). Skriver aldrig över |
| `foresla_ledtrad` | Lägger till ledtråd (`<student_id>-L0001`), status förslag |
| `uppdatera_ledtrad` | Sätter bekräftad/avfärdad och Blev_svar_id |
| `mina_lankar` | Studentens testsida och Andras bild-länk, plus meddelandet att skicka |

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
- Lärare: `https://<worker>/larare/<LINK_SECRET>` är lärarvyn (bara läsning, `src/admin/`):
  - **Översikt**: alla studenter × canvasar med antal svar och uppskattad mättnad (tom/låg/mellan/hög på mängd och
    spridning över fälten, inte kvalitet), öppna ledtrådar, tester, filter på grupp, sök, sortering och CSV (`?format=csv`).
  - **Student** (`/student/<id>`): alla svar per canvas och fält med källa och datum, ledtrådar, tester och länkar.
  - **Aktivitet**, **Kursen** (hur många som svarat per fält), **Synk** (id:n, fält och ledtrådar som inte hänger ihop)
    **Kurskartan** (kurs-karta.md som läsbar sida med innehållsförteckning och ankare per nod, länkad från Kursen och studentsidan) och **Länkar** (alla studenters länkar och briefen; `?format=tsv` på översikten ger dem som text).
  - Studentsidan och översiktens Brief-kolumn länkar till briefsidan för studenten (`/ville/…`, se nedan).
  - Förhandsvisning utan databas: `node --experimental-strip-types scripts/forhandsvisning.ts /tmp/vy` skriver sidorna med demodata.
- Ville (briefen): `https://<worker>/ville/<villenyckel>` visar alla studenters kreativa brief (`projekt.brief.*`) med hur mycket
  som är ifyllt och "En mening till Ville". `/ville/<villenyckel>/<student_id>` är en students brief, utskriftsvänlig
  (Skriv ut → Spara som PDF). `?format=md` ger samma sak som Markdown (en student eller alla), att klistra in i Google Docs eller mejl.
  Villenyckeln räknas fram ur `LINK_SECRET` och ger bara läsrätt till briefen. Tomma underlagsfält (vem, arbetsplats, roll,
  förväntningar, lucka) visar svaren från kursen märkta "inte bekräftat i briefen ännu". Sidan läser databasen live, ingen export behövs.

## Driftsättning

Varje push till `main` som rör `mcp/` eller `kurs-karta.md` deployar via GitHub Actions
(`.github/workflows/mcp-deploy.yml`). Kartan byggs in vid deploy, så en ändrad karta kräver ingen annan åtgärd.

GitHub-hemligheter (Settings → Secrets and variables → Actions):

| Namn | Värde |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare API-token, mallen "Edit Cloudflare Workers" |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare konto-id |
| `GOOGLE_SA_EMAIL` | Tjänstekontots e-post (`client_email` i JSON-nyckeln) |
| `GOOGLE_SA_KEY` | Hela JSON-nyckelfilen (enklast), eller bara dess `private_key` |
| `LINK_SECRET` | Lång slumpsträng |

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
