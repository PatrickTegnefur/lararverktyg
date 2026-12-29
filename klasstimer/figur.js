/* Stapeln, cirkeln och timglaset. Alla ritas av samma lista med bitar:
   en bit per del, eller en bit per minut när rutor är valt. */

/* Skolans fågel, som ett klistermärke med vit kant. Den flyger mot höger. */
const FAGELBIT = [['#FFB92E', 'M54 0l73 37-36 71z', 'vinge'], ['#0E9C97', 'M0 170l71-23-23 46z'], ['#A3C71B', 'M141 77l77-26-52 102z'], ['#FCE11B', 'M218 51l32 17-48 15z'], ['#EC6095', 'M127 37l39 116-118 40z']];
const FAGELN = ['stod', 'farg'].map(lager => `<g class="${lager}">` + FAGELBIT.map(([f, d, v]) => `<path d="${d}" style="fill: ${f}" class="${v || ''}"/>`).join('') + '</g>').join('');

/* k är klockan, kvar är tiden kvar av delen som pågår (ms). Är passet längre än 45 minuter är varje ruta fem minuter. */
function bitarna(k, kvar, rutor) {
  const summa = k.langd.reduce((a, b) => a + b, 0), steg = summa > 45 * MINUT ? 5 * MINUT : MINUT;
  return k.langd.map((langd, i) => {
    const gatt = i < k.i ? langd : i > k.i ? 0 : langd - kvar, bitar = [];
    for (let s = 0; s < langd; s += rutor ? steg : langd) {
      const l = Math.min(rutor ? steg : langd, langd - s);
      bitar.push({ langd: l, andel: Math.min(1, Math.max(0, (s + l - gatt) / l)) });
    }
    return { langd, bitar, gatt: gatt / langd, nu: i === k.i };
  });
}

/* Färgen och dess mörkare underkant. Gul har en egen (--gul-kant), annars blir den brun. */
const farger = namn => ({ '--f': `var(--${namn})`, '--s': `var(--${namn}-kant, color-mix(in srgb, var(--${namn}) 76%, #100E28))` });

/* ---------- Stapeln ---------- */
function ritaStapel(rot, delar, farg) {
  const nyckel = delar.map(d => d.bitar.length).join();
  if (rot.dataset.nyckel !== nyckel) {
    rot.dataset.nyckel = nyckel;
    rot.innerHTML = delar.map(d => '<div class="del">' + d.bitar.map(() => '<div class="bit"><i></i></div>').join('') + '</div>').join('') + `<svg class="fagel" viewBox="-12 -12 276 219">${FAGELN}</svg>`;
  }
  delar.forEach((d, i) => {
    const e = rot.children[i];
    e.style.flexGrow = d.langd; Object.entries(farger(farg(i))).forEach(([n, v]) => e.style.setProperty(n, v)); e.classList.toggle('nu', d.nu);
    d.bitar.forEach((b, j) => { e.children[j].style.flexGrow = b.langd; e.children[j].firstChild.style.width = b.andel * 100 + '%'; });
    if (d.nu) rot.lastChild.style.left = e.offsetLeft + e.offsetWidth * d.gatt + 'px';
  });
}

