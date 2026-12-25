/* Kartorna och allt som går att öva på.

   Varje karta ligger i en egen fil i kartor/ (gjord av skapa-karta.py) och hämtas först när den behövs.
   bytKarta('af') gör Afrika till den aktuella kartan: KARTA är kartans data och TYPER det som går att öva på.

   En plats har: id (två bokstäver, används i länken), namn, grupp, x och y (mitten på kartan),
   form (land, prick, hav, sjo, flod, berg, platta eller risk) och ibland d (SVG-bana), info, flagga, liten, inom och aven.
   "inom": ett klick på Egeiska havet godkänns också när frågan är Medelhavet.
   "aven": andra namn som godkänns i läget Skriv. */
const $ = id => document.getElementById(id);

const KARTNAMN = { se: 'Sverige', no: 'Norden', eu: 'Europa', af: 'Afrika', as: 'Asien', na: 'Nordamerika', us: 'USA', sa: 'Sydamerika', oc: 'Oceanien', va: 'Världen' };
const KARTOR = {};
const VERSION = new URL(document.currentScript.src).search;    // samma ?v= som resten av filerna

/* Övningen där eleven klickar på alla länder som är med. som: "Klicka på alla länder som …", inte: "Norge …".
   Kontrollerat december 2026. Ändra här när ett land går med eller ur. */
const MEDLEMSKAP = {
  eu: [
    { id: 'EU', namn: 'EU', som: 'är med i EU', inte: 'är inte med i EU', med: 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE',
      info: 'EU har 27 medlemsländer. Sverige gick med 1995. Storbritannien lämnade EU 2020.' },
    { id: 'EZ', namn: 'Eurosamarbetet', som: 'är med i eurosamarbetet', inte: 'är inte med i eurosamarbetet', med: 'AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES',
      info: '21 av EU:s länder har euro som valuta. Bulgarien blev det senaste 2026. Några länder utanför EU använder också euro.' },
    { id: 'NT', namn: 'Nato', som: 'är med i Nato', inte: 'är inte med i Nato', med: 'AL BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LT LU ME NL MK NO PL PT RO SK SI ES SE TR GB',
      info: 'Nato har 32 medlemsländer. USA och Kanada är också med men syns inte här. Finland gick med 2023 och Sverige 2024.' },
    { id: 'NO', namn: 'Nordiska samarbetet', som: 'är med i det nordiska samarbetet', inte: 'är inte med i det nordiska samarbetet', med: 'SE NO DK FI IS',
      info: 'Fem länder samarbetar i Nordiska rådet. Åland, Färöarna och Grönland är självstyrande och deltar också.' },
    { id: 'MO', namn: 'Monarkier', som: 'är monarkier', inte: 'är en republik', med: 'SE NO DK GB NL BE LU ES MC LI AD VA',
      info: 'I de flesta har monarken ingen politisk makt. Vatikanstaten styrs av påven, och Andorra har två furstar: en biskop och Frankrikes president.' }
  ],
  va: [
    { id: 'NT', namn: 'Nato', som: 'är med i Nato', inte: 'är inte med i Nato', med: 'US CA AL BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LT LU ME NL MK NO PL PT RO SK SI ES SE TR GB',
      info: 'Nato är en försvarsallians med 32 länder i Europa och Nordamerika.' },
    { id: 'SR', namn: 'FN:s säkerhetsråd, fasta medlemmar', som: 'alltid är med i FN:s säkerhetsråd', inte: 'har ingen fast plats i säkerhetsrådet', med: 'US GB FR RU CN',
      info: 'De fem fasta medlemmarna har veto och kan stoppa beslut. Tio andra länder väljs in två år i taget.' },
    { id: 'GS', namn: 'G7', som: 'är med i G7', inte: 'är inte med i G7', med: 'US CA GB FR DE IT JP',
      info: 'Sju rika demokratier som samarbetar om ekonomi och politik. EU deltar också i mötena.' },
    { id: 'AR', namn: 'Arktiska rådet', som: 'är med i Arktiska rådet', inte: 'är inte med i Arktiska rådet', med: 'SE NO DK FI IS RU US CA',
      info: 'Åtta länder med områden i Arktis. Danmark är med genom Grönland. Urfolk, bland annat samerna, har egna platser.' }
  ]
};
let KARTA = null;
let TYPER = {};

