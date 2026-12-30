/* Tavlorna i Vilken ska bort?
   En ny tavla = ett nytt block: { id, amne: 'matte' eller 'annat', saker: [fyra saker] }.
   En sak är [namn, det som visas, ett skäl till att just den ska bort].
   Alla fyra saker ska gå att motivera bort. Hittar du inget skäl för en av dem, byt ut den.
   txt() visar text, bild() visar en figur ritad på ytan 120 x 100. Klasserna t, g, r, b, v, k fyller med teal, gult, rosa, blått, vitt och bläck.
   id sparas i webbläsaren för att samma tavla inte ska komma igen direkt. Byt därför inte id på en gammal tavla. */
const TAVLOR = (() => {
  const txt = t => `<span class="vtext">${t}</span>`;
  const bild = s => `<svg class="vbild" viewBox="0 0 120 100" aria-hidden="true">${s}</svg>`;
  const br = (a, b) => `<span class="pt-brak"><span>${a}</span><span>${b}</span></span>`;
  const prickar = lista => bild(lista.map(([x, y]) => `<circle class="t" cx="${x}" cy="${y}" r="8"/>`).join(''));
  const rutnat = (rader, kol) => prickar(Array.from({ length: rader * kol }, (_, i) => [60 + (i % kol - (kol - 1) / 2) * 23, 50 + (Math.floor(i / kol) - (rader - 1) / 2) * 23]));
  const axlar = '<path d="M20 8v80h92"/>', cirkel = '<circle class="v" cx="60" cy="50" r="42"/>', mitt = '<circle class="k" cx="60" cy="50" r="2.5"/>';
  const flagga = (duk, kors, inre) => bild(`<rect x="6" y="14" width="108" height="72" style="fill:${duk}"/><path style="stroke:${kors};stroke-width:${inre ? 18 : 13};stroke-linecap:butt" d="M42 14v72M6 50h108"/>${inre ? `<path style="stroke:${inre};stroke-width:9;stroke-linecap:butt" d="M42 14v72M6 50h108"/>` : ''}<rect x="6" y="14" width="108" height="72"/>`);

  return [
    /* ---------- Matte ---------- */
    { id: 'tal1', amne: 'matte', saker: [
      ['8', txt('8'), 'Det enda talet med bara en siffra.'],
      ['27', txt('27'), 'Det enda udda talet.'],
      ['36', txt('36'), 'Det enda som inte är ett kubiktal. 8 = 2³, 27 = 3³ och 64 = 4³.'],
      ['64', txt('64'), 'Det enda som är både ett kvadrattal (8²) och ett kubiktal (4³).']] },
    { id: 'tal2', amne: 'matte', saker: [
      ['13', txt('13'), 'Det enda primtalet.'],
      ['20', txt('20'), 'Det enda jämna talet.'],
      ['21', txt('21'), 'Det enda som är delbart med 3.'],
      ['25', txt('25'), 'Det enda kvadrattalet: 5² = 25.']] },
    { id: 'negativa', amne: 'matte', saker: [
      ['−6', txt('−6'), 'Det minsta talet, och det som ligger längst från noll.'],
      ['−3', txt('−3'), 'Det enda udda talet.'],
      ['0', txt('0'), 'Det enda som varken är positivt eller negativt.'],
      ['2', txt('2'), 'Det enda positiva talet.']] },
    { id: 'halften', amne: 'matte', saker: [
      ['En halv', txt(br(1, 2)), 'Det enda bråket med täljaren 1.'],
      ['0,5', txt('0,5'), 'Det enda som är skrivet i decimalform.'],
      ['50 %', txt('50 %'), 'Det enda som är skrivet i procent.'],
      ['Två femtedelar', txt(br(2, 5)), 'Det enda som inte är värt en halv.']] },
    { id: 'procent', amne: 'matte', saker: [
      ['10 % av 200', txt('10 % av 200'), 'Den enda där det hela är större än 100.'],
      ['20 % av 100', txt('20 % av 100'), 'Den enda där svaret är samma tal som procenttalet.'],
      ['50 % av 40', txt('50 % av 40'), 'Den enda där man tar hälften.'],
      ['25 % av 60', txt('25 % av 60'), 'Den enda som blir 15. De andra blir 20.']] },
    { id: 'potenser', amne: 'matte', saker: [
      ['2³', txt('2³'), 'Den enda med exponenten 3: tre faktorer.'],
      ['3²', txt('3²'), 'Den enda vars värde är delbart med 3. Värdet är 9.'],
      ['8¹', txt('8¹'), 'Den enda där värdet är samma tal som basen.'],
      ['9⁰', txt('9⁰'), 'Den enda med värdet 1.']] },
    { id: 'uttryck', amne: 'matte', saker: [
      ['3x', txt('3<i>x</i>'), 'Det enda där <i>x</i> multipliceras med ett tal som står framför.'],
      ['x + 3', txt('<i>x</i> + 3'), 'Det enda med två termer.'],
      ['x²', txt('<i>x</i>²'), 'Det enda som saknar siffran 3, och det enda med en exponent.'],
      ['3', txt('3'), 'Det enda utan variabel. Värdet är alltid detsamma.']] },
    { id: 'ekvationer', amne: 'matte', saker: [
      ['x + 4 = 9', txt('<i>x</i> + 4 = 9'), 'Den enda med addition.'],
      ['2x = 10', txt('2<i>x</i> = 10'), 'Den enda där <i>x</i> multipliceras med ett tal.'],
      ['x delat med 5 är 1', txt(`${br('<i>x</i>', 5)} = 1`), 'Den enda med division.'],
      ['x − 2 = 4', txt('<i>x</i> − 2 = 4'), 'Den enda med lösningen <i>x</i> = 6. De andra har lösningen <i>x</i> = 5.']] },
    { id: 'manghorningar', amne: 'matte', saker: [
      ['Kvadrat', bild('<path class="t" d="M27 17h66v66H27z"/>'), 'Den enda där alla sidor är lika långa.'],
      ['Rektangel', bild('<path class="t" d="M10 26h100v48H10z"/>'), 'Den enda med exakt två symmetrilinjer.'],
      ['Parallellogram', bild('<path class="t" d="M34 24h78L86 76H8z"/>'), 'Den enda utan rät vinkel.'],
      ['Rätvinklig triangel', bild('<path class="t" d="M16 14v72h92z"/>'), 'Den enda med tre hörn.']] },
    { id: 'cirkeln', amne: 'matte', saker: [
      ['Radie', bild(`${cirkel}<path class="m" d="M60 50L95 27"/>${mitt}`), 'Det enda strecket som slutar i medelpunkten.'],
      ['Diameter', bild(`${cirkel}<path class="m" d="M18 50h84"/>${mitt}`), 'Den enda som delar cirkeln i två lika stora delar.'],
      ['Korda', bild(`${cirkel}<path class="m" d="M26 25h68"/>${mitt}`), 'Den enda som inte går genom eller till medelpunkten.'],
      ['Cirkelsektor', bild(`${cirkel}<path class="r" d="M60 50V8A42 42 0 0 1 102 50z"/>${mitt}`), 'Den enda som är ett område. De andra är sträckor.']] },
    { id: 'kroppar', amne: 'matte', saker: [
      ['Kub', bild('<path class="b" d="M28 36h48v50H28zM28 36l18-20h48L76 36zM76 36l18-20v50L76 86z"/>'), 'Den enda där alla ytor är plana.'],
      ['Cylinder', bild('<path class="b" d="M32 22v56a28 10 0 0 0 56 0V22"/><ellipse class="b" cx="60" cy="22" rx="28" ry="10"/>'), 'Den enda med precis två plana ytor.'],
      ['Klot', bild('<circle class="b" cx="60" cy="50" r="38"/><path class="h" d="M22 50a38 11 0 0 1 76 0"/><path d="M22 50a38 11 0 0 0 76 0"/>'), 'Den enda utan plana ytor.'],
      ['Kon', bild('<path class="b" d="M28 76L60 10l32 66a32 11 0 0 1-64 0z"/><path class="h" d="M28 76a32 11 0 0 1 64 0"/>'), 'Den enda som smalnar av till en spets.']] },
    { id: 'monster', amne: 'matte', saker: [
      ['Fem prickar på rad', rutnat(1, 5), 'Den enda där antalet är ett primtal.'],
      ['Två rader med tre', rutnat(2, 3), 'Den enda med precis två rader.'],
      ['Triangel av sex prickar', prickar([[60, 27], [48.5, 50], [71.5, 50], [37, 73], [60, 73], [83, 73]]), 'Den enda där raderna är olika långa.'],
      ['Tre rader med tre', rutnat(3, 3), 'Den enda som bildar en kvadrat.']] },
    { id: 'andelar', amne: 'matte', saker: [
      ['Halv cirkel', bild(`${cirkel}<path class="g" d="M60 8a42 42 0 0 1 0 84z"/>`), 'Den enda runda där hälften är färgad.'],
      ['Halv kvadrat', bild('<path class="v" d="M20 10h80v80H20z"/><path class="g" d="M20 10v80h80z"/>'), 'Den enda som är delad i trianglar.'],
      ['Tre sjättedelar', bild('<path class="v" d="M6 20h108v60H6z"/><path class="g" d="M6 20h36v30H6zM42 50h36v30H42zM78 20h36v30H78z"/><path d="M42 20v60M78 20v60M6 50h108"/>'), 'Den enda där mer än en del är färgad.'],
      ['En fjärdedels cirkel', bild(`${cirkel}<path class="g" d="M60 50V8a42 42 0 0 1 42 42z"/><path d="M60 8v84M18 50h84"/>`), 'Den enda där det färgade inte är hälften.']] },
    { id: 'vinklar', amne: 'matte', saker: [
      ['Spetsig vinkel', bild('<path d="M106 82H16L92 26"/><path class="m" d="M46 82a30 30 0 0 0-6-18"/>'), 'Den enda som är mindre än 90°.'],
      ['Rät vinkel', bild('<path d="M106 82H30V12"/><path class="m" d="M30 64h18v18"/>'), 'Den enda där vinkelbenen är vinkelräta mot varandra.'],
      ['Trubbig vinkel', bild('<path d="M112 82H52L16 20"/><path class="m" d="M74 82a22 22 0 0 0-33-19"/>'), 'Den enda som är större än 90° men mindre än 180°.'],
      ['Rak vinkel', bild('<path d="M8 66h104"/><path class="m" d="M82 66a22 22 0 0 0-44 0"/><circle class="k" cx="60" cy="66" r="3"/>'), 'Den enda där vinkelbenen bildar en rät linje. Den är 180°.']] },
    { id: 'diagram', amne: 'matte', saker: [
      ['Stapeldiagram', bild(`<path class="t" d="M30 50h18v38H30zM56 24h18v64H56zM82 62h18v26H82z"/>${axlar}`), 'Den enda där höjden på staplar visar värdet.'],
      ['Cirkeldiagram', bild('<circle class="t" cx="60" cy="50" r="42"/><path class="g" d="M60 50V8a42 42 0 0 1 36 63z"/><path class="b" d="M60 50l36 21a42 42 0 0 1-50 18z"/>'), 'Den enda där hela figuren alltid är 100 %.'],
      ['Linjediagram', bild(`${axlar}<path class="m" d="M30 72l22-22 22 10 28-38"/><circle class="k" cx="30" cy="72" r="3"/><circle class="k" cx="52" cy="50" r="3"/><circle class="k" cx="74" cy="60" r="3"/><circle class="k" cx="102" cy="22" r="3"/>`), 'Den enda där punkter binds ihop. Den passar när något ändras över tid.'],
      ['Tabell', bild('<path class="v" d="M12 14h96v72H12z"/><path class="g" d="M12 14h96v18H12z"/><path d="M60 14v72M12 32h96M12 50h96M12 68h96"/><path class="h" d="M22 41h22M22 59h16M22 77h20M72 41h12M72 59h16M72 77h10"/>'), 'Den enda som inte är ett diagram.']] },
    { id: 'grafer', amne: 'matte', saker: [
      ['Proportionalitet', bild(`${axlar}<path class="m" d="M20 88l80-68"/>`), 'Den enda som går genom origo.'],
      ['Vågrät linje', bild(`${axlar}<path class="m" d="M20 46h86"/>`), 'Den enda där värdet aldrig ändras.'],
      ['Fallande linje', bild(`${axlar}<path class="m" d="M20 18l82 54"/>`), 'Den enda som minskar.'],
      ['Kurva', bild(`${axlar}<path class="m" d="M20 76c40-4 62-18 78-62"/>`), 'Den enda som inte är en rät linje.']] },
    { id: 'slump', amne: 'matte', saker: [
      ['Mynt', bild('<circle class="g" cx="60" cy="50" r="38"/><circle cx="60" cy="50" r="30"/><path d="M52 40l10-7v34M51 67h22"/>'), 'Den enda med bara två utfall.'],
      ['Tärning', bild('<rect class="v" x="24" y="14" width="72" height="72" rx="12"/><circle class="k" cx="42" cy="32" r="6"/><circle class="k" cx="78" cy="32" r="6"/><circle class="k" cx="60" cy="50" r="6"/><circle class="k" cx="42" cy="68" r="6"/><circle class="k" cx="78" cy="68" r="6"/>'), 'Den enda där utfallen är antal prickar, så att man kan räkna ut en summa.'],
      ['Lyckohjul', bild('<circle class="t" cx="60" cy="54" r="38"/><path class="r" d="M60 54V16a38 38 0 0 1 38 38z"/><path class="k" d="M54 4h12l-6 14z"/>'), 'Den enda där utfallen inte är lika sannolika.'],
      ['Påse med kulor', bild('<path class="v" d="M40 22h40l14 40q4 28-34 28T26 62z"/><path d="M36 22h48"/><circle class="t" cx="46" cy="70" r="8"/><circle class="g" cx="66" cy="76" r="8"/><circle class="r" cx="76" cy="58" r="8"/><circle class="b" cx="56" cy="54" r="8"/>'), 'Den enda där chansen ändras om man inte lägger tillbaka det man drog.']] },

    /* ---------- Annat ---------- */
    { id: 'himlen', amne: 'annat', saker: [
      ['Solen', bild('<circle class="g" cx="60" cy="50" r="22"/><path d="M60 8v10M60 82v10M18 50h10M92 50h10M30 20l8 8M82 72l8 8M90 20l-8 8M38 72l-8 8"/>'), 'Den enda som värmer oss.'],
      ['Månen', bild('<path class="v" d="M72 12a40 40 0 1 0 20 58A34 34 0 0 1 72 12z"/>'), 'Den enda som kretsar runt jorden.'],
      ['Stjärna', bild('<path class="g" d="M60 8l12 29 32 2-25 20 8 31-27-17-27 17 8-31-25-20 32-2z"/>'), 'Den enda så långt bort att ljuset är på väg i flera år.'],
      ['Moln', bild('<path class="b" d="M32 76a18 18 0 0 1 0-36 26 26 0 0 1 50-6 21 21 0 0 1 6 42z"/>'), 'Den enda som finns i jordens atmosfär.']] },
    { id: 'fordon', amne: 'annat', saker: [
      ['Bil', bild('<path class="r" d="M8 66V52l16-4 14-20h38l18 20 18 6v12z"/><path d="M34 48h46M58 28v20"/><circle class="v" cx="34" cy="68" r="11"/><circle class="v" cx="88" cy="68" r="11"/>'), 'Den enda som man behöver B-körkort för.'],
      ['Cykel', bild('<circle class="v" cx="28" cy="64" r="20"/><circle class="v" cx="92" cy="64" r="20"/><path d="M28 64l16-32h34l14 32M44 32l14 32h-30M58 64l20-32-4-12h12M36 32h16"/>'), 'Den enda som brukar drivas med benen.'],
      ['Segelbåt', bild('<path class="g" d="M56 10v50H22zM64 20v40h30z"/><path d="M60 8v60"/><path class="b" d="M14 68h92l-14 20H28z"/>'), 'Den enda som färdas på vatten.'],
      ['Flygplan', bild('<path class="t" d="M60 6q7 8 7 24l43 26v10L67 54v20l14 10v8l-21-6-21 6v-8l14-10V54L10 66V56l43-26q0-16 7-24z"/>'), 'Den enda som flyger.']] },
    { id: 'frukt', amne: 'annat', saker: [
      ['Äpple', bild('<path class="r" d="M60 32c-10-10-36-8-36 20 0 22 16 40 28 38q8-3 16 0c12 2 28-16 28-38 0-28-26-30-36-20z"/><path d="M60 32q0-12 8-20"/>'), 'Den enda som växer på träd i vanliga svenska trädgårdar.'],
      ['Banan', bild('<path class="g" d="M22 16l10-4c4 34 28 56 72 56l4 8c-14 14-40 16-60 2C30 64 20 42 22 16z"/>'), 'Den enda som man brukar skala med händerna innan man äter.'],
      ['Citron', bild('<path class="g" d="M8 50q8-2 14-12c16-24 60-24 76 0q6 10 14 12-8 2-14 12c-16 24-60 24-76 0Q16 52 8 50z"/>'), 'Den enda som är riktigt sur.'],
      ['Morot', bild('<path class="o" d="M34 34q14-14 26-2L104 90 42 60q-16-12-8-26z"/><path d="M44 30Q30 24 28 8M44 30Q42 16 52 8M44 30Q26 30 16 24M56 46l8-6M66 72l8-10"/>'), 'Den enda som är en rot.']] },
    { id: 'instrument', amne: 'annat', saker: [
      ['Gitarr', bild('<path class="o" d="M52 44c-10-8-22 0-20 10-14 4-18 20-8 30s26 6 30-8c10 2 18-10 10-20z"/><path d="M50 58l46-46M90 6l12 12"/><circle class="k" cx="46" cy="62" r="6"/>'), 'Den enda där man knäpper på strängar.'],
      ['Trumma', bild('<path class="r" d="M20 40v34a40 14 0 0 0 80 0V40"/><ellipse class="v" cx="60" cy="40" rx="40" ry="14"/><path d="M50 36L18 8M70 36l32-28"/>'), 'Den enda som man oftast inte spelar melodier på.'],
      ['Trumpet', bild('<path class="g" d="M112 22v52Q98 54 78 54V42Q98 42 112 22z"/><path d="M8 48h72M10 42v12M34 48v16q0 8 8 8h22q8 0 8-8V48M44 48V32M54 48V32M64 48V32"/>'), 'Den enda som man blåser i.'],
      ['Piano', bild('<path class="v" d="M10 20h100v60H10z"/><path d="M30 20v60M50 20v60M70 20v60M90 20v60"/><path class="k" d="M24 20h12v36H24zM44 20h12v36H44zM84 20h12v36H84z"/>'), 'Den enda med tangenter.']] },
    { id: 'sport', amne: 'annat', saker: [
      ['Fotboll', bild('<circle class="v" cx="60" cy="50" r="40"/><path class="k" d="M60 34l15 11-6 18H51l-6-18z"/><path d="M60 34V10M75 45l23-8M69 63l15 19M51 63L36 82M45 45l-23-8"/>'), 'Den enda som man mest sparkar på.'],
      ['Basketboll', bild('<circle class="o" cx="60" cy="50" r="40"/><path d="M60 10v80M20 50h80M32 22q24 28 0 56M88 22q-24 28 0 56"/>'), 'Den enda som man måste studsa när man springer med den.'],
      ['Tennisboll', bild('<circle class="gg" cx="60" cy="50" r="30"/><path d="M40 28q16 22 0 44M80 28q-16 22 0 44"/>'), 'Den enda som man slår med en racket.'],
      ['Ishockeypuck', bild('<path class="k2" d="M18 42v18a42 16 0 0 0 84 0V42"/><ellipse class="k2" cx="60" cy="42" rx="42" ry="16"/>'), 'Den enda som inte är en boll.']] },
    { id: 'pennfacket', amne: 'annat', saker: [
      ['Penna', bild('<path class="g" d="M14 86l6-22 62-54 16 18-62 54z"/><path d="M20 64l16 18M72 18l16 18"/>'), 'Den enda som man skriver med.'],
      ['Suddgummi', bild('<path class="r" d="M14 60l40-36h50L64 60z"/><path class="r" d="M14 60h50v18H14zM64 60l40-36v18L64 78z"/>'), 'Den enda som tar bort något man har skrivit.'],
      ['Linjal', bild('<path class="t" d="M6 34h108v32H6z"/><path d="M18 34v14M30 34v9M42 34v14M54 34v9M66 34v14M78 34v9M90 34v14M102 34v9"/>'), 'Den enda som man mäter med.'],
      ['Sax', bild('<path d="M46 62L82 10M74 62L38 10"/><circle class="b" cx="38" cy="74" r="14"/><circle class="b" cx="82" cy="74" r="14"/>'), 'Den enda med två delar som rör sig mot varandra.']] },
    { id: 'tiden', amne: 'annat', saker: [
      ['Klocka', bild('<circle class="v" cx="60" cy="50" r="40"/><path d="M60 50V24M60 50l18 10M60 10v6M60 84v6M20 50h6M94 50h6"/>'), 'Den enda med visare.'],
      ['Timglas', bild('<path class="v" d="M34 10h52c0 24-20 28-20 40s20 16 20 40H34c0-24 20-28 20-40S34 34 34 10z"/><path class="g" d="M42 90q18-26 36 0zM46 28h28L60 46z"/><path d="M28 10h64M28 90h64"/>'), 'Den enda som man måste vända på för att den ska börja om.'],
      ['Kalender', bild('<rect class="v" x="18" y="16" width="84" height="74" rx="6"/><path class="r" d="M18 36V22a6 6 0 0 1 6-6h72a6 6 0 0 1 6 6v14z"/><path d="M40 8v14M80 8v14M34 50h6M57 50h6M80 50h6M34 63h6M57 63h6M80 63h6M34 76h6M57 76h6"/>'), 'Den enda som visar dagar i stället för timmar och minuter.'],
      ['Termometer', bild('<path class="v" d="M50 60V18a10 10 0 0 1 20 0v42a18 18 0 1 1-20 0z"/><circle class="r" cx="60" cy="75" r="10"/><path class="m" d="M60 66V34"/><path d="M80 22h10M80 36h10M80 50h10"/>'), 'Den enda som inte har med tid att göra.']] },
    { id: 'flaggor', amne: 'annat', saker: [
      ['Sverige', flagga('#006AA7', '#FECC02'), 'Den enda utan vitt.'],
      ['Norge', flagga('#BA0C2F', '#FFFFFF', '#00205B'), 'Den enda med tre färger.'],
      ['Danmark', flagga('#C8102E', '#FFFFFF'), 'Det enda av länderna som gränsar till Tyskland.'],
      ['Finland', flagga('#FFFFFF', '#002F6C'), 'Det enda av länderna som inte är ett kungarike.']] },
    { id: 'bokstaver', amne: 'annat', saker: [
      ['A', txt('A'), 'Den enda med sneda streck.'],
      ['E', txt('E'), 'Den enda med tre vågräta streck.'],
      ['F', txt('F'), 'Den enda konsonanten.'],
      ['O', txt('O'), 'Den enda utan raka streck.']] },
    { id: 'palindrom', amne: 'annat', saker: [
      ['Anna', txt('Anna'), 'Det enda som är ett namn.'],
      ['kajak', txt('kajak'), 'Det enda som man kan paddla.'],
      ['radar', txt('radar'), 'Det enda som från början är en engelsk förkortning.'],
      ['banan', txt('banan'), 'Det enda som inte blir samma ord baklänges.']] }
  ];
})();
