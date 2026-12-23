# Lärarverktyg

Fristående verktyg för läraren som delar samma klasslistor.

| Mapp | Innehåll |
|---|---|
| `klasser/` | Klasslistor: klistra in från Excel, redigera, säkerhetskopiera |
| `namn/` | Namnplockare, även som litet fönster ovanpå andra program |
| `gemensamt/` | Kod och stil som alla verktyg använder |

Planerat: placering i klassrummet med regler, och utskrift av listor.

## Så hänger det ihop

- Varje verktyg är en vanlig HTML-sida. Inget behöver byggas eller installeras.
- Utseendet kommer från PT Design 2.0 (`https://patricktegnefur.github.io/brand/`).
- `gemensamt/klasser.js` är det enda stället som läser och sparar klasser. Nya verktyg använder den i stället för att spara själva.

## Elevnamn

Elevnamn sparas bara i webbläsaren (localStorage). De skickas aldrig till någon server.
**Lägg aldrig in riktiga elevnamn eller säkerhetskopior i det här repot.** Det är öppet för alla.
