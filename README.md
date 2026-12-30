# Lärarverktyg

Fristående verktyg för läraren som delar samma klasslistor.

| Mapp | Innehåll |
|---|---|
| `klasser/` | Klasslistor: skriv in, klistra in eller läs in från Excel, redigera, spara som Excel, säkerhetskopiera |
| `namn/` | Namnplockare, även som litet fönster ovanpå andra program |
| `grupper/` | Slumpa grupper: blandade nivåer, liknande nivåer eller ren slump. `dela.js` räknar ut indelningen, `grupper.js` sköter sidan |
| `placering/` | Bygg salen, skriv regler för elever, slumpa och skriv ut placeringen |
| `karta/`, `kartprojektioner/` | Leder vidare till ADlas (github.com/PatrickTegnefur/adlas), så att gamla länkar fungerar. Ta inte bort dem |
| `miniraknare/` | Miniräknare med prioriteringsregler och historik, med tavelläge och litet fönster. `rakna.js` räknar, `miniraknare.js` sköter sidan |
| `trippmatare/` | Skickar vidare till matteverktyg, dit Trippmätaren har flyttat |
| `klasstimer/` | Timer med en tid eller flera delar i följd (Eget, Par, Alla), som går att spara som pass, med uppmaningar till eleverna om man vill, gjord för litet fönster. `klocka.js` räknar tiden, `figur.js` ritar stapeln, cirkeln och timglaset, `ljud.js` har signalerna, `musik.js` musiken medan tiden går, `klasstimer.js` sköter sidan, `takt.js` håller takten när sidan ligger i bakgrunden |
| `paus/` | Brain break: sten, sax, påse mot tavlan, sant eller falskt, räkneduell och Vilken ska bort? (direkt på `paus/#vilken-ska-bort`). `pastaenden.js` är påståendena, `tavlor.js` är tavlorna i Vilken ska bort?, `paus.js` har aktiviteterna |
| `start/` | Startsidan. `verktyg.js` är listan med alla verktyg |
| `gemensamt/` | Kod och stil som alla verktyg använder |

`app.webmanifest` gör att webbläsaren kan installera verktygen som en app i Aktivitetsfältet. Appen öppnar startsidan. Högerklicka på ikonen i Aktivitetsfältet för att gå direkt till Närvaro.
Appikonen är PT-loggan (`gemensamt/pt-ikon-*.png`). iPhone använder `pt-ikon-180.png`, och bänkikonen (`ikon-192.png`) hör till genvägarna.
Närvaron gäller bara samma dag och sparas utan historik.

Fliken Skriv ut i Placering (`placering/utskrift.js`) gör lektionsblad, klasslistor med kryssrutor och bilder.

## Så hänger det ihop

- Varje verktyg är en vanlig HTML-sida. Inget behöver byggas eller installeras.
- Utseendet kommer från PT Design 2.0 (`https://patricktegnefur.github.io/brand/`).
- `gemensamt/klasser.js` är det enda stället som läser och sparar klasser. Nya verktyg använder den i stället för att spara själva.

## Startsidan

Lägg till ett verktyg genom att kopiera ett block i `start/verktyg.js`. Verktyg i andra repon får sin adress i `SIDOR` överst i filen. Ikonerna ligger längst ned.

Hemskärmen (appikoner, sökning och docka) är gemensam för alla samlingssidor och ligger i `brand/hemskarm.js` och `brand/hemskarm.css` i repot PatrickTegnefur.github.io. Dockan sparas i webbläsaren.

## Fjärrstyrning

Namnplockaren har snabbtangenter. `namn/namnplockare.ahk` (AutoHotkey 2) skickar dem till det lilla fönstret medan ett annat program är framme,
till exempel från en Razer Tartarus eller en 8BitDo Micro i tangentbordsläge. Bara knapptryckningar skickas, aldrig namn.

## När du ändrar en fil

Webbläsare sparar gamla versioner av filerna en stund. Därför slutar länkarna i HTML-filerna på `?v=37`.
Ändrar du en `.js`- eller `.css`-fil: höj siffran på alla ställen i alla HTML-filer, så hämtas den nya direkt.

## Demoläge

En länk som slutar på `?demo` visar verktygen med påhittade elever, till exempel `https://patricktegnefur.github.io/lararverktyg/?demo`.
Demoläget har ett eget minne (sessionStorage) som töms när fliken stängs. Det läser och ändrar aldrig de riktiga klasserna.

## Grundprincip: elevuppgifter stannar på datorn

Namn, regler och placeringar sparas bara i webbläsaren (localStorage) eller i en fil som läraren själv sparar. De skickas aldrig till någon server.

- Varje sida har en spärr (Content-Security-Policy) som stoppar försök att skicka uppgifter. Nya sidor ska ha samma rad.
- **Lägg aldrig in riktiga elevnamn eller säkerhetskopior i det här repot.** Det är öppet för alla.
- Testa bara med påhittade namn.

## Regler är bara för läraren

- Skriv aldrig in känsliga uppgifter, till exempel om stöd eller diagnoser. En regel säger var eleven sitter ("långt fram"), aldrig varför.
- Regler ska aldrig kunna synas för elever. De är dolda tills läraren väljer Visa reglerna, och döljs igen när sidan laddas om eller visas för klassen. De följer inte med på utskrifter, bilder eller i Excel-filer.
- Märkningar (till exempel "Pratsam") och elevernas önskemål är regler och skyddas på samma sätt. Ett önskemål räknas först när läraren har godkänt det, och lärarens egna regler går alltid före.

## Siffrorna 1 till 5

Siffrorna i Slumpa grupper är samma som vid prov i Placering (`lv-placering.siffror`). De finns på sidan bara medan läraren har rutan öppen och syns aldrig i Visa för klassen.
Tänk på att gruppernas sammansättning kan avslöja nivån när liknande nivåer är valt. Därför slumpas gruppernas ordning.

## Villkor

© Patrick Tegnefur. Använd gärna verktygen i din undervisning och låt dig inspireras, men kopiera eller publicera inte koden och innehållet vidare utan samtycke. Hela texten finns i [LICENSE.md](LICENSE.md).
