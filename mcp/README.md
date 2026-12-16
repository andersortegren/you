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

Prompten `intervju` startar ett samtal (syns som snabbkommando i Claude).

## Adresser

- Student: `https://<worker>/mcp/<student_id>/<nyckel>`. Nyckeln räknas fram ur `LINK_SECRET`,
  så länken ger bara åtkomst till den studentens rader. Läcker en länk: byt `LINK_SECRET`, alla länkar byts.
- Lärare: `https://<worker>/larare/<LINK_SECRET>` listar alla studenter i Studenter-fliken med sina länkar.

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
