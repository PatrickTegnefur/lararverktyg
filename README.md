# Lärarverktyg

Fristående verktyg för läraren som delar samma klasslistor.

| Mapp | Innehåll |
|---|---|
| `klasser/` | Klasslistor: klistra in från Excel, redigera, säkerhetskopiera |
| `namn/` | Namnplockare, även som litet fönster ovanpå andra program |
| `placering/` | Bygg salen, skriv regler för elever, slumpa och skriv ut placeringen |
| `gemensamt/` | Kod och stil som alla verktyg använder |

Planerat: utskrift av klasslistor med kryssrutor.

## Så hänger det ihop

- Varje verktyg är en vanlig HTML-sida. Inget behöver byggas eller installeras.
- Utseendet kommer från PT Design 2.0 (`https://patricktegnefur.github.io/brand/`).
- `gemensamt/klasser.js` är det enda stället som läser och sparar klasser. Nya verktyg använder den i stället för att spara själva.

## Grundprincip: elevuppgifter stannar på datorn

Namn, regler och placeringar sparas bara i webbläsaren (localStorage) eller i en fil som läraren själv sparar. De skickas aldrig till någon server.

- Varje sida har en spärr (Content-Security-Policy) som stoppar försök att skicka uppgifter. Nya sidor ska ha samma rad.
- **Lägg aldrig in riktiga elevnamn eller säkerhetskopior i det här repot.** Det är öppet för alla.
- Testa bara med påhittade namn.
