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

  /* Hur många hjul som behövs på var sida om decimaltecknet */
  function behov(m) {
    const s = siffror(m), forst = s.findIndex(x => x), sist = s.findLastIndex(x => x);
    return { hel: forst < 0 ? 1 : Math.max(1, ENTAL + 1 - forst), dec: Math.max(0, sist - ENTAL) };
  }

  return { HJUL, ANTAL, ENTAL, MAX, siffror, las, skriv, behov };
})();
if (typeof module !== 'undefined') module.exports = Tal;