/* ---------- Cirkeln. 0 är rakt upp och 1 är ett helt varv medurs. ---------- */
const punkt = (varv, r) => [100 + r * Math.sin(varv * 2 * Math.PI), 100 - r * Math.cos(varv * 2 * Math.PI)];
const skriv = p => p.map(x => x.toFixed(2)).join(' ');
function linje(a, b, r) {                          // en bit av varvet, ritas med tjockt streck
  b = Math.min(b, a + .9999);
  return `M${skriv(punkt(a, r))}A${r} ${r} 0 ${b - a > .5 ? 1 : 0} 1 ${skriv(punkt(b, r))}`;
}
function ritaRing(rot, delar, farg, rutor) {
  const summa = delar.reduce((s, d) => s + d.langd, 0), delglapp = delar.length > 1 ? .012 : .008;
  let ut = '', start = 0, fagel = [0, 88];
  delar.forEach((d, i) => {
    const bredd = d.nu ? 19 : 12, a = start + delglapp / 2, b = start + d.langd / summa - delglapp / 2;
    if (d.nu) fagel = [start + (d.langd / summa) * d.gatt, 88];
    const rund = rutor ? 0 : bredd / 2 / 88 / (2 * Math.PI);   // de runda ändarna sticker ut lite
    let s = a;
    ut += `<g style="${Object.entries(farger(farg(i))).map(f => f.join(': ')).join('; ')}">`;
    d.bitar.forEach((bit, j) => {
      const slut = s + (b - a) * bit.langd / d.langd, glapp = rutor && j < d.bitar.length - 1 ? .004 : 0;
      let x = s + rund, y = slut - glapp - rund;
      if (y <= x) x = y = (x + y) / 2, y += .0005;
      const streck = (klass, fran, till, r, w) => `<path class="${klass}" d="${linje(fran, till, r)}" stroke-width="${w}" ${rund ? 'stroke-linecap="round"' : ''}/>`;
      ut += streck('sparkant', x, y, 88, bredd) + streck('spar', x, y, 88, bredd - 2);
      if (bit.andel > 0) {
        const f = y - (y - x) * bit.andel;
        ut += streck('skugga', f, y, 88, bredd) + streck('farg', f, y, 88 + bredd * .11, bredd * .78);
        if (y - f > .012) ut += `<path class="glans" d="${linje(f + .003, y - .003, 88 + bredd * .27)}" stroke-width="${bredd * .14}" stroke-linecap="round"/>`;
      }
      s = slut;
    });
    ut += '</g>';
    start += d.langd / summa;
  });
  const [x, y] = punkt(...fagel), vand = fagel[0] > .27 && fagel[0] < .73 ? -1 : 1;    // vänder när den flyger åt vänster
  if (!rot.lastElementChild) rot.innerHTML = `<g></g><g class="fagel">${FAGELN}</g>`;
  rot.firstElementChild.innerHTML = ut;
  rot.lastElementChild.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${.15 * vand} .15) translate(-126 -98)`);
}

/* ---------- Timglaset ----------
   Varje del är ett lager sand med sin färg. Delen som pågår ligger underst och rinner ned först.
   En kula går från midjan (y = 100) till locket. Sanden mäts i yta och inte i höjd,
   så att den sjunker långsamt där glaset är brett och fort nära midjan, som i verkligheten. */
const KULA = 84, FYLLD = .82;                        // kulans höjd och hur stor del av den som sanden får fylla
const halvbredd = h => 2.4 + 43 * Math.sin(Math.min(1, h / KULA / .66) * Math.PI / 2) ** 1.7;
const YTA = [0];                                     // YTA[n] är ytan från midjan upp till höjden n halva steg
for (let n = 1; n <= KULA * 2; n++) YTA[n] = YTA[n - 1] + halvbredd(n / 2);
const FULL = YTA[Math.round(KULA * FYLLD * 2)];
const hojdFor = yta => { const n = YTA.findIndex(y => y >= yta); return n <= 0 ? 0 : (n - (YTA[n] - yta) / (YTA[n] - YTA[n - 1])) / 2; };

const glaskant = tecken => {                         // tecken −1 är övre kulan, 1 är den undre
  const h = Array.from({ length: 43 }, (_, i) => i * 2), p = (sida, x) => `${(70 + sida * halvbredd(x)).toFixed(1)} ${100 + tecken * x}`;
  return `M${h.map(x => p(-1, x)).join('L')}L${h.reverse().map(x => p(1, x)).join('L')}Z`;
};
/* Ett sandlager är en ruta med böjd ovankant och underkant. Glasets form klipper bort resten. */
const lager = (topp, botten, bojTopp, bojBotten, stil) =>
  `<path style="${stil}" d="M20 ${topp.toFixed(2)}Q70 ${(topp + bojTopp * 2).toFixed(2)} 120 ${topp.toFixed(2)}V${botten.toFixed(2)}Q70 ${(botten + bojBotten * 2).toFixed(2)} 20 ${botten.toFixed(2)}Z"/>`;

function ritaGlas(rot, delar, farg) {
  if (!rot.firstElementChild) {
    rot.innerHTML = `<defs><clipPath id="ovre"><path d="${glaskant(-1)}"/></clipPath><clipPath id="undre"><path d="${glaskant(1)}"/></clipPath></defs>
      <g class="vandbar"><path class="glasyta" d="${glaskant(-1)}${glaskant(1)}"/>
        <g clip-path="url(#ovre)"></g><g clip-path="url(#undre)"></g>
        <path class="strale"/><g class="korn"><circle r="1.5"/><circle r="1.3"/><circle r="1.5"/></g>
        <path class="glaslinje" d="${glaskant(-1)}${glaskant(1)}"/>
        <path class="glasglans" d="M36 26V46Q36 58 44 68M36 174V160"/>
        ${[4, 182].map(y => `<rect class="lock" x="14" y="${y}" width="112" height="14" rx="7"/><rect class="lockglans" x="22" y="${y + 2.5}" width="96" height="2.5" rx="1.25"/>`).join('')}</g>`;
  }
  const summa = delar.reduce((s, d) => s + d.langd, 0), [ovre, undre] = rot.querySelectorAll('g[clip-path]');
  const stil = i => `fill: ${farger(farg(i))['--f']}`;
  const nu = delar.findIndex(d => d.nu);

  // Uppe: från midjan och uppåt i den ordning delarna rinner. Ytan har en liten grop i mitten.
  let yta = 0, h = 0, ut = [];
  const grop = x => Math.min(5, x * .25);
  delar.forEach((d, i) => {
    const kvar = d.langd / summa * (1 - d.gatt) * FULL; if (kvar <= 0) return;
    const nasta = hojdFor(yta += kvar);
    ut.push(lager(100 - nasta, 100 - h + (h ? 0 : 5), grop(nasta), h ? grop(h) : 0, stil(i)));
    h = nasta;
  });
  ovre.innerHTML = ut.join('');

  // Nere: från botten och uppåt. Högen är högst i mitten.
  const plats = YTA.at(-1), kulle = x => Math.min(8, x * .7);
  yta = 0; h = 0; ut = [];
  delar.forEach((d, i) => {
    const fallet = d.langd / summa * d.gatt * FULL; if (fallet <= 0) return;
    const nasta = KULA - hojdFor(plats - (yta += fallet));
    ut.push(lager(184 - nasta + kulle(nasta) * .5, 184 - h + (h ? kulle(h) * .5 : 5), -kulle(nasta), h ? -kulle(h) : 0, stil(i)));
    h = nasta;
  });
  undre.innerHTML = ut.join('');

  const topp = 184 - h - kulle(h) * .5, strale = rot.querySelector('.strale'), korn = rot.querySelector('.korn');
  strale.setAttribute('d', `M70 97V${topp.toFixed(1)}`);
  korn.setAttribute('transform', `translate(70 ${(topp - 1).toFixed(1)})`);
  strale.style.stroke = korn.style.fill = farger(farg(nu))['--f'];
}
