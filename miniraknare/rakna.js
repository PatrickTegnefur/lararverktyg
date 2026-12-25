/* Räknandet i miniräknaren. Den här filen vet ingenting om sidan, bara om tal.

   Ett uttryck är en lista: ['2', '+', '3', '·', '4'].
   Tal är text med decimalkomma. Ett tidigare svar är ett objekt { n, d, ungefar }.

   Alla värden är bråk (täljare n, nämnare d) med hur stora heltal som helst (BigInt).
   Därför blir 0,1 + 0,2 exakt 0,3 och 1 ÷ 3 · 3 exakt 1. Bara rötter som √2 är
   närmevärden, med minst 40 decimaler. De är märkta med ungefar: true. */
const Rakna = (() => {
  const tio = k => 10n ** BigInt(k);
  const abs = a => a < 0n ? -a : a;
  const sgd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };   // största gemensamma delare
  const fel = text => { throw new Error(text); };

  function bygg(n, d, ungefar = false) {
    if (ungefar) { n = n * tio(60) / d; d = tio(60); }
    if (d < 0n) { n = -n; d = -d; }
    const g = sgd(abs(n), d) || 1n;
    n /= g; d /= g;
    if (n.toString(16).length > 2000 || d.toString(16).length > 2000) fel('Talet är för stort för miniräknaren');
    return { n, d, ungefar };
  }

  function franText(s) {                       // '12,5' -> 125/10
    const [hel, dec = ''] = s.split(',');
    return bygg(BigInt((hel || '0') + dec), tio(dec.length));
  }

  // Ett närmevärde som ligger extremt nära 0 räknas som 0, till exempel √2 · √2 − 2
  const arNoll = v => v.n === 0n || v.ungefar && abs(v.n) * tio(30) < v.d;

  function heltalsrot(x) {                     // största heltal vars kvadrat är högst x (Newtons metod)
    if (x < 2n) return x;
    let r = 1n << BigInt(Math.ceil(x.toString(2).length / 2));
    for (;;) { const nasta = (r + x / r) >> 1n; if (nasta >= r) return r; r = nasta; }
  }

  function rot(v) {
    if (arNoll(v)) return bygg(0n, 1n);
    if (v.n < 0n) fel('Det går inte att dra roten ur ett negativt tal');
    const n = heltalsrot(v.n), d = heltalsrot(v.d);
    if (n * n === v.n && d * d === v.d) return bygg(n, d, v.ungefar);
    return bygg(heltalsrot(v.n * v.d * tio(80)), v.d * tio(40), true);
  }

  const plus = (a, b) => bygg(a.n * b.d + b.n * a.d, a.d * b.d, a.ungefar || b.ungefar);
  const ganger = (a, b) => bygg(a.n * b.n, a.d * b.d, a.ungefar || b.ungefar);
  const minus = a => ({ ...a, n: -a.n });
  function delat(a, b) {
    if (arNoll(b)) fel('Det går inte att dividera med 0');
    return bygg(a.n * b.d, a.d * b.n, a.ungefar || b.ungefar);
  }

  /* Prioriteringsreglerna: varje nivå räknar klart det som binder starkare först.
     summa: + −   produkt: · ÷   tecken: minustecken framför   potens: ²   del: tal, parentes, rot */
  function berakna(lista) {
    let i = 0;
    const ofardigt = () => fel('Uttrycket är inte färdigt');

    function summa() {
      let v = produkt();
      while (lista[i] === '+' || lista[i] === '−') v = lista[i++] === '+' ? plus(v, produkt()) : plus(v, minus(produkt()));
      return v;
    }
    function produkt() {
      let v = tecken();
      while (lista[i] === '·' || lista[i] === '÷') v = lista[i++] === '·' ? ganger(v, tecken()) : delat(v, tecken());
      return v;
    }
    function tecken() {
      if (lista[i] !== '−') return potens();
      i++; return minus(tecken());
    }
    function potens() {
      let v = del();
      while (lista[i] === '²') { i++; v = ganger(v, v); }
      return v;
    }
    function del() {
      const t = lista[i++];
      if (t === undefined) ofardigt();
      if (typeof t === 'object') return t;
      if (/^\d/.test(t)) return franText(t);
      if (t === '√') return rot(potens());
      if (t !== '(') ofardigt();
      const v = summa();
      if (lista[i++] !== ')') ofardigt();
      return v;
    }

    const v = summa();
    if (i < lista.length) ofardigt();
    return v;
  }

  /* ---------- Från värde till text ---------- */
  const grupper = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');     // 1234567 -> 1 234 567
  const visaTal = s => { const [hel, dec] = s.split(','); return grupper(hel) + (dec === undefined ? '' : ',' + dec); };
  const upphojt = k => String(k).replace(/./g, c => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);

  function decimaltext(q, dec) {               // q är talet gånger 10^dec, utan tecken
    const s = q.toString().padStart(dec + 1, '0');
    const slut = dec ? s.slice(-dec).replace(/0+$/, '') : '';
    return visaTal(s.slice(0, s.length - dec) + (slut ? ',' + slut : ''));
  }

  function avrunda(n, d, dec, kapa) {
    const t = n * tio(dec);
    return kapa ? t / d : (2n * t + d) / (2n * d);
  }

  /* Ger { text, avrundad }. Med kapa: true kapas decimalerna i stället för att avrundas. */
  function visa(v, dec, kapa = false) {
    if (arNoll(v)) return { text: '0', avrundad: false };
    const n = abs(v.n), d = v.d, minustecken = v.n < 0n ? '−' : '';
    const skiljer = (tn, td) => {              // skiljer sig det visade talet tn/td från värdet?
      const diff = abs(tn * d - n * td);
      return v.ungefar ? diff * tio(20) > td * d : diff !== 0n;
    };
    const q = avrunda(n, d, dec, kapa);
    if (q !== 0n && (n / d).toString().length <= 21) {
      // Ett närmevärde som i praktiken är ett jämnt tal ska inte kapas till 1,999…
      const jamn = avrunda(n, d, dec, false);
      if (!skiljer(jamn, tio(dec))) return { text: minustecken + decimaltext(jamn, dec), avrundad: false };
      return { text: minustecken + decimaltext(q, dec), avrundad: true };
    }
    // Mycket stora och mycket små tal: grundpotensform
    let e = n.toString().length - d.toString().length;
    const delar = k => k >= 0 ? [n, d * tio(k)] : [n * tio(-k), d];
    if (delar(e)[0] < delar(e)[1]) e--;
    let m = avrunda(...delar(e), 6, false);
    if (m === tio(7)) { m = tio(6); e++; }
    const [tn, td] = e >= 6 ? [m * tio(e - 6), 1n] : [m, tio(6 - e)];
    return { text: `${minustecken}${decimaltext(m, 6)} · 10${upphojt(e)}`, avrundad: tn * d !== n * td };
  }

  return { berakna, visa, visaTal, minus };
})();
