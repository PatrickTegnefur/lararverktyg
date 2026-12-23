/* Fliken Utskrift: placeringen på en sida, lektionsblad att anteckna på, och klasslista med kryssrutor.
   Lektionsblad och klasslista ritas som SVG där 1 enhet = 1 millimeter på pappret.
   Det som syns på skärmen är därför exakt det som skrivs ut eller sparas som bild. */
const Utskrift = (() => {
  const $ = id => document.getElementById(id);
  const TYP = { placering: 'Placering', lektion: 'Lektionsblad', lista: 'Klasslista' };
  const STANDARD = { typ: 'placering', antal: 4, fyll: 'samma', vand: false, kod: 'S = sen, M = saknar material, B = borta', kolumner: 6, rubriker: '', kommentar: true };
  const BLACK = '#100E28', GRA = '#8A869A';
  let app;
  const S = () => app.S(), U = () => ({ ...STANDARD, ...S().utskrift });
  const text = (x, y, st, t, mer = '') => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${st.toFixed(2)}" fill="${BLACK}" ${mer}>${app.esc(t)}</text>`;
  const linje = (x1, y1, x2, y2, tjock = .25, farg = GRA) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${farg}" stroke-width="${tjock}" fill="none"/>`;
  function passa(namn, bredd, max) { const k = 18 / max, p = Rum.passaNamn(namn, bredd * k); return { rader: p.rader, st: p.st / k }; }   // namnet så stort som får plats, i millimeter

  /* ---------- Lektionsblad ----------
     Bänkarna dras isär och görs djupare än i salen, så att det finns plats att skriva under namnet. */
  function ruta(x, y, w, h, klass, rum, vand) {
    const f = Rum.framat(rum), t = vand ? -1 : 1, plats = S().plats[rum.id + '|' + klass.id] || {}, elev = id => klass.elever.find(e => e.id === id);
    const bank = rum.bankar.map(b => ({ e: elev(plats[b.id]), u: t * ((b.x - f.x) * f.n.y - (b.y - f.y) * f.n.x), v: t * ((b.x - f.x) * f.n.x + (b.y - f.y) * f.n.y), rot: (((Math.round(b.rot - f.rot) + (vand ? 180 : 0)) % 360) + 360) % 360 }));
    const rak = bank.every(b => b.rot % 90 === 0);
    const kant = (b, mer) => {                 // bänkens ytterkanter, utdragen åt stolens håll
      const hw = b.rot % 180 ? 30 : 45, hd = b.rot % 180 ? 45 : 30, r = rak ? b.rot : -1;
      return { x1: b.u - hw - (r === 90 ? mer : 0), x2: b.u + hw + (r === 270 ? mer : 0), y1: b.v - hd - (r === 180 ? mer : 0), y2: b.v + hd + (r === 0 ? mer : 0) };
    };
    const krock = mer => { const k = bank.map(b => kant(b, mer)); return k.some((a, i) => k.some((b, j) => j > i && Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 2 && Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > 2)); };
    let mer = 0; if (rak && !krock(0)) while (mer < 60 && !krock(mer + 15)) mer += 5;   // lite luft blir kvar, så att bänköar syns
    const kanter = bank.map(b => kant(b, mer));
    if (rak) for (const [a, o] of [['x1', 'x2'], ['y1', 'y2']]) {       // breda gångar trycks ihop, så blir rutorna större
      const ord = [...kanter].sort((p, q) => p[a] - q[a]); let slut = ord[0]?.[o], bort = 0;
      for (const k of ord) { const fore = k[a]; bort += Math.max(0, fore - slut - 22); slut = Math.max(slut, k[o]); k[a] -= bort; k[o] -= bort; }
    }
    const B = { x1: Math.min(...kanter.map(k => k.x1)), x2: Math.max(...kanter.map(k => k.x2)), y1: Math.min(...kanter.map(k => k.y1)), y2: Math.max(...kanter.map(k => k.y2)) };
    const utan = klass.elever.filter(e => !bank.some(b => b.e === e)), topp = y + 8 + (vand ? 0 : 5), yta = h - 8 - 5 - 5 - (utan.length ? 4 : 0);
    let sx = Math.min(w / (B.x2 - B.x1), .4), sy = Math.min(yta / (B.y2 - B.y1), .4); if (!rak) sx = sy = Math.min(sx, sy);
    const ox = x + (w - (B.x2 - B.x1) * sx) / 2, X = u => ox + (u - B.x1) * sx, Y = v => topp + (v - B.y1) * sy, slut = Y(B.y2);
    let ut = text(x, y + 4, 4, `${klass.namn}, ${rum.namn}`, 'font-weight="700"') + text(x + w - 34, y + 4, 3.2, 'Datum') + linje(x + w - 23, y + 5, x + w, y + 5, .25, BLACK);
    const ty = vand ? slut + 2 : y + 9, mitt = rak ? x + w / 2 : X(0); ut += `<rect x="${mitt - 16}" y="${ty}" width="32" height="2.6" rx=".6" fill="#fff" stroke="${BLACK}" stroke-width=".25"/>` + text(mitt, ty + 1.35, 1.9, 'Tavla', 'class="mitt"');
    bank.forEach((b, i) => {
      const k = kanter[i], bx = X(k.x1) + .25, by = Y(k.y1) + .25, bw = (k.x2 - k.x1) * sx - .5, bh = (k.y2 - k.y1) * sy - .5, sned = rak ? '' : `transform="rotate(${b.rot} ${X(b.u)} ${Y(b.v)})"`;
      const [rx, ry, rw, rh] = rak ? [bx, by, bw, bh] : [X(b.u) - 45 * sx, Y(b.v) - 30 * sy, 90 * sx, 60 * sy];
      ut += `<rect x="${rx.toFixed(2)}" y="${ry.toFixed(2)}" width="${rw.toFixed(2)}" height="${rh.toFixed(2)}" rx="1" fill="#fff" stroke="${b.e ? BLACK : '#C9C6D3'}" stroke-width=".3" ${sned}/>`;
      if (!b.e) return;
      const { rader, st } = passa(b.e.namn, rw - 1.4, Math.min(3.6, rh / 3)); rader.forEach((r, j) => ut += text(rx + rw / 2, ry + .8 + st * (.55 + j * 1.05), st, r, `class="mitt" font-weight="500" ${sned}`));
    });
    if (utan.length) ut += text(x, y + h - 5.5, 2.6, 'Utan plats: ' + utan.map(e => e.namn).join(', '));
    return ut + text(x, y + h - 1, 2.8, U().kod);
  }
  function lektionsblad() {
    const u = U(), liggande = u.antal === 4, W = liggande ? 297 : 210, H = liggande ? 210 : 297, M = 9, G = 8, kol = liggande ? 2 : 1;
    const w = (W - 2 * M - (kol - 1) * G) / kol, h = (H - 2 * M - G) / 2, nu = S().rum.find(r => r.id === S().rumId), alla = Klasser.alla();
    const har = (k, r) => k.elever.some(e => Object.values(S().plats[r.id + '|' + k.id] || {}).includes(e.id));
    const rutor = u.fyll === 'samma' ? Array(u.antal).fill([alla.find(k => k.id === S().klass), nu]) : alla.map(k => [k, [nu, ...S().rum].find(r => har(k, r))]);
    const med = rutor.filter(([k, r]) => k && r && har(k, r)), sidor = [];
    for (let i = 0; i < med.length; i += u.antal) sidor.push(med.slice(i, i + u.antal).map(([k, r], j) => ruta(M + (j % kol) * (w + G), M + Math.floor(j / kol) * (h + G), w, h, k, r, u.vand)).join('')
      + linje(M, H / 2, W - M, H / 2, .15) + (kol > 1 ? linje(W / 2, M, W / 2, H - M, .15) : ''));
    return { W, H, sidor };
  }

  /* ---------- Klasslista ---------- */
  function klasslista() {
    const u = U(), W = 210, H = 297, M = 12, elever = app.elever(), n = u.kolumner, rubrik = u.rubriker.split(',').map(t => t.trim());
    const namnB = 52, kvar = W - 2 * M - 8 - namnB, kb = n ? Math.min(u.kommentar ? 14 : 24, (kvar - (u.kommentar ? 40 : 0)) / n) : 0, staende = rubrik.slice(0, n).some(t => Rum.passaRad(t, kb - 1.5) < 2.8);
    const hh = staende ? 32 : 9, topp = M + 12, rh = Math.min(8.5, (H - topp - hh - M) / Math.max(1, elever.length)), y0 = topp + hh, slut = y0 + rh * elever.length, x0 = M + 8 + namnB, xk = x0 + n * kb, hoger = u.kommentar ? W - M : xk;
    let ut = text(M, M + 5, 6, app.klassnamn(), 'font-weight="700"') + text(W - M - 40, M + 5, 3.4, 'Datum') + linje(W - M - 28, M + 6, W - M, M + 6, .25, BLACK) + text(M + 8, y0 - 2, 3.2, 'Namn', 'font-weight="500"');
    for (let i = 0; i < n; i++) {
      const t = rubrik[i], cx = x0 + (i + .5) * kb; if (!t) continue;
      ut += staende ? text(cx + 1, y0 - 1.5, Math.min(3.2, Rum.passaRad(t, hh - 3)), t, `transform="rotate(-90 ${cx + 1} ${y0 - 1.5})"`) : text(cx, y0 - 3, Math.min(3.2, Rum.passaRad(t, kb - 1.5)), t, 'class="mitt"');
    }
    if (u.kommentar) ut += text(xk + 2, y0 - 2, 3.2, 'Kommentar', 'font-weight="500"');
    elever.forEach((e, i) => {
      const y = y0 + i * rh, my = y + rh / 2, r = Math.min(4.2, rh - 1.6);
      if (i % 2) ut += `<rect x="${M}" y="${y}" width="${hoger - M}" height="${rh}" fill="#F3F2F6"/>`;
      ut += text(M + 1, my + 1, 2.6, String(i + 1)) + text(M + 8, my + 1.3, Math.min(3.8, Rum.passaRad(e.namn, namnB - 3)), e.namn);
      for (let j = 0; j < n; j++) ut += `<rect x="${(x0 + (j + .5) * kb - r / 2).toFixed(2)}" y="${(my - r / 2).toFixed(2)}" width="${r}" height="${r}" rx=".5" fill="#fff" stroke="${BLACK}" stroke-width=".3"/>`;
      ut += linje(M, y + rh, hoger, y + rh, .15);
    });
    ut += linje(M, y0, hoger, y0, .4, BLACK) + (u.kommentar ? linje(xk, y0, xk, slut, .15) : '');
    return { W, H, sidor: elever.length ? [ut] : [] };
  }

  const ark = () => U().typ === 'lektion' ? lektionsblad() : klasslista();
  const arSal = () => U().typ === 'placering';     // då visas den vanliga salen, ritad av rum.js

  /* ---------- Visa ---------- */
  function rita() {
    const pa = S().flik === 'utskrift', papper = pa && !arSal(); document.documentElement.classList.toggle('utskrift', pa);
    document.documentElement.classList.toggle('papper', papper); if (pa) $('papperstitel').textContent = `${app.klassnamn()}, ${Rum.salnamn()}`;
    $('papper').hidden = !papper; $('sal').closest('.salrad').hidden = papper;
    if (!papper) return $('sidformat').textContent = '';
    const a = ark(); $('sidformat').textContent = `@page { size: A4 ${a.W > a.H ? 'landscape' : 'portrait'}; margin: 0; }`;
    $('papper').innerHTML = a.sidor.map(s => `<svg class="ark" viewBox="0 0 ${a.W} ${a.H}" style="--w:${a.W}mm;--h:${a.H}mm;aspect-ratio:${a.W}/${a.H}"><rect width="${a.W}" height="${a.H}" fill="#fff"/>${s}</svg>`).join('') || '<p>Det finns ingen placering att skriva ut än. Gör en under Placering först.</p>';
  }
  function panel(p) {
    const u = U(), esc = app.esc, val = (v, t, nu) => `<option value="${v}" ${String(v) === String(nu) ? 'selected' : ''}>${t}</option>`, tomt = arSal() ? !$('sal').querySelector('.grepp:not(.tom)') && !Rum.harPlacering() : !ark().sidor.length;
    const falt = (id, etikett, inne) => `<div class="utfalt"><label class="pt-etikett" for="u-${id}">${etikett}</label>${inne}</div>`;
    const kryss = (id, t) => `<label class="kryss"><input type="checkbox" data-u="${id}" ${u[id] ? 'checked' : ''}> ${t}</label>`;
    p.innerHTML = `<h2>Skriv ut</h2><div class="pt-pillar utval" role="group" aria-label="Vad ska skrivas ut">${Object.entries(TYP).map(([v, t]) => `<button class="pt-pill" type="button" data-typ="${v}" aria-pressed="${v === u.typ}">${t}</button>`).join('')}</div>`
      + (u.typ === 'placering' ? `<p class="pt-muted">Hela salen på ett liggande A4, utan regler och frånvaro.</p><label class="kryss"><input type="checkbox" id="u-salvand" ${S().vand ? 'checked' : ''}> Sedd från katedern</label>` : '')
      + (u.typ === 'lektion' ? `<p class="pt-muted">Plats att anteckna på varje bänk under lektionen.</p>${falt('antal', 'Placeringar per A4', `<select class="falt" id="u-antal" data-u="antal">${val(2, '2, större rutor', u.antal)}${val(4, '4, mindre rutor', u.antal)}</select>`)}
        ${falt('fyll', 'Innehåll', `<select class="falt" id="u-fyll" data-u="fyll">${val('samma', 'Samma klass, flera lektioner', u.fyll)}${val('alla', 'En ruta för varje klass', u.fyll)}</select>`)}${falt('kod', 'Förklaring längst ner', `<input class="falt" id="u-kod" data-u="kod" maxlength="90" value="${esc(u.kod)}">`)}${kryss('vand', 'Sedd från katedern')}` : '')
      + (u.typ === 'lista' ? `${falt('kolumner', 'Antal kryssrutor', `<select class="falt" id="u-kolumner" data-u="kolumner">${Array.from({ length: 13 }, (_, i) => val(i, i, u.kolumner)).join('')}</select>`)}${falt('rubriker', 'Rubriker, med komma emellan', `<input class="falt" id="u-rubriker" data-u="rubriker" maxlength="300" placeholder="Läxa v. 3, Bok" value="${esc(u.rubriker)}">`)}<p class="pt-muted">Lämna tomt för att skriva för hand.</p>${kryss('kommentar', 'Plats för kommentarer')}` : '')
      + `<button class="pt-knapp hel" type="button" data-gor="skriv" style="margin-top:16px" ${tomt ? 'disabled' : ''}>Skriv ut</button>
        <div class="bildval"><button class="pt-knapp pt-knapp--sekundar" type="button" data-gor="png" ${tomt ? 'disabled' : ''}>Spara PNG</button><button class="pt-knapp pt-knapp--sekundar" type="button" data-gor="jpeg" ${tomt ? 'disabled' : ''}>Spara JPEG</button></div>
        <p class="pt-muted" id="u-svar" role="status">Utskrifter och bilder innehåller elevnamn. Förvara dem säkert.</p>`;
  }

  /* ---------- Spara som bild ----------
     Går igenom SVG-ritningen och målar av varje form på en canvas. Inget hämtas utifrån, så sidans spärr behöver inte ändras. */
  function mala(svg, bredd, rubrik) {
    const v = svg.viewBox.baseVal, k = bredd / v.width, topp = rubrik ? Math.round(bredd * .055) : 0, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = bredd; c.height = Math.round(v.height * k) + topp; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (rubrik) { x.fillStyle = BLACK; x.font = `700 ${Math.round(topp * .6)}px Montserrat, sans-serif`; x.textBaseline = 'middle'; x.fillText(rubrik, topp * .6, topp * .65); }
    const rot = svg.getScreenCTM().inverse(), golv = svg.querySelector('pattern');
    svg.querySelectorAll('rect, circle, ellipse, path, text').forEach(el => {
      if (el.closest('defs')) return;
      const s = getComputedStyle(el), m = rot.multiply(el.getScreenCTM()), a = n => el[n].baseVal.value; if (s.display === 'none') return;
      x.setTransform(1, 0, 0, 1, 0, topp); x.scale(k, k); x.translate(-v.x, -v.y); x.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      x.globalAlpha = 1; for (let p = el; p !== svg; p = p.parentNode) x.globalAlpha *= +getComputedStyle(p).opacity;
      if (el.localName === 'text') {
        x.fillStyle = s.fill; x.font = `${s.fontWeight} ${parseFloat(s.fontSize)}px ${s.fontFamily}`; x.textAlign = { middle: 'center', end: 'right' }[s.textAnchor] || 'left'; x.textBaseline = s.dominantBaseline === 'central' ? 'middle' : 'alphabetic';
        return x.fillText(el.textContent, el.x.baseVal[0]?.value || 0, el.y.baseVal[0]?.value || 0);
      }
      const p = new Path2D(el.localName === 'path' ? el.getAttribute('d') : undefined);
      if (el.localName === 'rect') p.roundRect(a('x'), a('y'), a('width'), a('height'), a('rx'));
      if (el.localName === 'circle') p.arc(a('cx'), a('cy'), a('r'), 0, 7);
      if (el.localName === 'ellipse') p.ellipse(a('cx'), a('cy'), a('rx'), a('ry'), 0, 0, 7);
      if (s.fill.startsWith('url')) {          // golvet: färgen först, sedan plankorna inuti väggarna
        const [platta, streck] = golv.children; x.fillStyle = platta.getAttribute('fill'); x.fill(p);
        if (streck) { x.save(); x.clip(p); x.strokeStyle = streck.getAttribute('stroke'); x.lineWidth = 1.5; const b = el.getBBox(), d = new Path2D(streck.getAttribute('d')); for (let gx = Math.floor(b.x / 160) * 160; gx < b.x + b.width; gx += 160) for (let gy = Math.floor(b.y / 40) * 40; gy < b.y + b.height; gy += 40) { x.save(); x.translate(gx, gy); x.stroke(d); x.restore(); } x.restore(); }
      } else if (s.fill !== 'none') { x.fillStyle = s.fill; x.fill(p); }
      if (s.stroke !== 'none') { x.strokeStyle = s.stroke; x.lineWidth = parseFloat(s.strokeWidth); x.lineCap = s.strokeLinecap; x.lineJoin = s.strokeLinejoin; x.setLineDash(s.strokeDasharray === 'none' ? [] : s.strokeDasharray.split(',').map(parseFloat)); x.stroke(p); x.setLineDash([]); }
    });
    return c;
  }
  async function sparaBild(typ) {
    const namn = { placering: 'placering', lektion: 'lektionsblad', lista: 'klasslista' }[U().typ], blad = arSal() ? [$('sal')] : [...$('papper').querySelectorAll('.ark')];
    await document.fonts.load('700 20px Montserrat');
    for (const [i, svg] of blad.entries()) {
      const c = mala(svg, arSal() ? 2400 : Math.round(svg.viewBox.baseVal.width * 10), arSal() ? `${app.klassnamn()}, ${Rum.salnamn()}` : '');
      const blob = await new Promise(r => c.toBlob(r, 'image/' + typ, .92));
      Klasser.sparaFil(blob, Klasser.filnamn(`${namn}-${app.klassnamn()}${blad.length > 1 ? '-' + (i + 1) : ''}`, typ === 'jpeg' ? 'jpg' : 'png'));
    }
    $('u-svar').textContent = 'Bilden hamnar bland dina hämtade filer. Den innehåller elevnamn, så förvara den säkert.';
  }

  function start(a) {
    app = a; const p = $('panel'), satt = nytt => { S().utskrift = { ...U(), ...nytt }; app.rita(); };
    p.addEventListener('click', e => { const t = e.target.closest('[data-typ]')?.dataset.typ, g = e.target.closest('[data-gor]')?.dataset.gor; if (t) satt({ typ: t }); if (g === 'skriv') window.print(); else if (g) sparaBild(g); });
    p.addEventListener('change', e => {
      if (e.target.id === 'u-salvand') { S().vand = e.target.checked; return app.rita(); }
      const f = e.target.dataset.u; if (!f || S().flik !== 'utskrift') return;
      satt({ [f]: e.target.type === 'checkbox' ? e.target.checked : ['antal', 'kolumner'].includes(f) ? +e.target.value : e.target.value }); p.querySelector(`[data-u="${f}"]`)?.focus();
    });
  }
  return { start, rita, panel, oppna: () => { S().utskrift = { ...U(), typ: 'placering' }; } };
})();
