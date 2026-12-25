# Lärarverktyg

Fristående verktyg för läraren som delar samma klasslistor.

| Mapp | Innehåll |
|---|---|
| `klasser/` | Klasslistor: klistra in eller läs in från Excel, redigera, spara som Excel, säkerhetskopiera |
| `namn/` | Namnplockare, även som litet fönster ovanpå andra program |
| `placering/` | Bygg salen, skriv regler för elever, slumpa och skriv ut placeringen |
| `karta/` | Kartövningar: välj karta (Sverige, Norden, USA, en världsdel eller hela världen) och till exempel landskap, städer, sjöar, länder, huvudstäder, flaggor, hav, floder, berg, vulkaner, jordbävningar, koordinater eller tidszoner, dela som länk eller skriv ut med facit |
| `kartprojektioner/` | Färdig elevövning: jämför Mercator och Equal Earth, dra länder över kartan och gissa vilket land som är störst |
| `miniraknare/` | Miniräknare med prioriteringsregler och historik, med tavelläge och litet fönster. `rakna.js` räknar, `miniraknare.js` sköter sidan |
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

Lägg till ett verktyg genom att kopiera ett block i `start/verktyg.js`. Verktyg i andra repon får sin adress i `SIDOR` överst i filen.

## Kartövningar

Läraren och eleven använder samma sida, `karta/`. Hela övningen ligger i länken efter `#`, så inget skickas till någon server.
Eleven kan välja mellan lägena Lär, Flerval, Klicka, Svår och Skriv (`karta/elev.js`). Repetition och personbästa (`karta/minne.js`) sparas bara i elevens webbläsare, utan namn.
Den som kan läsa länken kan se vilka platser som ingår, så verktyget passar övning bättre än prov.

Utan något efter `#` visas startvyn med färdiga övningar (`karta/startvy.js`). Korten står i listan `KORT`. Kartbilderna och jordgloben i `karta/startbilder.js` görs av `karta/skapa-startbilder.py`.
Övningen om EU, Nato och Norden ligger i `karta/medlem.js`. Ändra medlemsländerna i `MEDLEMSKAP` i `karta/platser.js`.

`karta/platser.js` beskriver allt som går att öva på. Flaggorna i `karta/flaggor/` kommer från github.com/hjnilsson/country-flags (fria att använda).
`karta/kartor/` innehåller färdig kartdata från Natural Earth (fri att använda), en fil per karta. De är gjorda med `karta/skapa-karta.py`, som bara behövs om kartorna ska ändras. Jordplattorna på världskartan kommer från Peter Bird (2003) via github.com/fraxen/tectonicplates (licens ODC-BY, källan ska anges). Vilka länder, hav, floder och berg som är med, och vad de heter, står i `karta/underlag.py`. Samma skript gör `kartprojektioner/varlden.js`.
Sveriges landskap kommer från github.com/perliedman/svenska-landskap (CC0, bygger på Lantmäteriets data). Åarna i södra Sverige finns inte i Natural Earth. De är förenklade linjer som följer orterna längs ån och står i `EGNA_FLODER` i `underlag.py`.
Där står också namn, huvudstäder och grupper. Krim ritas som en del av Ukraina och Golanhöjderna som en del av Syrien, till skillnad från i originaldatan.

## Fjärrstyrning

Namnplockaren har snabbtangenter. `namn/namnplockare.ahk` (AutoHotkey 2) skickar dem till det lilla fönstret medan ett annat program är framme,
till exempel från en Razer Tartarus eller en 8BitDo Micro i tangentbordsläge. Bara knapptryckningar skickas, aldrig namn.

## När du ändrar en fil

Webbläsare sparar gamla versioner av filerna en stund. Därför slutar länkarna i HTML-filerna på `?v=26`.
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
