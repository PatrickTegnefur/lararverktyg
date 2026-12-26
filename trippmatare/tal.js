/* Räknandet i trippmätaren. Allt räknas i miljondelar som heltal (BigInt), så att 0,1 + 0,2 blir exakt 0,3.
   Hjulen är numrerade från vänster: 0 = tiotal miljoner … 7 = ental, 8 = tiondelar … 13 = miljondelar. */
const Tal = (() => {
  const HJUL = [
    ['tiotal miljoner', 'tio\u00admiljoner'], ['miljoner', 'miljoner'], ['hundratusental', 'hundra\u00adtusental'], ['tiotusental', 'tio\u00adtusental'],
    ['tusental', 'tusental'], ['hundratal', 'hundratal'], ['tiotal', 'tiotal'], ['ental', 'ental'],
    ['tiondelar', 'tiondelar'], ['hundradelar', 'hundra\u00addelar'], ['tusendelar', 'tusen\u00addelar'],
    ['tiotusendelar', 'tiotusen\u00addelar'], ['hundratusendelar', 'hundra\u00adtusen\u00addelar'], ['miljondelar', 'miljon\u00addelar']
  ].map(([namn, etikett], i) => ({ namn, etikett, potens: 7 - i, mikro: 10n ** BigInt(13 - i) }));
  const ANTAL = HJUL.length, ENTAL = 7, HEL = 1000000n, MAX = 10n ** 14n - 1n;

  const siffror = m => [...m.toString().padStart(ANTAL, '0')].map(Number);

  /* "3 456,78" → miljondelar. null om det inte är ett tal, 'stort' eller 'smatt' om det inte får plats. */
  function las(text) {
    const s = text.replace(/\s/g, '').replace('.', ',');
    if (!/^(\d+(,\d*)?|,\d+)$/.test(s)) return null;
    const [hel, dec = ''] = s.split(','), d = dec.replace(/0+$/, '');
    if (d.length > 6) return 'smatt';
    const m = BigInt(hel || 0) * HEL + BigInt(d.padEnd(6, '0'));
    return m > MAX ? 'stort' : m;
  }

  function skriv(m) {                            // 1234500000n → "1 234,5"
    const hel = (m / HEL).toString().replace(/\B(?=(\d{3})+$)/g, '\u00a0');
    const dec = (m % HEL).toString().padStart(6, '0').replace(/0+$/, '');
    return dec ? hel + ',' + dec : hel;
  }

  /* 3 405,6 → "3 000 + 400 + 5 + 0,6" */
  const utvecklad = m => siffror(m).map((s, i) => s ? skriv(BigInt(s) * HJUL[i].mikro) : '').filter(Boolean).join(' + ') || '0';

  /* Hur många hjul som behövs på var sida om decimaltecknet */
  function behov(m) {
    const s = siffror(m), forst = s.findIndex(x => x), sist = s.findLastIndex(x => x);
    return { hel: forst < 0 ? 1 : Math.max(1, ENTAL + 1 - forst), dec: Math.max(0, sist - ENTAL) };
  }

  const ORD = ['', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton'];
  const TIO = ['', '', 'tjugo', 'trettio', 'fyrtio', 'femtio', 'sextio', 'sjuttio', 'åttio', 'nittio'];
  const under1000 = n => {
    const h = Math.floor(n / 100), r = n % 100;
    return (h ? (h > 1 ? ORD[h] : '') + 'hundra' : '') + (r < 20 ? ORD[r] : TIO[Math.floor(r / 10)] + ORD[r % 10]);
  };
  const en = ord => ord.replace(/ett$/, 'en');    // en miljon, tjugoen tiondelar
  function heltal(n) {
    if (!n) return 'noll';
    const milj = Math.floor(n / 1e6), tus = Math.floor(n / 1000) % 1000, del = [];
    if (milj) del.push(en(under1000(milj)) + (milj === 1 ? ' miljon' : ' miljoner'));
    if (tus) del.push((tus === 1 ? '' : under1000(tus).replace(/ett$/, 'et')) + 'tusen');
    if (n % 1000) del.push(under1000(n % 1000));
    return del.join(' ');
  }
  function iOrd(m) {                             // 3,45 → "tre och fyrtiofem hundradelar"
    const hel = Number(m / HEL), { dec } = behov(m);
    if (!dec) return heltal(hel);
    const antal = Number(m % HEL / 10n ** BigInt(6 - dec)), namn = HJUL[ENTAL + dec].namn;
    const del = en(heltal(antal)) + ' ' + (antal === 1 ? namn.replace(/ar$/, '') : namn);
    return hel ? heltal(hel) + ' och ' + del : del;
  }

  return { HJUL, ANTAL, ENTAL, MAX, siffror, las, skriv, utvecklad, behov, iOrd };
})();
if (typeof module !== 'undefined') module.exports = Tal;
