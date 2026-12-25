/* Startvyn: det man möter när länken inte innehåller någon övning. Färdiga övningar på bildkort, och vägen till att skapa egna.
   Kartbilderna och jordgloben finns i startbilder.js, gjord av skapa-startbilder.py. */
const Startvy = (() => {
  const STAT = [['lander', 'Länder'], ['stader', 'Huvudstäder'], ['flaggor', 'Flaggor']];
  const NATUR = [['hav', 'Hav'], ['floder', 'Floder'], ['berg', 'Berg']];
  /* nal: var kartnålen står på bilden, som är 320 gånger 170 */
  const KORT = [
    { namn: 'Sverige', karta: 'se', filter: 'nara', nal: [167, 112], ova: [['landskap', 'Landskap'], ['lan', 'Län'], ['orter', 'Städer'], ['sjoar', 'Sjöar'], ['floder', 'Älvar och åar'], ['berg', 'Berg']] },
    { namn: 'Norden', karta: 'no', filter: 'nara', nal: [215, 108], ova: [...STAT, ['orter', 'Städer'], ['sjoar', 'Sjöar'], ['hav', 'Hav'], ['floder', 'Älvar'], ['berg', 'Berg']] },
    { namn: 'Europa', karta: 'eu', filter: 'nara', nal: [176, 112], ova: [...STAT, ...NATUR] },
    { namn: 'Hela världen', karta: 'va', filter: 'varlden', nal: [172, 90], ova: [['varldsdelar', 'Världsdelar'], ...STAT, ...NATUR] },
    { namn: 'Afrika', karta: 'af', filter: 'varlden', nal: [172, 82], ova: [...STAT, ...NATUR] },
    { namn: 'Asien', karta: 'as', filter: 'varlden', nal: [186, 92], ova: [...STAT, ...NATUR] },
    { namn: 'Nordamerika', karta: 'na', filter: 'varlden', nal: [150, 110], ova: [...STAT, ...NATUR] },
    { namn: 'USA', karta: 'us', filter: 'varlden', nal: [178, 72], ova: [['delstater', 'Delstater'], ['statshuvudstader', 'Huvudstäder'], ['orter', 'Städer']] },
    { namn: 'Sydamerika', karta: 'sa', filter: 'varlden', nal: [172, 70], ova: [...STAT, ...NATUR] },
    { namn: 'Oceanien', karta: 'oc', filter: 'varlden', nal: [116, 104], ova: [...STAT, ...NATUR] },
    { namn: 'Plattor och vulkaner', karta: 'va', filter: 'teman', bild: 'vulkan', ova: [['plattor', 'Jordplattor'], ['granser', 'Plattgränser'], ['vulkaner', 'Vulkaner'], ['jordbavningar', 'Jordbävningar'], ['sarbara', 'Torka, översvämning och storm']] },
    { namn: 'Koordinater och tid', karta: 'va', filter: 'teman', bild: 'gradnat', ova: [['gradlinjer', 'Ekvatorn och vändkretsarna'], ['koordinater', 'Koordinater'], ['tider', 'Tidszoner']] },
    { namn: 'EU, Nato och Norden', karta: 'eu', filter: 'teman', bild: 'stjarnor', ova: [['medlem', 'Europa'], ['medlem', 'Världen', 'va']] },
    { namn: 'Kartprojektioner', filter: 'teman', bild: 'projektion', ova: [], lank: '../kartprojektioner/', text: 'Hur stort är Grönland egentligen? Dra länderna över kartan och jämför.' }
  ];
  const FILTER = { alla: 'Alla', nara: 'Nära oss', varlden: 'Världen', teman: 'Teman' };
  /* Här kan jordgloben stanna: namn, longitud, latitud */
  const PLATSER = [['Stockholm', 18, 59], ['Kilimanjaro', 37, -3], ['Mount Everest', 87, 28], ['Amazonfloden', -58, -3], ['Tokyo', 139, 36], ['Kairo', 31, 30],
    ['New York', -74, 41], ['Sydney', 151, -34], ['Reykjavik', -22, 64], ['Kapstaden', 18, -34], ['Machu Picchu', -73, -13], ['Himalaya', 83, 29]];
  let filter = 'alla';

  const stjarna = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const v = (i * 36 - 90) * Math.PI / 180, l = i % 2 ? r * .42 : r; return `${(x + l * Math.cos(v)).toFixed(1)} ${(y + l * Math.sin(v)).toFixed(1)}`; }).join('L') + 'Z';
  const BILD = {
    vulkan: '<path class="i" d="M160 66c-7 30-6 58-6 90h12c0-32 1-60-6-90z"/><path class="v" d="M34 158L132 54q28 10 56 0l98 104z"/><path class="i" d="M132 54q28 10 56 0l16 17-13 18-13-14-15 34-14-30-14 16-19-24z"/><path class="l r" style="--fran:translateY(6px);--till:translateY(-5px)" d="M160 44V20M138 42l-14-18M182 42l14-18"/><path class="l" d="M10 158h300"/>',
    gradnat: '<circle class="v" cx="160" cy="85" r="68"/><g class="r" style="--till:rotate(23deg)"><path class="l" d="M92 85h136M101 51h118M101 119h118M160 17v136"/><ellipse class="l" cx="160" cy="85" rx="34" ry="68"/></g><circle class="i" cx="190" cy="51" r="9"/>',
    stjarnor: `<g class="r" style="--till:rotate(30deg)"><circle cx="160" cy="85" r="72" fill="none"/>${Array.from({ length: 12 }, (_, i) => `<path class="i" stroke="none" d="${stjarna(160 + 58 * Math.sin(i * Math.PI / 6), 85 - 58 * Math.cos(i * Math.PI / 6), 13)}"/>`).join('')}</g>`,
    projektion: '<circle class="v" cx="78" cy="85" r="50"/><path class="l" d="M28 85h100M78 35v100"/><ellipse class="l" cx="78" cy="85" rx="25" ry="50"/><path class="l r" style="--till:translateX(8px)" d="M142 85h22m-9-9l9 9-9 9"/><path class="v" d="M182 40h112v90H182z"/><path class="l" d="M182 85h112M210 40v90M238 40v90M266 40v90"/>'
  };
  const kartbild = k => { const b = STARTBILDER.kartor[k.karta]; return `<path class="kust" d="${b.kust}"/><path class="granser" d="${b.granser}"/>`
    + `<g transform="translate(${k.nal})"><path class="nal r" style="--till:translateY(-9px)" d="M0 0C-4-11-12-15-12-24a12 12 0 0 1 24 0C12-15 4-11 0 0zM0-20a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z"/></g>`; };
  /* Tre fält i skolans färger, med lite olika delning så att korten inte blir likadana */
  const falt = i => {
    const f = [['teal', 'gul', 'rosa'], ['gul', 'rosa'], ['teal', 'gul'], ['rosa', 'gul', 'teal'], ['gul', 'teal'], ['rosa', 'gul']][i % 6], b = 320 / f.length, s = i % 2 ? -26 : 26;
    return `<svg class="falt-ar" viewBox="0 0 320 170" preserveAspectRatio="none" aria-hidden="true">${f.map((n, j) => `<path fill="var(--${n})" d="M${j ? j * b + s : 0} 0H320V170H${j ? j * b - s : 0}z"/>`).join('')}
      <path fill="#fff" fill-opacity=".18" d="M0 0H210L0 120z"/><path fill="#fff" fill-opacity=".12" d="M320 40V170H120z"/></svg>`;
  };
  const hash = (k, typ, karta = k.karta) => `#uppgift=${typ}${karta === 'eu' ? '' : `&karta=${karta}`}`;
  const PIL = '<svg class="pil" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  function kort(k, i, nr) {
    const lank = k.lank || hash(k, k.ova[0][0]);
    return `<article class="tema in" style="--i:${nr}">
      <a class="tema__bild" href="${lank}" tabindex="-1" aria-hidden="true">${falt(i)}<svg class="figur" viewBox="0 0 320 170"${k.karta === 'eu' ? ' preserveAspectRatio="xMaxYMid"' : ''}>${k.bild ? BILD[k.bild] : kartbild(k)}</svg></a>
      <div class="tema__text"><h3>${k.namn}</h3>${k.text ? `<p>${k.text}</p>` : ''}
        <div class="val">${k.lank ? `<a href="${k.lank}">Öppna${PIL}</a>` : k.ova.map(([typ, namn, karta]) => `<a href="${hash(k, typ, karta)}"><span class="pt-dold">${k.namn}: </span>${namn}</a>`).join('')}</div>
      </div></article>`;
  }
  function ritaKort() {
    document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === filter));
    const visas = KORT.filter(k => filter === 'alla' || k.filter === filter);
    $('teman').innerHTML = visas.map((k, nr) => kort(k, KORT.indexOf(k), nr)).join('');
  }

  /* ---------- Den senaste övningen, så att eleven kan fortsätta. Sparas bara i webbläsaren. ---------- */
  const SENAST = 'pt-karta-senast';
  const minns = (hash, titel) => { try { localStorage.setItem(SENAST, JSON.stringify({ hash, titel })); } catch (e) { /* privat läge */ } };
  function ritaFortsatt() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(SENAST)); } catch (e) { /* trasig data */ }
    const finns = !!s && /^#uppgift=/.test(s.hash);
    $('fortsatt').hidden = !finns;
    if (finns) { $('fortsatt').href = s.hash; $('fortsatt-titel').textContent = s.titel; }
  }

  /* ---------- Jordgloben: snurrar fram till en plats och stannar. Går att dra, och ett klick ger en ny plats. ---------- */
  const duk = $('globduk'), RAD = Math.PI / 180, lugn = matchMedia('(prefers-reduced-motion: reduce)');
  let lon = 0, lat = 20, mal = null, bildruta = 0;
  /* Landytan klipps vid globens kant. Varje bit som syns ritas, och där landet försvinner runt kanten följs kanten
     till nästa ställe där landet kommer fram igen. Det stämmer eftersom alla ytor i startbilder.js går motsols. */
  function ritaLand(c, r, y, punkt) {
    const p = [], n = y.length / 2;
    for (let i = 0; i < n; i++) p.push(punkt(y[2 * i], y[2 * i + 1]));
    const linje = (q, forsta) => c[forsta ? 'moveTo' : 'lineTo'](q[0] * r, q[1] * r);
    const gomd = p.findIndex(q => q[2] <= 0);
    if (gomd < 0) { p.forEach((q, i) => linje(q, !i)); return c.closePath(); }
    const kant = (a, b) => {       // där sträckan mellan a och b korsar globens kant
      const t = a[2] / (a[2] - b[2]), x = a[0] + t * (b[0] - a[0]), z = a[1] + t * (b[1] - a[1]), l = Math.hypot(x, z) || 1;
      return [x / l, z / l, 0];
    };
    const bitar = [];
    for (let i = 0, bit = null; i < n; i++) {
      const a = p[(gomd + i) % n], b = p[(gomd + i + 1) % n];
      if (a[2] <= 0 && b[2] > 0) bitar.push(bit = [kant(a, b), b]);
      else if (a[2] > 0) bit.push(b[2] > 0 ? b : kant(a, b));
    }
    const vinkel = q => Math.atan2(q[1], q[0]), kvar = new Set(bitar);
    for (const forsta of bitar) {
      if (!kvar.has(forsta)) continue;
      for (let bit = forsta, start = true; ; start = false) {
        bit.forEach((q, i) => linje(q, start && !i));
        kvar.delete(bit);
        const ut = vinkel(bit[bit.length - 1]), steg = b => ((ut - vinkel(b[0])) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
        const nasta = bitar.reduce((a, b) => (steg(b) < steg(a) ? b : a));
        c.arc(0, 0, r, ut, vinkel(nasta[0]), true);
        if (!kvar.has(nasta)) break;
        bit = nasta;
      }
      c.closePath();
    }
  }
  function ritaGlob() {
    const R = duk.clientWidth / 2, skala = Math.min(2, devicePixelRatio || 1), c = duk.getContext('2d'), stil = getComputedStyle(duk);
    if (!R) return;
    if (duk.width !== Math.round(2 * R * skala)) duk.width = duk.height = Math.round(2 * R * skala);
    const r = R - 3, sinB = Math.sin(lat * RAD), cosB = Math.cos(lat * RAD), farg = n => stil.getPropertyValue(n).trim();
    const punkt = (x, y) => {      // ger läget på skivan, och z < 0 för baksidan
      const a = (x - lon) * RAD, b = y * RAD, cb = Math.cos(b), ca = Math.cos(a);
      return [cb * Math.sin(a), -(cosB * Math.sin(b) - sinB * cb * ca), sinB * Math.sin(b) + cosB * cb * ca];
    };
    c.setTransform(skala, 0, 0, skala, R * skala, R * skala);
    c.clearRect(-R, -R, 2 * R, 2 * R);
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = farg('--glob-hav'); c.fill();
    c.save(); c.clip();
    c.beginPath();
    const linje = (p, forsta) => { if (p[2] > 0) c[forsta ? 'moveTo' : 'lineTo'](p[0] * r, p[1] * r); return p[2] <= 0; };
    for (let l = 0; l < 360; l += 30) for (let b = -90, ny = true; b <= 90; b += 6) ny = linje(punkt(l, b), ny);
    for (let b = -60; b <= 60; b += 30) for (let l = 0, ny = true; l <= 360; l += 6) ny = linje(punkt(l, b), ny);
    c.lineWidth = 1; c.strokeStyle = farg('--glob-nat'); c.stroke();
    c.fillStyle = farg('--glob-land');
    c.beginPath();
    for (const y of STARTBILDER.glob) ritaLand(c, r, y, punkt);
    c.fill();
    c.restore();
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = 3; c.strokeStyle = farg('--glob-land'); c.stroke();
    if (mal) {
      const p = punkt(mal[1], mal[2]);
      if (p[2] > .05) { c.beginPath(); c.arc(p[0] * r, p[1] * r, 7, 0, 7); c.fillStyle = farg('--rosa'); c.fill(); c.lineWidth = 2.5; c.strokeStyle = farg('--glob-hav'); c.stroke(); }
    }
  }
  function snurra() {
    cancelAnimationFrame(bildruta);
    const andra = PLATSER.filter(p => p !== mal); mal = andra[Math.floor(Math.random() * andra.length)];
    const franLon = lon, franLat = lat, tillLat = Math.max(-50, Math.min(40, mal[2] - 18)), tid = 3200;      // platsen ska hamna på den del av globen som syns
    const tillLon = franLon - 360 - ((franLon - mal[1]) % 360 + 360) % 360;
    $('globplats').classList.remove('framme');
    const framme = () => { lon = mal[1]; lat = tillLat; ritaGlob(); $('globplats').textContent = mal[0]; $('globplats').classList.add('framme'); };
    if (lugn.matches) return framme();
    let start;
    const steg = nu => {
      if ($('start').hidden) return;
      start = start ?? nu;
      const x = Math.min(1, (nu - start) / tid), e = 1 - (1 - x) ** 3;
      lon = franLon + (tillLon - franLon) * e; lat = franLat + (tillLat - franLat) * e;
      ritaGlob();
      if (x < 1) bildruta = requestAnimationFrame(steg); else framme();
    };
    bildruta = requestAnimationFrame(steg);
  }
  let drag = null;
  $('glob').addEventListener('pointerdown', e => { drag = { x: e.clientX, lon, langt: false }; $('glob').setPointerCapture(e.pointerId); });
  $('glob').addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5 && !drag.langt) { drag.langt = true; drag.lon = lon; drag.x = e.clientX; cancelAnimationFrame(bildruta); $('globplats').classList.remove('framme'); return; }
    if (drag.langt) { lon = drag.lon - dx * 57 / (duk.clientWidth / 2); ritaGlob(); }
  });
  for (const n of ['pointerup', 'pointercancel']) $('glob').addEventListener(n, () => { drag = drag && drag.langt ? 'nyss' : null; if (drag) setTimeout(() => { drag = null; }); });
  $('glob').addEventListener('click', () => { if (drag !== 'nyss') snurra(); });
  addEventListener('resize', () => { if (!$('start').hidden) ritaGlob(); });
  new MutationObserver(ritaGlob).observe(document.documentElement, { attributeFilter: ['data-theme'] });

  $('filter').innerHTML = Object.entries(FILTER).map(([id, namn]) => `<button type="button" data-filter="${id}">${namn}</button>`).join('');
  $('filter').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.filter; ritaKort(); } });
  const banner = document.querySelector('.pt-banner'), skugga = () => banner.classList.toggle('skrollad', scrollY > 2);
  addEventListener('scroll', skugga, { passive: true }); skugga();

  return { visa() { ritaFortsatt(); ritaKort(); snurra(); }, minns, glom() { try { localStorage.removeItem(SENAST); } catch (e) { /* privat läge */ } } };
})();