function laddaKarta(kod) {
  if (KARTOR[kod]) return Promise.resolve();
  return new Promise((klart, fel) => {
    const s = document.createElement('script');
    s.src = `kartor/${kod}.js${VERSION}`; s.onload = klart; s.onerror = fel;
    document.head.append(s);
  });
}

const arNara = () => ['se', 'no'].includes(KARTA.kod);    // Sverige och Norden: grannländerna är alltid grå

function bytKarta(kod) {
  if (KARTA && KARTA.kod === kod) return;
  KARTA = KARTOR[kod];
  KARTA.kod = kod;
  const { i, runt, lander } = KARTA, europa = kod === 'eu', nara = arNara();
  const landLista = lander.map(l => ({ id: l.id, namn: l.namn, grupp: l.grupp, x: l.x, y: l.y, d: l.d, form: 'land', liten: l.liten, aven: l.aven,
    flagga: `flaggor/${l.id.toLowerCase()}.svg`, info: l.om || (l.stad ? `Huvudstad: ${l.stad}` : '') }));
  const oknar = KARTA.berg.some(b => b.oken), arSjo = p => ['Stora sjöar', 'Fler sjöar'].includes(p.grupp);
  const vatten = KARTA.hav.map(p => ({ ...p, form: arSjo(p) ? 'sjo' : 'hav' })), sjoar = !nara && KARTA.hav.some(arSjo);
  TYPER = {
    ...(KARTA.varldsdelar && { varldsdelar: { knapp: 'Världsdelar', titel: 'Världsdelar', antal: ['världsdel vald', 'världsdelar valda'], fraga: 'Vad heter världsdelen?',
      blad: 'Skriv världsdelens nummer på rätt plats på kartan.', platser: KARTA.varldsdelar.map(p => ({ ...p, form: 'land' })) } }),
    ...(kod === 'us' ? {
      delstater: { knapp: 'Delstater', titel: 'USA:s delstater', antal: ['delstat vald', 'delstater valda'], fraga: 'Vad heter delstaten?',
        blad: 'Skriv delstatens nummer på rätt plats på kartan.', platser: KARTA.delstater.map(p => ({ ...p, form: 'land' })) },
      statshuvudstader: { knapp: 'Delstaternas huvudstäder', titel: 'Delstaternas huvudstäder', antal: ['huvudstad vald', 'huvudstäder valda'],
        fraga: 'Vad heter delstatens huvudstad?', blad: 'Skriv huvudstadens nummer vid rätt prick på kartan.', platser: KARTA.statshuvudstader.map(p => ({ ...p, form: 'prick' })) }
    } : kod === 'se' ? {
      landskap: { knapp: 'Landskap', titel: 'Sveriges landskap', antal: ['landskap valt', 'landskap valda'], fraga: 'Vad heter landskapet?',
        blad: 'Skriv landskapets nummer på rätt plats på kartan.', platser: KARTA.landskap.map(p => ({ ...p, form: 'land' })) },
      lan: { knapp: 'Län', titel: 'Sveriges län', antal: ['län valt', 'län valda'], fraga: 'Vad heter länet?',
        blad: 'Skriv länets nummer på rätt plats på kartan.', platser: KARTA.lan.map(p => ({ ...p, form: 'land' })) }
    } : {
    lander: { knapp: 'Länder', titel: `Länder ${i}`, antal: ['land valt', 'länder valda'], fraga: 'Vad heter landet?',
      blad: 'Skriv landets nummer på rätt plats på kartan.', platser: landLista },
    stader: { knapp: 'Huvudstäder', titel: `Huvudstäder ${i}`, antal: ['huvudstad vald', 'huvudstäder valda'], fraga: 'Vad heter landets huvudstad?',
      blad: 'Skriv huvudstadens nummer vid rätt prick på kartan.',
      platser: lander.filter(l => l.stad).map(l => ({ id: l.id, namn: l.stad, grupp: l.grupp, x: l.sx, y: l.sy, form: 'prick', aven: l.stadAven,
        info: l.grupp === 'Självstyrande områden' ? `Huvudort på ${l.namn}` : `Huvudstad i ${l.namn}` })) },
    flaggor: { knapp: 'Flaggor', titel: `Flaggor ${i}`, antal: ['flagga vald', 'flaggor valda'], fraga: 'Vilket land har flaggan?',
      blad: 'Skriv flaggans nummer på rätt land på kartan.', platser: landLista }
    }),
    ...(KARTA.orter && { orter: { knapp: kod === 'se' ? 'Städer' : 'Större städer', titel: `Städer ${i}`, antal: ['stad vald', 'städer valda'], fraga: 'Vad heter staden?',
      blad: 'Skriv stadens nummer vid rätt prick på kartan.', platser: KARTA.orter.map(p => ({ ...p, form: 'prick' })) } }),
    ...(nara && { sjoar: { knapp: 'Sjöar', titel: `Sjöar ${i}`, antal: ['sjö vald', 'sjöar valda'], fraga: 'Vad heter sjön?',
      blad: 'Skriv numret på rätt sjö på kartan.', platser: vatten.filter(p => p.form === 'sjo') } }),
    hav: { knapp: sjoar ? 'Hav, bukter och sjöar' : 'Hav och bukter', titel: `Hav och bukter ${runt}`, antal: ['vatten valt', 'vatten valda'], fraga: 'Vad heter det markerade vattnet?',
      blad: sjoar ? 'Skriv numret på rätt hav, bukt, sund eller sjö på kartan.' : 'Skriv numret på rätt hav, bukt eller sund på kartan.',
      platser: nara ? vatten.filter(p => p.form === 'hav') : vatten },
    floder: { ...(nara ? { knapp: kod === 'se' ? 'Älvar och åar' : 'Älvar', titel: `${kod === 'se' ? 'Älvar och åar' : 'Älvar'} ${i}`, antal: ['vattendrag valt', 'vattendrag valda'],
      fraga: 'Vad heter vattendraget?', blad: 'Skriv numret vid rätt vattendrag på kartan.' }
      : { knapp: 'Floder', titel: `Floder ${i}`, antal: ['flod vald', 'floder valda'], fraga: 'Vad heter floden?', blad: 'Skriv numret vid rätt flod på kartan.' }), platser: KARTA.floder.map(p => ({ ...p, form: 'flod' })) },
    berg: { knapp: oknar ? 'Berg och öknar' : 'Berg', titel: `${oknar ? 'Berg och öknar' : 'Berg'} ${i}`, antal: oknar ? ['område valt', 'berg och öknar valda'] : ['berg valt', 'berg valda'],
      fraga: oknar ? 'Vad heter det markerade berget eller området?' : 'Vad heter det markerade berget eller bergsområdet?',
      blad: 'Skriv numret på rätt område eller vid rätt bergstopp på kartan.', platser: KARTA.berg.map(p => ({ ...p, form: p.topp ? 'prick' : 'berg' })) },
    ...(KARTA.plattor && {
      plattor: { knapp: 'Jordplattor', titel: 'Jordens plattor', antal: ['platta vald', 'plattor valda'], fraga: 'Vad heter plattan?',
        blad: 'Skriv plattans nummer på rätt plats på kartan.', platser: KARTA.plattor.map(p => ({ ...p, form: 'platta' })) },
      granser: { knapp: 'Plattgränser', titel: 'Plattgränser i världen', antal: ['plattgräns vald', 'plattgränser valda'], fraga: 'Vad heter plattgränsen?',
        blad: 'Skriv numret vid rätt linje. Skriv sedan I om plattorna glider isär, K om de krockar och L om de glider längs varandra.',
        platser: KARTA.granser.map(p => ({ ...p, form: 'flod', sort: { 'Glider isär': 'isar', 'Glider längs varandra': 'langs' }[p.grupp] || 'ihop' })) },
      vulkaner: { knapp: 'Vulkaner', titel: 'Vulkaner i världen', antal: ['vulkan vald', 'vulkaner valda'], fraga: 'Vad heter vulkanen?',
        blad: 'Skriv vulkanens nummer vid rätt prick. De streckade linjerna är plattgränser.', platser: KARTA.vulkaner.map(p => ({ ...p, form: 'prick' })) },
      jordbavningar: { knapp: 'Jordbävningar', titel: 'Kända jordbävningar', antal: ['jordbävning vald', 'jordbävningar valda'], fraga: 'Vilken jordbävning var här?', klicka: 'Klicka på jordbävningen',
        blad: 'Skriv jordbävningens nummer vid rätt prick. De streckade linjerna är plattgränser.', platser: KARTA.jordbavningar.map(p => ({ ...p, form: 'prick' })) },
      sarbara: { knapp: 'Torka, översvämning och storm', titel: 'Sårbara platser', antal: ['plats vald', 'platser valda'], fraga: 'Vad heter platsen eller området?',
        blad: 'Skriv numret på rätt plats på kartan. Skriv sedan på baksidan vad varje plats är sårbar för.',
        platser: KARTA.sarbara.map(p => ({ ...p, form: p.topp ? 'prick' : 'risk', sort: { Torka: 'torka', 'Tropiska stormar': 'storm' }[p.grupp] || 'vatten' })) },
      gradlinjer: { knapp: 'Gradnätets linjer', titel: 'Gradnätets linjer', antal: ['linje vald', 'linjer valda'], fraga: 'Vad heter linjen?',
        blad: 'Skriv numret vid rätt linje på kartan.', platser: KARTA.gradlinjer.map(p => ({ ...p, form: 'flod' })) },
      koordinater: { knapp: 'Koordinater', titel: 'Hitta med koordinater', antal: ['punkt vald', 'punkter valda'], fraga: 'Vilka koordinater har punkten?', siffror: 'Skriv till exempel 30 N, 60 Ö',
        blad: 'Skriv numret vid rätt prick på kartan. N = nord, S = syd, Ö = öst, V = väst.', platser: KARTA.koordinater.map(p => ({ ...p, form: 'prick' })) },
      tider: { knapp: 'Tidszoner', titel: 'Vad är klockan i världen?', antal: ['klockslag valt', 'klockslag valda'], fraga: 'Klockan är 12.00 i Sverige. Vad är den vid pricken?', siffror: 'Skriv till exempel 18.00',
        klicka: 'Klockan är 12.00 i Sverige. Klicka där den är', blad: 'Klockan är 12.00 i Sverige på vintern. Skriv numret vid pricken där klockan är så mycket.', platser: KARTA.tider.map(p => ({ ...p, form: 'prick' })) }
    })
  };
  if (MEDLEMSKAP[kod]) TYPER.medlem = { knapp: 'Vilka länder är med?', titel: 'Vilka länder är med?', antal: ['uppgift vald', 'uppgifter valda'], lagen: ['lar', 'klicka'],
    platser: MEDLEMSKAP[kod].map(p => ({ ...p, grupp: 'Uppgifter', med: p.med.split(' ') })) };
  for (const typ of Object.keys(TYPER)) if (!TYPER[typ].platser.length) delete TYPER[typ];     // USA-kartan har inga hav, floder eller berg
  if (europa) TYPER.hav.antal = ['hav eller bukt vald', 'hav och bukter valda'];
  for (const t of Object.values(TYPER)) t.karta = new Map(t.platser.map(p => [p.id, p]));
}

