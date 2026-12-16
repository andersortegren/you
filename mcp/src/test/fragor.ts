// Frågebanker för Me Canvas spår 3. Svensk text granskas i ovningar/personlighet-fragor.md.

export type Domän = "O" | "C" | "E" | "A" | "N";

export const DOMANER: Record<Domän, { namn: string; fasetter: string[] }> = {
  O: { namn: "Öppenhet", fasetter: ["fantasi", "estetik", "känslor", "äventyrlighet", "intellekt", "ifrågasättande"] },
  C: { namn: "Samvetsgrannhet", fasetter: ["självtillit", "ordning", "pliktkänsla", "prestationsdrift", "självdisciplin", "eftertänksamhet"] },
  E: { namn: "Extraversion", fasetter: ["värme", "sällskaplighet", "självhävdelse", "aktivitet", "spänningssökande", "glädje"] },
  A: { namn: "Vänlighet", fasetter: ["tillit", "uppriktighet", "hjälpsamhet", "samarbetsvilja", "blygsamhet", "medkänsla"] },
  N: { namn: "Stresskänslighet", fasetter: ["oro", "ilska", "nedstämdhet", "självmedvetenhet", "impulsivitet", "sårbarhet"] },
};
export const DOMAN_ORDNING: Domän[] = ["O", "C", "E", "A", "N"];

export const SKALA_STAMMER = [
  "Stämmer absolut inte",
  "Stämmer ganska dåligt",
  "Stämmer varken bra eller dåligt",
  "Stämmer ganska bra",
  "Stämmer absolut",
];

// O*NET® Interest Profiler Short Form, U.S. Department of Labor, CC BY 4.0. Svensk översättning (utkast).
export type RiasecBokstav = "P" | "U" | "K" | "S" | "F" | "O";
export const RIASEC_NAMN: Record<RiasecBokstav, string> = {
  P: "Praktisk",
  U: "Undersökande",
  K: "Konstnärlig",
  S: "Social",
  F: "Företagsam",
  O: "Ordnande",
};
export const RIASEC_ORDNING: RiasecBokstav[] = ["P", "U", "K", "S", "F", "O"];
const R: Record<RiasecBokstav, string[]> = {
  P: [
    "Bygga köksskåp", "Lägga tegel eller kakel", "Laga hushållsmaskiner", "Föda upp fisk i en fiskodling",
    "Montera elektroniska komponenter", "Köra lastbil och leverera paket till kontor och hem",
    "Testa kvaliteten på delar innan de skickas", "Reparera och installera lås",
    "Ställa in och sköta maskiner som tillverkar produkter", "Släcka skogsbränder",
  ],
  U: [
    "Ta fram ett nytt läkemedel", "Undersöka sätt att minska vattenföroreningar", "Göra kemiska experiment",
    "Studera planeternas rörelser", "Undersöka blodprover i mikroskop", "Utreda orsaken till en brand",
    "Hitta ett bättre sätt att förutsäga vädret", "Arbeta i ett biologilabb", "Uppfinna en ersättning för socker",
    "Göra laboratorietester för att identifiera sjukdomar",
  ],
  K: [
    "Skriva böcker eller pjäser", "Spela ett instrument", "Komponera eller arrangera musik", "Teckna och måla bilder",
    "Skapa specialeffekter för film", "Måla kulisser till teaterföreställningar", "Skriva manus till film eller tv",
    "Dansa jazz eller step", "Sjunga i ett band", "Klippa film",
  ],
  S: [
    "Lära ut ett träningsprogram till en person", "Hjälpa människor med personliga eller känslomässiga problem",
    "Ge människor yrkesvägledning", "Arbeta med rehabilitering", "Göra volontärarbete för en ideell organisation",
    "Lära barn att spela en sport", "Lära ut teckenspråk till döva eller hörselskadade",
    "Hjälpa till att leda en gruppterapisession", "Ta hand om barn på en förskola", "Undervisa en gymnasieklass",
  ],
  F: [
    "Köpa och sälja aktier och obligationer", "Driva en butik", "Driva en frisersalong",
    "Leda en avdelning i ett stort företag", "Starta eget företag", "Förhandla affärsavtal",
    "Företräda en klient i en rättstvist", "Marknadsföra en ny klädkollektion", "Sälja varor på ett varuhus",
    "Driva en klädbutik",
  ],
  O: [
    "Bygga ett kalkylark i ett datorprogram", "Korrekturläsa register eller blanketter",
    "Installera programvara på datorerna i ett stort nätverk", "Räkna på en miniräknare",
    "Föra register över in- och utleveranser", "Räkna ut anställdas löner", "Inventera förråd med en handdator",
    "Registrera hyresbetalningar", "Föra lagerlistor", "Stämpla, sortera och dela ut post i en organisation",
  ],
};
// Blandad ordning, så att samma bokstav inte kommer tio gånger i rad.
export const RIASEC: [string, RiasecBokstav][] = Array.from({ length: 10 }, (_, i) =>
  RIASEC_ORDNING.map((b) => [R[b][i], b] as [string, RiasecBokstav]),
).flat();
export const SKALA_GARNA = ["Absolut inte", "Helst inte", "Vet inte", "Gärna", "Väldigt gärna"];

