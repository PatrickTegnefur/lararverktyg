/* Animerat temabyte för PT Design 2.0.
   Webbläsaren tar en bild av sidan före och efter bytet (View Transitions).
   Den nya bilden klipps ut med en form som växer från temaknappen.
   Saknas stödet, eller vill användaren ha mindre rörelse, byts temat direkt.

   Temabyte.effekt = 'blandat' (standard) | 'black' | 'stank' | 'farg'
   Blandat: bläck och stänk lika ofta, skolans färger ungefär var tionde gång.  */
const Temabyte = (() => {
  const TID = { black: 1150, stank: 1150, farg: 1350 }, STEG = 30;
  const TAU = Math.PI * 2, slump = (a, b) => a + Math.random() * (b - a), klam = x => Math.max(0, Math.min(1, x));
  const mjuk = x => { x = klam(x); return x * x * (3 - 2 * x); };

  /* En sluten, mjuk form: radien får bero på vinkeln. Alla former ritas åt samma håll, så att de smälter ihop. */
  function flack(x, y, radie, n) {
    const p = [];
    for (let i = 0; i < n; i++) { const v = i / n * TAU, r = Math.max(0, radie(v)); p.push([x + Math.cos(v) * r, y + Math.sin(v) * r]); }
    const t = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1), mitt = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return 'M' + t(mitt(p[n - 1], p[0])) + p.map((q, i) => 'Q' + t(q) + ' ' + t(mitt(q, p[(i + 1) % n]))).join('') + 'Z';
  }
  /* Ojämn kant: några sinusvagor med slumpade lägen. Ger ett tal ungefär mellan −1 och 1. */
  function ojamn(vagor) {
    const v = vagor.map(k => [k, slump(0, TAU)]);
    return vinkel => v.reduce((s, [k, f]) => s + Math.sin(k * vinkel + f), 0) / v.length;
  }

  /* Varje effekt ger en funktion som ritar formen vid tiden t (0 till 1). R når skärmens bortersta hörn. */
  const FORMER = {
    black(x, y, R, W, H) {
      const kant = ojamn([5, 9, 14, 23]), fin = ojamn([17, 31, 44]);
      const front = t => R * 1.5 * (0.10 * mjuk(t / .22) + 0.90 * Math.pow(mjuk(t), 1.35));
      const smatt = Array.from({ length: 16 }, () => {           // små droppar som landar strax före kanten
        const v = slump(0, TAU), d = slump(.12, .95) * R, k = ojamn([2, 3, 5]);
        return { x: x + Math.cos(v) * d, y: y + Math.sin(v) * d, d, r: slump(6, 30), k };
      }).concat(Array.from({ length: 10 }, () => {               // och några som säkert syns på skärmen
        const px = slump(0, W), py = slump(0, H); return { x: px, y: py, d: Math.hypot(px - x, py - y), r: slump(6, 34), k: ojamn([2, 3, 5]) };
      }));
      return (t, baraFlack) => {
        const f = front(t), stor = flack(x, y, v => f * (1 + .34 * kant(v) + .07 * fin(v)), 200);
        return baraFlack ? stor : stor +
          smatt.map(s => { const g = mjuk((f - s.d * .62) / (R * .12)); return flack(s.x, s.y, v => s.r * g * (1 + .3 * s.k(v)), 14); }).join('');
      };
    },
    stank(x, y, R, W, H) {
      const kol = Math.max(2, Math.round(W / 300)), rad = Math.max(2, Math.round(H / 260)), cw = W / kol, ch = H / rad, full = Math.hypot(cw, ch) * 1.35;
      const droppar = [{ x, y, start: 0, k: ojamn([3, 5, 8]) }];
      for (let i = 0; i < kol; i++) for (let j = 0; j < rad; j++) {
        const px = (i + slump(.25, .75)) * cw, py = (j + slump(.25, .75)) * ch;
        droppar.push({ x: px, y: py, start: .08 + .42 * Math.hypot(px - x, py - y) / R + slump(-.05, .05), k: ojamn([3, 5, 8]) });
      }
      return t => droppar.map(d => {
        const u = klam((t - d.start) / (1 - d.start)), g = .16 * mjuk(u / .18) + .84 * Math.pow(mjuk(u), 1.6);   // landar snabbt, flyter sedan ut
        return flack(d.x, d.y, v => full * g * (1 + .22 * d.k(v)), 48);
      }).join('');
    }
  };
  FORMER.farg = FORMER.black;

  const bilder = (form, fram = t => t, fore = '', regel = '') => ({
    clipPath: Array.from({ length: STEG + 1 }, (_, i) => `path(${regel}"${fore}${form(fram(i / STEG))}")`)
  });

  const stil = document.createElement('style');
  stil.textContent = `::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}
    ::view-transition-new(root){clip-path:circle(0)}
    .temabyte-farg{position:fixed;inset:0;z-index:9999;pointer-events:none;background:linear-gradient(120deg,#66C7C2,#FDD785 50%,#EC6095)}`;
  document.head.append(stil);

  const api = { effekt: 'blandat', pagar: false };
  let sjalv = false, sallsynt = false;

  function valjEffekt() {
    if (api.effekt !== 'blandat') return api.effekt;
    sallsynt = !sallsynt && Math.random() < .11;          // aldrig två gånger i rad
    return sallsynt ? 'farg' : Math.random() < .5 ? 'black' : 'stank';
  }

  document.addEventListener('click', e => {
    const k = e.target.closest?.('[data-pt-tema]');
    if (!k || sjalv || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.stopPropagation();
    if (api.pagar) return;
    api.pagar = true;
    const effekt = valjEffekt(), b = k.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, W = innerWidth, H = innerHeight;
    const R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)), duration = TID[effekt];
    const form = FORMER[effekt](x, y, R, W, H), fargad = effekt === 'farg';
    const lager = document.createElement('div'); lager.className = 'temabyte-farg';

    const byte = document.startViewTransition(() => { sjalv = true; k.click(); sjalv = false; if (fargad) document.body.append(lager); });
    byte.ready.then(() => {
      // Färgbläck: skolans färger flyter ut först, och det nya temat följer efter i samma form
      document.documentElement.animate(bilder(form, fargad ? t => klam(t / .72) : undefined), { duration, fill: 'both', pseudoElement: '::view-transition-new(root)' });
      if (fargad) lager.animate(bilder(t => form(t, true), t => klam((t - .28) / .72), `M-9 -9H${W + 9}V${H + 9}H-9Z`, 'evenodd,'), { duration, fill: 'both' });
    }).catch(() => {});
    byte.finished.finally(() => { lager.remove(); api.pagar = false; });
  }, true);
  return api;
})();