/* Grupper som läraren får lägga till själv */
const INTE_FORVALDA = ['Småstater', 'Små önationer', 'Självstyrande område', 'Mindre bergsområden', 'Fler städer', 'Fler sjöar'];

const arLand = typ => ['lander', 'flaggor', 'varldsdelar', 'landskap', 'lan', 'delstater'].includes(typ);     // hela landytor går att klicka på
const arStat = typ => ['lander', 'stader', 'flaggor'].includes(typ);          // samma koder: land, huvudstad och flagga hör ihop
const arHuvudstad = typ => ['stader', 'statshuvudstader'].includes(typ);     // landet eller delstaten markeras när frågan ställs
const sammaKoder = (a, b) => (arStat(a) && arStat(b)) || [a, b].every(t => ['delstater', 'statshuvudstader'].includes(t));
const arRisk = typ => ['plattor', 'granser', 'vulkaner', 'jordbavningar', 'sarbara'].includes(typ);
const medPlattor = typ => arRisk(typ) && typ !== 'sarbara';                   // plattgränserna ritas ut
const arGrad = typ => ['gradlinjer', 'koordinater', 'tider'].includes(typ);
const arLinje = typ => ['floder', 'granser', 'gradlinjer'].includes(typ);     // smala linjer: den närmaste räknas
/* Läraren väljer först ett område. kartor: där det finns något att öva på. med: vilka typer som hör dit. */
const OMRADEN = {
  lander: { namn: 'Länder och städer', kartor: Object.keys(KARTNAMN), med: typ => !arNatur(typ) && typ !== 'medlem' },
  natur: { namn: 'Hav, floder och berg', kartor: Object.keys(KARTNAMN).filter(k => k !== 'us'), med: typ => arNatur(typ) && !arRisk(typ) && !arGrad(typ) },
  jorden: { namn: 'Plattor och sårbara platser', kartor: ['va'], med: typ => arRisk(typ) },
  gradnat: { namn: 'Gradnät och tid', kartor: ['va'], med: typ => arGrad(typ) },
  samhalle: { namn: 'EU, Nato och Norden', kartor: ['eu', 'va'], med: typ => typ === 'medlem' }
};
const omradeFor = typ => Object.keys(OMRADEN).find(o => OMRADEN[o].med(typ));
const lagenFor = typ => TYPER[typ].lagen || Object.keys(LAGEN);
const arNatur = typ => ['hav', 'sjoar', 'floder', 'berg'].includes(typ) || arRisk(typ) || arGrad(typ);
/* Det som ritas ut som hjälp i bakgrunden: plattgränser, gradnät eller tidszoner */
const HJALPLINJER = { plattgrans: ['Gräns mellan plattor', medPlattor], gradnat: ['Var trettionde grad', typ => typ === 'koordinater'],
  tidsnat: ['Var femtonde grad, en timme per steg', typ => typ === 'tider'] };
