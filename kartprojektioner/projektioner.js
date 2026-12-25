/* Övningen om kartprojektioner. Världen finns i varlden.js som longitud och latitud i grader.
   Allt räknas om här, så att kartan kan glida från en projektion till en annan. */
(() => {
  const $ = id => document.getElementById(id), RAD = Math.PI / 180;
  const BREDD = 1000, EKVATOR = 469;                   // ekvatorns höjd på Mercatorkartan
  const lugn = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tal = (n, siffror) => Number(n.toPrecision(siffror || 2)).toLocaleString('sv-SE');
  const yta = km2 => km2 < 1e6 ? `${tal(km2)} km²` : `${tal(km2 / 1e6)} miljoner km²`;

  /* ---------- Projektionerna. De ger [x, y] på en karta som är 1000 bred. ---------- */
  function mercator(lon, lat) {
    lat = Math.max(-85, Math.min(85, lat));
    return [500 + lon / 360 * BREDD, EKVATOR - Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) * BREDD / (2 * Math.PI)];
  }
  const [A, B, C, D] = [1.340264, -0.081106, 0.000893, 0.003796], HALV = 2 * Math.sqrt(3) * Math.PI / (3 * A);
  function equalEarth(lon, lat) {
    const t = Math.asin(Math.sqrt(3) / 2 * Math.sin(lat * RAD)), t2 = t * t, t6 = t2 ** 3, skala = 500 / HALV;
    const x = 2 * Math.sqrt(3) * lon * RAD * Math.cos(t) / (3 * (9 * D * t6 * t2 + 7 * C * t6 + 3 * B * t2 + A));
    return [500 + x * skala, 372 - t * (A + B * t2 + t6 * (C + D * t2)) * skala];
  }

  const NS = 'http://www.w3.org/2000/svg';
  function bana(svg, klass, d) {
    const e = document.createElementNS(NS, 'path');
    e.setAttribute('class', klass); if (d) e.setAttribute('d', d);
    svg.append(e); return e;
  }
  /* Punkter [x, y, x, y …] till en SVG-bana */
  function tillBana(p, stang = true) {
    let s = 'M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    for (let i = 2; i < p.length; i += 2) s += 'L' + p[i].toFixed(1) + ' ' + p[i + 1].toFixed(1);
    return stang ? s + 'Z' : s;
  }
  const projicera = (ring, f) => { const ut = []; for (let i = 0; i < ring.length; i += 2) ut.push(...f(ring[i], ring[i + 1])); return ut; };
  const mjukt = t => t * t * (3 - 2 * t);
  /* Kör rita(0 till 1). Returnerar en funktion som avbryter. */
  function animera(tid, rita) {
    if (lugn) { rita(1); return () => {}; }
    let id, start;
    const steg = nu => { start ??= nu; const t = Math.min(1, (nu - start) / tid); rita(mjukt(t)); if (t < 1) id = requestAnimationFrame(steg); };
    id = requestAnimationFrame(steg);
    return () => cancelAnimationFrame(id);
  }

  /* ---------- Gradnät och cirklar ---------- */
  const stracka = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)).flat();
  const meridian = lon => stracka(36, t => [lon, -90 + 180 * t]), parallell = lat => stracka(36, t => [-180 + 360 * t, lat]);
  const NAT = [];
  for (let lon = -150; lon <= 150; lon += 30) NAT.push(meridian(lon));
  for (const lat of [-60, -30, 30, 60]) NAT.push(parallell(lat));
  const KANT = [...stracka(36, t => [-180, -90 + 180 * t]), ...stracka(36, t => [180, 90 - 180 * t])];

  /* Punkten på avståndet c och i riktningen b från (lon, lat). Longituden vrids inte runt datumlinjen. */
  function flytta(lon, lat, c, b) {
    const f = lat * RAD, sinLat = Math.sin(f) * Math.cos(c) + Math.cos(f) * Math.sin(c) * Math.cos(b);
    return [lon + Math.atan2(Math.sin(b) * Math.sin(c) * Math.cos(f), Math.cos(c) - Math.sin(f) * sinLat) / RAD, Math.asin(Math.max(-1, Math.min(1, sinLat))) / RAD];
  }
  const CIRKLAR = [];
  for (const lat of [-60, -30, 0, 30, 60]) for (let lon = -150; lon <= 150; lon += 60)
    CIRKLAR.push(stracka(40, t => flytta(lon, lat, 600 / 6371, 2 * Math.PI * t)));

  /* ---------- 1. Växla projektion ---------- */
  const OM = [
    'På Mercators karta ser Grönland nästan lika stort ut som Afrika.',
    `På Equal Earth har alla länder rätt storlek. Afrika är ${tal(VARLDEN.lander.AFR.yta / VARLDEN.lander.GRL.yta)} gånger större än Grönland.`
  ];
  const lager = [['hav', [KANT]], ['nat', NAT, true], ['land', VARLDEN.ytor], ['afrika', VARLDEN.lander.AFR.ringar], ['gronland', VARLDEN.lander.GRL.ringar],
    ['ekvator', [parallell(0)], true], ['cirkel', CIRKLAR]].map(([klass, ringar, oppen]) => ({
    e: bana($('varld'), klass), oppen, former: ringar.map(r => [projicera(r, mercator), projicera(r, equalEarth)]) }));
  let lage = 0, avbryt = () => {};
  function ritaVarld(t) {
    lage = t;
    for (const l of lager) if (!l.e.hasAttribute('display'))
      l.e.setAttribute('d', l.former.map(([a, b]) => tillBana(a.map((v, i) => v + (b[i] - v) * t), !l.oppen)).join(''));
  }
  function valjProjektion(nr) {
    document.querySelectorAll('[data-projektion]').forEach(k => k.setAttribute('aria-pressed', +k.dataset.projektion === nr));
    $('om-projektion').textContent = OM[nr];
    avbryt();
    const fran = lage;
    avbryt = animera(1100, t => ritaVarld(fran + (nr - fran) * t));
  }
  document.querySelectorAll('[data-projektion]').forEach(k => k.addEventListener('click', () => valjProjektion(+k.dataset.projektion)));
  const cirkel = lager[lager.length - 1].e;
  function visaCirklar() { $('cirklar').checked ? cirkel.removeAttribute('display') : cirkel.setAttribute('display', 'none'); ritaVarld(lage); }
  $('cirklar').addEventListener('change', visaCirklar);
  $('om-projektion').textContent = OM[0];
  visaCirklar();

  /* ---------- Länder som avstånd och riktning från sin mitt ----------
     Då kan de läggas var som helst på jordklotet utan att ändra form eller verklig storlek. */
  function gorLand(kod) {
    const { namn, yta, ringar } = VARLDEN.lander[kod];
    const lon = ringar.flatMap(r => r.filter((_, i) => i % 2 === 0)), lat = ringar.flatMap(r => r.filter((_, i) => i % 2));
    const mitt = [(Math.min(...lon) + Math.max(...lon)) / 2, (Math.min(...lat) + Math.max(...lat)) / 2], f0 = mitt[1] * RAD;
    let langst = 0;
    const polara = ringar.map(r => {
      const ut = [];
      for (let i = 0; i < r.length; i += 2) {
        const f = r[i + 1] * RAD, d = (r[i] - mitt[0]) * RAD;
        const c = Math.acos(Math.max(-1, Math.min(1, Math.sin(f0) * Math.sin(f) + Math.cos(f0) * Math.cos(f) * Math.cos(d))));
        ut.push(c, Math.atan2(Math.sin(d) * Math.cos(f), Math.cos(f0) * Math.sin(f) - Math.sin(f0) * Math.cos(f) * Math.cos(d)));
        langst = Math.max(langst, c / RAD);
      }
      return ut;
    });
    return { kod, namn, yta, ringar, mitt, polara, langst };
  }
  const area = p => { let s = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) s += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(s / 2); };
  const paMercator = (land, lon, lat) => land.polara.map(r => projicera(r, (c, b) => mercator(...flytta(lon, lat, c, b))));
  /* Så många gånger för stort ritas landet, jämfört med skalan vid ekvatorn */
  const forstoring = (land, former) => former.reduce((s, p) => s + area(p), 0) / (land.yta * (BREDD / (2 * Math.PI * 6371)) ** 2);

  /* ---------- 2. Dra ett land ---------- */
  const karta = $('dra');
  bana(karta, 'hav karthopp', `M0 0H${BREDD}V745H0Z`);
  bana(karta, 'nat', NAT.map(r => tillBana(projicera(r, mercator), false)).join(''));
  bana(karta, 'land karthopp', VARLDEN.ytor.map(r => tillBana(projicera(r, mercator))).join(''));
  bana(karta, 'ekvator', tillBana(projicera(parallell(0), mercator), false));
  const hemma = bana(karta, 'hemma'), dras = bana(karta, 'dras');
  dras.setAttribute('tabindex', '0'); dras.setAttribute('role', 'button');
  let land, plats, stopp = () => {};
  function lagg(lon, lat) {
    const norr = Math.max(land.mitt[1], 82 - land.langst), soder = Math.min(land.mitt[1], land.langst - 72, 0);
    plats = [Math.max(-180, Math.min(180, lon)), Math.max(soder, Math.min(norr, lat))];
    const former = paMercator(land, ...plats), f = forstoring(land, former);
    dras.setAttribute('d', former.map(p => tillBana(p)).join(''));
    $('om-land').textContent = `${land.namn} är ${yta(land.yta)} i verkligheten. ` + (f < 1.15 ? 'Här ritas landet i nästan rätt storlek.' : `Här ritas landet ${tal(f)} gånger för stort jämfört med länder vid ekvatorn.`);
  }
  function glid(lon, lat) { stopp(); const [a, b] = plats; stopp = animera(700, t => lagg(a + (lon - a) * t, b + (lat - b) * t)); }
  function valjLand(kod) {
    stopp(); land = gorLand(kod);
    document.querySelectorAll('[data-land]').forEach(k => k.setAttribute('aria-pressed', k.dataset.land === kod));
    hemma.setAttribute('d', paMercator(land, ...land.mitt).map(p => tillBana(p)).join(''));
    dras.setAttribute('aria-label', `${land.namn}. Flytta med piltangenterna.`);
    lagg(...land.mitt);
  }
  for (const kod of ['GRL', 'SWE', 'RUS', 'CAN', 'ISL', 'CHN', 'IND', 'COD', 'BRA', 'MDG', 'AUS']) {
    const k = document.createElement('button');
    k.type = 'button'; k.className = 'pt-pill'; k.dataset.land = kod; k.textContent = VARLDEN.lander[kod].namn;
    k.addEventListener('click', () => valjLand(kod));
    $('lander').append(k);
  }
  const vidPekare = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(karta.getScreenCTM().inverse()); return [p.x, p.y]; };
  const lonlat = (x, y) => [(x - 500) / BREDD * 360, (2 * Math.atan(Math.exp((EKVATOR - y) * 2 * Math.PI / BREDD)) - Math.PI / 2) / RAD];
  let grepp = null;
  dras.addEventListener('pointerdown', e => {
    stopp();
    const [x, y] = vidPekare(e), [mx, my] = mercator(...plats);
    grepp = [x - mx, y - my]; dras.setPointerCapture(e.pointerId); dras.classList.add('greppad');
  });
  dras.addEventListener('pointermove', e => { if (grepp) { const [x, y] = vidPekare(e); lagg(...lonlat(x - grepp[0], y - grepp[1])); } });
  for (const h of ['pointerup', 'pointercancel']) dras.addEventListener(h, () => { grepp = null; dras.classList.remove('greppad'); });
  karta.addEventListener('click', e => { if (e.target.matches('.karthopp')) glid(...lonlat(...vidPekare(e))); });
  dras.addEventListener('keydown', e => {
    const steg = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[e.key];
    if (steg) { e.preventDefault(); stopp(); lagg(plats[0] + steg[0], plats[1] + steg[1]); }
  });
  $('till-ekvatorn').addEventListener('click', () => glid(plats[0], 0));
  $('hem').addEventListener('click', () => glid(...land.mitt));
  valjLand('GRL');

  /* ---------- 3. Vilket är störst? ---------- */
  const LURIGA = [['GRL', 'COD'], ['GRL', 'DZA'], ['SWE', 'CMR'], ['SWE', 'MDG'], ['GBR', 'MDG'], ['ISL', 'CUB'], ['RUS', 'AFR'], ['KAZ', 'IND'], ['NOR', 'CMR'], ['MNG', 'IRN']];
  const RAKA = [['CAN', 'BRA'], ['GRL', 'SAU'], ['RUS', 'CHN'], ['GRL', 'MEX'], ['CAN', 'AUS'], ['FIN', 'GBR']];     // här stämmer det som kartan visar
  const ANTAL = 8;
  const blanda = l => l.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  let fragor = [], nr = 0, ratt = 0;

  const bredast = former => { const x = former.flatMap(p => p.filter((_, i) => i % 2 === 0)), y = former.flatMap(p => p.filter((_, i) => i % 2));
    return { x: (Math.min(...x) + Math.max(...x)) / 2, y: (Math.min(...y) + Math.max(...y)) / 2, m: Math.max(Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)) }; };
  /* Båda formerna centreras och får samma skala, så att de går att jämföra */
  function passaIn(tva) {
    const matt = tva.map(bredast), s = 190 / Math.max(...matt.map(q => q.m));
    return tva.map((former, i) => former.map(p => p.map((v, j) => 100 + (v - (j % 2 ? matt[i].y : matt[i].x)) * s)));
  }
  const ytriktig = l => l.polara.map(r => projicera(r, (c, b) => [2 * Math.sin(c / 2) * Math.sin(b), -2 * Math.sin(c / 2) * Math.cos(b)]));

  function fraga() {
    const tva = blanda(fragor[nr]).map(gorLand), forst = passaIn(tva.map(l => paMercator(l, ...l.mitt)));
    $('raknare').textContent = `${nr + 1} av ${ANTAL}`;
    $('quizfraga').textContent = 'Så här ser de ut på Mercators karta. Tryck på det du tror är störst i verkligheten.';
    $('svar').textContent = ''; $('svar').className = 'pt-feedback'; $('nasta').hidden = true;
    const kort = tva.map((l, i) => {
      const k = document.createElement('button'), svg = document.createElementNS(NS, 'svg'), namn = document.createElement('span'), info = document.createElement('small');
      k.type = 'button'; k.className = 'kandidat'; svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('aria-hidden', 'true');
      const e = bana(svg, 'form', forst[i].map(p => tillBana(p)).join(''));
      namn.textContent = l.namn; k.append(svg, namn, info);
      k.addEventListener('click', () => svara(i));
      return { k, e, info };
    });
    $('par').replaceChildren(...kort.map(q => q.k));
    function svara(vald) {
      const storst = tva[0].yta > tva[1].yta ? 0 : 1, minst = 1 - storst, riktigt = passaIn(tva.map(ytriktig));
      const stor = tva[storst], liten = tva[minst], pa = l => forstoring(l, paMercator(l, ...l.mitt)) * l.yta;
      const pass = vald === storst, sken = pa(liten) / pa(stor), kvot = stor.yta / liten.yta;
      if (pass) ratt++;
      kort.forEach((q, i) => { q.k.disabled = true; q.info.textContent = yta(tva[i].yta); });
      kort[storst].k.classList.add('ratt'); if (!pass) kort[vald].k.classList.add('fel');
      $('quizfraga').textContent = 'Nu visas de i rätt storlek jämfört med varandra.';
      $('svar').classList.add(pass ? 'ar-ratt' : 'ar-fel');
      $('svar').textContent = (pass ? 'Rätt! ' : 'Nej, inte den här gången. ') +
        (kvot < 1.15 ? `${stor.namn} är lite större än ${liten.namn}.` : `${stor.namn} är ${tal(kvot)} gånger så stort som ${liten.namn}.`) +
        (sken > 1.15 ? ` På Mercators karta ser ${liten.namn} ut att vara ${tal(sken)} gånger så stort som ${stor.namn}.` : '');
      animera(1100, t => kort.forEach((q, i) => q.e.setAttribute('d', forst[i].map((p, r) => tillBana(p.map((v, j) => v + (riktigt[i][r][j] - v) * t))).join(''))));
      $('nasta').hidden = false; $('nasta').textContent = nr + 1 < ANTAL ? 'Nästa' : 'Visa resultatet';
    }
  }
  function borja() { fragor = blanda([...blanda(LURIGA).slice(0, 5), ...blanda(RAKA).slice(0, 3)]); nr = ratt = 0; fraga(); }
  $('nasta').addEventListener('click', () => {
    if (nr >= ANTAL) return borja();
    if (++nr < ANTAL) return fraga();
    $('par').replaceChildren(); $('raknare').textContent = '';
    $('quizfraga').textContent = `Du hade ${ratt} av ${ANTAL} rätt.`;
    $('svar').className = 'pt-feedback';
    $('svar').textContent = 'Länder långt från ekvatorn ser större ut än de är på Mercators karta. Tänk på det nästa gång du ser en världskarta.';
    $('nasta').textContent = 'Börja om';
  });
  borja();
})();
