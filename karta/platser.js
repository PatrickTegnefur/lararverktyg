/* Allt som går att öva på. Varje typ har en rubrik, texter och sina platser.
   En plats har: id (två bokstäver, används i länken), namn, grupp, x och y (mitten på kartan),
   form (land, prick, hav, flod eller berg) och ibland d (SVG-bana), info, flagga, liten och inom.
   "inom": ett klick på Egeiska havet godkänns också när frågan är Medelhavet. */
const $ = id => document.getElementById(id);

const landLista = EUROPA.lander.map(l => ({ id: l.id, namn: l.namn, grupp: l.grupp, x: l.x, y: l.y, d: l.d, form: 'land',
  liten: l.grupp === 'Småstater', flagga: `flaggor/${l.id.toLowerCase()}.svg`, info: l.stad ? `Huvudstad: ${l.stad}` : '' }));

const TYPER = {
  lander: { knapp: 'Länder', titel: 'Länder i Europa', antal: ['land valt', 'länder valda'], fraga: 'Vad heter landet?',
    blad: 'Skriv landets nummer på rätt plats på kartan.', platser: landLista },
  stader: { knapp: 'Huvudstäder', titel: 'Huvudstäder i Europa', antal: ['huvudstad vald', 'huvudstäder valda'], fraga: 'Vad heter huvudstaden?',
    blad: 'Skriv huvudstadens nummer vid rätt prick på kartan.',
    platser: EUROPA.lander.filter(l => l.stad).map(l => ({ id: l.id, namn: l.stad, grupp: l.grupp, x: l.sx, y: l.sy, form: 'prick', info: `Huvudstad i ${l.namn}` })) },
  flaggor: { knapp: 'Flaggor', titel: 'Flaggor i Europa', antal: ['flagga vald', 'flaggor valda'], fraga: 'Vilket land har flaggan?',
    blad: 'Skriv flaggans nummer på rätt land på kartan.', platser: landLista },
  hav: { knapp: 'Hav och bukter', titel: 'Hav och bukter i Europa', antal: ['hav eller bukt vald', 'hav och bukter valda'], fraga: 'Vad heter det markerade vattnet?',
    blad: 'Skriv numret på rätt hav, bukt eller sund på kartan.', platser: NATUR.hav.map(p => ({ ...p, form: 'hav' })) },
  floder: { knapp: 'Floder', titel: 'Floder i Europa', antal: ['flod vald', 'floder valda'], fraga: 'Vad heter floden?',
    blad: 'Skriv numret vid rätt flod på kartan.', platser: NATUR.floder.map(p => ({ ...p, form: 'flod' })) },
  berg: { knapp: 'Berg', titel: 'Berg i Europa', antal: ['berg valt', 'berg valda'], fraga: 'Vad heter det markerade berget eller bergsområdet?',
    blad: 'Skriv numret på rätt bergsområde eller vid rätt bergstopp på kartan.', platser: NATUR.berg.map(p => ({ ...p, form: p.topp ? 'prick' : 'berg' })) }
};
for (const t of Object.values(TYPER)) t.karta = new Map(t.platser.map(p => [p.id, p]));

/* Grupper som läraren får lägga till själv */
const INTE_FORVALDA = ['Småstater', 'Mindre bergsområden'];

const plats = (typ, id) => TYPER[typ].karta.get(id);
const namnPa = (typ, id) => plats(typ, id).namn;
const mojliga = typ => TYPER[typ].platser.map(p => p.id);
const forval = typ => TYPER[typ].platser.filter(p => !INTE_FORVALDA.includes(p.grupp)).map(p => p.id);
const iNamnordning = (typ, ids) => [...ids].sort((a, b) => namnPa(typ, a).localeCompare(namnPa(typ, b), 'sv'));
const arLand = typ => typ === 'lander' || typ === 'flaggor';
const arNatur = typ => ['hav', 'floder', 'berg'].includes(typ);

function flaggbild(typ, id, namnge) {
  const b = document.createElement('img');
  b.src = plats(typ, id).flagga; b.className = 'flagga'; b.alt = namnge ? '' : 'Flaggan som frågan gäller';
  return b;
}