const PLATTKALLA = 'Plattor: Peter Bird (2003) via Hugo Ahlenius, Nordpil (ODC-BY)';
const forstaTyp = () => ('lander' in TYPER ? 'lander' : Object.keys(TYPER)[0]);
/* Den yta som går att klicka på: länder, USA:s delstater, eller Sveriges landskap och län */
const ytorFor = typ => (['varldsdelar', 'landskap', 'lan'].includes(typ) ? KARTA[typ] : KARTA.delstater || KARTA.lander);
const plats = (typ, id) => TYPER[typ].karta.get(id);
const namnPa = (typ, id) => plats(typ, id).namn;
const mojliga = typ => TYPER[typ].platser.map(p => p.id);
/* På världskartan är bara de största länderna valda från början */
const forval = typ => TYPER[typ].platser.filter(p => (KARTA.forval && arStat(typ) ? KARTA.forval.includes(p.id) : !INTE_FORVALDA.includes(p.grupp))).map(p => p.id);
const iNamnordning = (typ, ids) => [...ids].sort((a, b) => namnPa(typ, a).localeCompare(namnPa(typ, b), 'sv'));
/* Platserna i ids, de närmaste först */
function narmast(typ, id, ids) {
  const p = plats(typ, id), avstand = q => Math.hypot(plats(typ, q).x - p.x, plats(typ, q).y - p.y);
  return ids.filter(q => q !== id).sort((a, b) => avstand(a) - avstand(b));
}

function flaggbild(typ, id, namnge) {
  const b = document.createElement('img');
  b.src = plats(typ, id).flagga; b.className = 'flagga'; b.alt = namnge ? '' : 'Flaggan som frågan gäller';
  return b;
}