// Arbetsvärden. Struktur från O*NET Work Importance Locator, korten omskrivna med egna ord.
export type Varde = "Prestation" | "Självständighet" | "Erkännande" | "Relationer" | "Stöd" | "Arbetsvillkor";
export const VARDEN: { varde: Varde; vikt: number }[] = [
  { varde: "Prestation", vikt: 3 },
  { varde: "Självständighet", vikt: 2 },
  { varde: "Erkännande", vikt: 2 },
  { varde: "Relationer", vikt: 2 },
  { varde: "Stöd", vikt: 2 },
  { varde: "Arbetsvillkor", vikt: 1 },
];
export const KORT: { id: string; text: string; varde: Varde }[] = [
  { id: "A", text: "jag får använda det jag är bra på", varde: "Prestation" },
  { id: "B", text: "företaget behandlar mig rättvist", varde: "Stöd" },
  { id: "C", text: "jag har mycket att göra hela tiden", varde: "Arbetsvillkor" },
  { id: "D", text: "det finns möjlighet att avancera", varde: "Erkännande" },
  { id: "E", text: "jag får leda och ge andra riktning", varde: "Erkännande" },
  { id: "F", text: "jobbet ger mig känslan av att ha åstadkommit något", varde: "Prestation" },
  { id: "G", text: "lönen står sig väl mot andras", varde: "Arbetsvillkor" },
  { id: "H", text: "kollegorna är lätta att komma överens med", varde: "Relationer" },
  { id: "I", text: "jag får testa mina egna idéer", varde: "Självständighet" },
  { id: "J", text: "jag kan jobba ensam", varde: "Arbetsvillkor" },
  { id: "K", text: "jag aldrig behöver göra något som går emot min moral", varde: "Relationer" },
  { id: "L", text: "jag får erkännande för det jag gör", varde: "Erkännande" },
  { id: "M", text: "jag får fatta egna beslut", varde: "Självständighet" },
  { id: "N", text: "anställningen är trygg", varde: "Arbetsvillkor" },
  { id: "O", text: "jag får göra saker för andra människor", varde: "Relationer" },
  { id: "P", text: "chefen står upp för sina medarbetare", varde: "Stöd" },
  { id: "Q", text: "chefen lär upp sina medarbetare väl", varde: "Stöd" },
  { id: "R", text: "jag får göra något nytt varje dag", varde: "Arbetsvillkor" },
  { id: "S", text: "arbetsmiljön är bra", varde: "Arbetsvillkor" },
  { id: "T", text: "jag kan planera mitt arbete utan att någon står över mig", varde: "Självständighet" },
];

// Andras bild: Mini-IPIP (Donnellan m.fl. 2006, public domain) i tredje person. {n} = studentens förnamn.
export const MINI_IPIP: [string, Domän, 1 | -1][] = [
  ["{n} är festens medelpunkt.", "E", 1],
  ["{n} känner med andra när de mår dåligt.", "A", 1],
  ["{n} gör sysslor direkt.", "C", 1],
  ["{n} har ofta humörsvängningar.", "N", 1],
  ["{n} har livlig fantasi.", "O", 1],
  ["{n} pratar inte så mycket.", "E", -1],
  ["{n} är inte intresserad av andras problem.", "A", -1],
  ["{n} glömmer ofta att lägga tillbaka saker där de ska vara.", "C", -1],
  ["{n} är avslappnad för det mesta.", "N", -1],
  ["{n} är inte intresserad av abstrakta idéer.", "O", -1],
  ["{n} pratar med många olika människor på fester.", "E", 1],
  ["{n} känner av andras känslor.", "A", 1],
  ["{n} gillar ordning.", "C", 1],
  ["{n} blir lätt upprörd.", "N", 1],
  ["{n} har svårt att förstå abstrakta idéer.", "O", -1],
  ["{n} håller sig i bakgrunden.", "E", -1],
  ["{n} bryr sig inte så mycket om andra.", "A", -1],
  ["{n} ställer ofta till det.", "C", -1],
  ["{n} är sällan nedstämd.", "N", -1],
  ["{n} har inte så bra fantasi.", "O", -1],
];
export const OPPNA = [
  { id: "basta", fraga: "Berätta om ett tillfälle när {n} var som bäst. Vad gjorde {n}?" },
  { id: "rakna", fraga: "Vad kan man alltid räkna med {n} för?" },
  { id: "mer", fraga: "Vad borde {n} göra mer av, eller mindre av?" },
];
export const RELATIONER = ["Buddy i klassen", "Någon annan på Berghs", "Kollega eller chef", "Vän", "Familj", "Annat"];
