/* Innehållet som finns första gången verktyget öppnas. Allt går att ändra på sidan.
   Exempel skrivs med semikolon mellan, så visas de i tur och ordning. */
const Start = (() => {
  const mal = (id, ak, omrade, namn, steg, bygger = [], takt = 1) => ({ id, ak, omrade, namn, takt, bygger, steg: steg.map(([text, ex], i) => ({ id: `${id}-${i + 1}`, text, ex })) });

  const malen = () => [
    mal('a7-prio', '7', 'Algebra', 'Använda prioriteringsreglerna', [
      ['Multiplikation före addition', '3 + 4 · 2; 20 − 3 · 5'], ['Parentes först', '(3 + 4) · 2; 5 · (9 − 6)'], ['Flera räknesätt och parentes', '18 − 2 · (3 + 4); (12 − 4)/2 + 3 · 5']]),
    mal('a7-num', '7', 'Algebra', 'Teckna, förenkla och tolka numeriska uttryck', [
      ['Teckna med ett räknesätt', 'Differensen av 12 och 5; Produkten av 4 och 7'], ['Teckna med två räknesätt', 'Tre glassar à 15 kr och en dricka för 12 kr'], ['Teckna med parentes', 'Dubbla summan av 4 och 9; Hälften av differensen av 20 och 6']]),
    mal('a7-alg', '7', 'Algebra', 'Teckna, förenkla och tolka algebraiska uttryck', [
      ['Teckna med ett räknesätt', '5 mer än x; Hälften av x'], ['Förenkla lika termer', 'x + x + x; 5x − 2x'], ['Förenkla x-termer och tal', '4x + 3 + 2x; 7 + 3x − 2 + x']], ['a7-num']),
    mal('a7-ekv', '7', 'Algebra', 'Lösa ekvationer med balansmetoden', [
      ['Ett steg', 'x + 7 = 12; 4x = 20'], ['Två steg', '3x + 2 = 14; 5x − 4 = 21'], ['Division och två steg', 'x/3 + 2 = 6; x/4 − 1 = 2']], [], .6),
    mal('a7-prob', '7', 'Algebra', 'Lösa problem med ekvationer', [
      ['Para ihop text och ekvation', 'Vilken ekvation passar? Tre lika dyra pennor och ett block för 20 kr kostar 56 kr'], ['Ställ upp och lös', 'Jag tänker på ett tal, multiplicerar med 4 och lägger till 3. Svaret är 31. Vilket är talet?']], ['a7-ekv']),
    mal('a7-foljd', '7', 'Algebra', 'Beskriva talföljder med en formel', [
      ['Fortsätt talföljden', '3, 7, 11, 15, ...; 20, 17, 14, ...'], ['Räkna ut ett tal längre fram', 'Tal nummer 20 i 3, 7, 11, 15, ...'], ['Skriv formeln', '5, 8, 11, 14, ...; 3, 7, 11, 15, ...']]),
    mal('t7-brak', '7', 'Tal', 'Addera och subtrahera bråk', [
      ['Samma nämnare', '2/7 + 3/7; 7/9 − 2/9'], ['Förläng det ena bråket', '1/4 + 3/8; 5/6 − 1/3'], ['Förläng båda bråken', '2/3 + 1/4; 4/5 − 1/2'], ['Mindre gemensam nämnare än produkten', '1/6 + 3/8; 7/10 − 1/4'],
      ['Blandad form med växling', '3 1/4 − 1 2/3; 5 1/6 − 2 1/2'], ['Okänd term', '2/5 + ▢ = 3/4; ▢ − 1/3 = 1/2'], ['Problem', 'Ali äter 1/4 av pizzan och Mira 2/5. Hur stor del är kvar?']], [], .6),

    mal('a8-teckna', '8', 'Algebra', 'Teckna och tolka uttryck', [
      ['Ett räknesätt', '5 mer än x; Tredjedelen av x'], ['Två räknesätt', 'x varor à 3 kr och en påse för 5 kr; 4 mindre än dubbla x'], ['Parentes behövs', 'Dubbla summan av x och 4; Tre gånger differensen av x och 2'], ['Från figur eller situation', 'Omkretsen av en rektangel där ena sidan är 3 cm längre än den andra']], ['a7-alg']),
    mal('a8-varde', '8', 'Algebra', 'Beräkna uttryckets värde', [
      ['Positivt tal', '3x + 2 när x = 4; 20 − 4x när x = 3'], ['Negativt tal', '5 − 2x när x = −3; 4x + 1 när x = −2'], ['Potens och två variabler', 'x² − 2y när x = −3 och y = 2; 3a − b² när a = 5 och b = −2']], ['a7-prio']),
    mal('a8-forenkla', '8', 'Algebra', 'Förenkla uttryck', [
      ['Samla lika termer', '3x + 5 + 2x; 8a − 3 − 5a + 7'], ['Plus framför parentes', '4x + (2x − 3); 5 + (3a − 8)'], ['Minus framför parentes', '4x − (2x − 3); 9 − (4 + 2a)'], ['Två parenteser', '(5x + 2) − (3x − 4); (2a − 1) − (6 − a)']], ['a7-alg']),
    mal('a8-mult', '8', 'Algebra', 'Multiplicera med parenteser', [
      ['Tal gånger parentes', '3(x + 2); 5(2x − 1)'], ['Negativt tal gånger parentes', '−2(x − 5); −3(2a + 4)'], ['Variabel gånger parentes', 'x(x + 4); 2a(a − 3)'], ['Två parenteser', '(x + 2)(x + 3); (a + 5)(a + 1)'], ['Två parenteser med minus', '(x − 4)(2x + 3); (3a − 2)(a − 5)']], ['a8-forenkla', 'a7-prio']),
    mal('a8-ekv', '8', 'Algebra', 'Lösa ekvationer med x i båda led', [
      ['Positiva x-termer', '3x + 2 = x + 10; 6x − 5 = 2x + 7'], ['Negativ x-term', '7 − 2x = x − 8; 12 − x = 3x − 4'], ['Parentes i ett led', '4(x − 1) = 2x + 6; 3(x + 2) = 5x − 4'], ['Minus framför parentes', '5x − (2x − 3) = x + 11; 6x − (x + 4) = 3x + 6']], ['a7-ekv', 'a8-forenkla'], .6),
    mal('a8-prob', '8', 'Algebra', 'Lösa problem med ekvationer', [
      ['Para ihop text och ekvation', 'Vilken ekvation passar? Lisa är 4 år äldre än Omar. Tillsammans är de 30 år'], ['x i ena ledet', 'Tre på varandra följande heltal har summan 48. Vilka är talen?; En rektangel är 5 cm längre än den är bred. Omkretsen är 38 cm. Hur bred är den?'],
      ['x i båda led', 'Gym A kostar 200 kr i startavgift och 50 kr per besök. Gym B kostar 90 kr per besök. När kostar de lika mycket?']], ['a8-teckna', 'a8-ekv', 'a7-prob']),

    mal('s8-tabell', '8', 'Samband (förslag)', 'Göra värdetabell och graf från en formel', [
      ['Fyll i värdetabellen', 'y = 2x + 1 för x = 0, 1, 2, 3; y = 10 − 3x för x = 0, 1, 2'], ['Rita grafen', 'Rita y = 2x + 1; Rita y = 6 − x']], ['a8-varde']),
    mal('s8-formel', '8', 'Samband (förslag)', 'Skriva en formel för ett samband', [
      ['Från en situation', 'En taxi kostar 45 kr i start och 12 kr per km'], ['Från en tabell eller ett mönster', 'x: 0, 1, 2, 3 och y: 4, 7, 10, 13'], ['Från en graf', 'En rät linje genom (0, 2) och (3, 8)']], ['a8-teckna', 'a7-foljd']),
    mal('s8-avlas', '8', 'Samband (förslag)', 'Hitta x när y är känt', [
      ['Läs av i en graf', 'Hur långt räcker 200 kr med taxin?'], ['Lös som ekvation', '12x + 45 = 201; 3x + 4 = 25']], ['a8-ekv', 'a7-ekv']),
    mal('s8-prop', '8', 'Samband (förslag)', 'Avgöra om ett samband är proportionellt', [
      ['Från en graf eller tabell', 'x: 1, 2, 3 och y: 4, 8, 12; x: 1, 2, 3 och y: 5, 7, 9'], ['Från en formel eller situation', 'y = 3x eller y = 3x + 2?; Är taxipriset proportionellt mot sträckan?']], ['s8-formel']),
    mal('s8-skar', '8', 'Samband (förslag)', 'Jämföra två samband', [
      ['Läs av skärningspunkten', 'Rita gymkorten i samma koordinatsystem. Var skär graferna varandra?'], ['Jämför graf och ekvation', '200 + 50x = 90x; Lös och kontrollera i grafen']], ['a8-prob', 's8-tabell'])
  ];

  const nyPlan = (namn, ak, fran, till) => ({ id: 'p' + Date.now().toString(36), namn, ak, fran, till, helklass: 3, halvklass: true, start: 2, laxa: 3, mellanrum: [1, 2, 4, 8], lov: {}, lektion: {}, niva: {}, hoppa: [], halvval: {}, poster: [] });

  function data() {
    const plan = nyPlan('Åk 8 våren 2027', '8', '2027-01-11', '2027-06-07'), m = malen(), malAv = steg => steg.replace(/-\d+$/, '');
    const kan = steg => plan.niva[malAv(steg)] = { steg, vecka: plan.fran };
    m.filter(x => x.ak === '7').forEach(x => kan(x.steg.at(-1).id));
    ['a8-teckna-4', 'a8-varde-3', 'a8-forenkla-2', 'a8-mult-1'].forEach(kan);
    const nytt = [['01-11', 0, 'a8-forenkla-3'], ['01-11', 1, 'a8-forenkla-4'], ['01-11', 2, 'a8-mult-3'], ['01-18', 0, 'a8-mult-5'], ['01-18', 1, 'a8-ekv-2'], ['01-18', 2, 'a8-ekv-4'], ['01-25', 0, 'a8-prob-3'],
      ['02-01', 0, 's8-tabell-1'], ['02-01', 1, 's8-tabell-2'], ['02-08', 0, 's8-formel-1'], ['02-08', 1, 's8-formel-2'], ['02-15', 0, 's8-avlas-1'], ['02-15', 1, 's8-avlas-2'],
      ['02-22', 0, 's8-formel-3'], ['03-01', 0, 's8-prop-1'], ['03-01', 1, 's8-prop-2'], ['03-15', 0, 's8-skar-1'], ['03-15', 1, 's8-skar-2']];
    plan.poster = nytt.map(([d, lekt, steg], i) => ({ id: 'nytt-' + i, typ: 'nytt', mal: malAv(steg), steg, vecka: '2027-' + d, lekt, fast: true, skal: '' }));
    plan.lektion['2027-01-25|2'] = { typ: 'prov', not: 'Prov i algebra' };
    return { typ: 'lararverktyg-planering', version: 1, mal: m, planer: [plan], vald: plan.id };
  }
  return { data, nyPlan };
})();
if (typeof module !== 'undefined') module.exports = Start;
