/* Ritar kartan och sköter klick, zoom och panorering.
   const vy = Kartvy(ruta, { typ, urval, klickbara, klick })
     typ        en av typerna i platser.js, t.ex. "lander"
     urval      koder för platserna som ritas, t.ex. ["SE", "NO"]
     klickbara  koder för platserna som går att klicka på, eller utelämnad för alla på kartan
     klick      funktion som får koden för platsen man klickar på
   vy.klass(id, namn, pa)  sätter eller tar bort en klass på en plats
   vy.etikett(id, text)    skriver ett namn vid en plats
   vy.visaSvar(id, sort, text)  färgar platsen en stund: 'ratt' grön, 'fel' röd, 'ej' grå. Med text visas namnet också
   vy.land(id, pa)         markerar landet som en huvudstad ligger i
   vy.synlig(id)           flyttar kartan om platsen är utanför bild */
function svgElement(namn, attribut, foralder) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', namn);
  for (const [k, v] of Object.entries(attribut)) e.setAttribute(k, v);
  if (foralder) foralder.append(e);
  return e;
}

/* Gradnätet med gradtal, eller de tjugofyra tidszonerna. Ritas under platserna. */
function ritaGradnat(svg, typ) {
  if (typ === 'tider') { svgElement('path', { class: 'gradnat', d: KARTA.tidsnat }, svg); svg.querySelector('[data-land="SE"]').classList.add('hemland'); }
  if (typ !== 'koordinater') return;
  svgElement('path', { class: 'gradnat', d: KARTA.gradnat.d }, svg);
  for (const t of KARTA.gradnat.text) svgElement('text', { class: t.glest ? 'gradtal glest' : 'gradtal', x: t.x, y: t.y }, svg).textContent = t.t;
}

/* Ritar hav, länder och sjöar, och ovanpå dem platserna i ids. Används både på skärm och papper.
   lagg(id, element) anropas för allt som hör till en plats. */
function ritaPlatser(svg, typ, ids, lagg) {
  const med = new Set(ids), platser = TYPER[typ].platser.filter(p => med.has(p.id));
  if (arNatur(typ)) svg.classList.add('natur', ...(arNara() ? ['nara'] : []));
  for (const p of platser) if (p.form === 'hav') lagg(p.id, svgElement('path', { class: 'havsyta', d: p.d }, svg));
  svgElement('path', { class: 'ovrigt', d: KARTA.ovriga }, svg);
  for (const r of KARTA.ramar || []) svgElement('rect', { class: 'ram', x: r.x, y: r.y, width: r.w, height: r.h }, svg);   // Alaska och Hawaii
  if (KARTA.ramar) svgElement('text', { class: 'ramtext', x: KARTA.ramar[0].x + 8, y: KARTA.ramar[0].y + 18 }, svg).textContent = 'Alaska och Hawaii: egen skala';
  for (const l of ytorFor(typ)) {
    if (!l.d) continue;
    const yta = svgElement('path', { class: 'land', d: l.d, 'data-land': l.id }, svg);
    if (arLand(typ)) lagg(l.id, yta);
  }
  svgElement('path', { class: 'sjo', d: KARTA.sjoar }, svg);
  if (arGrad(typ)) ritaGradnat(svg, typ);
  for (const p of platser) {
    if (p.form === 'sjo') lagg(p.id, svgElement('path', { class: arNara() ? 'havsyta insjo' : 'havsyta', d: p.d }, svg));
    if (p.form === 'berg') lagg(p.id, svgElement('path', { class: p.oken ? 'bergsyta oken' : 'bergsyta', d: p.d }, svg));
    if (p.form === 'flod') lagg(p.id, svgElement('path', { class: `flod ${p.sort || ''}`, d: p.d }, svg));
    if (p.form === 'risk') lagg(p.id, svgElement('path', { class: 'riskyta ' + p.sort, d: p.d }, svg));
    if (p.form === 'platta') lagg(p.id, svgElement('path', { class: 'plattyta', d: p.d }, svg));
  }
  if (medPlattor(typ) && typ !== 'granser') svgElement('path', { class: 'plattgrans', d: KARTA.plattgranser }, svg);
}

function Kartvy(ruta, { typ, urval, klickbara, klick: valj }) {
  const B = KARTA.bredd, H = KARTA.hojd, MAX = KARTA.kod === 'va' ? 24 : 10;
  const gar = klickbara && new Set(klickbara);
  const klick = id => { if (!gar || gar.has(id)) valj(id); else if (gar.size) visaSvar(id, 'ej'); };
  ruta.replaceChildren();
  const svg = svgElement('svg', { class: 'karta', role: 'group', 'aria-label': 'Karta: ' + KARTA.namn }, ruta);
  ruta.style.setProperty('--kvot', B / H);
  const delar = new Map();          // id -> alla element som hör till platsen
  const punkter = [];               // cirklar som ska vara lika stora oavsett zoom
  const lagg = (id, e) => { e.dataset.id = id; if (!delar.has(id)) delar.set(id, []); delar.get(id).push(e); };

  ritaPlatser(svg, typ, urval, lagg);
  const gradtal = svg.querySelectorAll('.gradtal');
  for (const id of urval) {
    const p = plats(typ, id);
    /* Floder är smala: en osynlig bred linje ovanpå gör dem lätta att träffa */
    if (p.form === 'flod') lagg(id, svgElement('path', { class: 'flodtraff', d: p.d }, svg));
    if (p.form !== 'prick' && !p.liten) continue;
    const c = svgElement('circle', { class: `${p.form === 'prick' ? 'stad' : 'markor'} ${p.sort || ''}`, cx: p.x, cy: p.y }, svg);
    punkter.push({ c, id }); lagg(id, c);
  }

  /* Tangentbord: Tabb flyttar mellan platserna, Enter väljer. Etiketten avslöjar inte svaret. */
  let nr = 0;
  delar.forEach((element, id) => {
    if (gar && !gar.has(id)) return;
    const e = element[element.length - 1];
    e.setAttribute('tabindex', '0'); e.setAttribute('role', 'button');
    e.setAttribute('aria-label', 'Plats ' + (++nr));
    element.forEach(x => x.classList.add('klickbar'));
    e.addEventListener('keydown', h => { if (h.key === 'Enter' || h.key === ' ') { h.preventDefault(); klick(id); } });
  });

  /* ---------- Namnskylt (läget Lär) ---------- */
  let skylt = null;
  const mittpunkt = id => plats(typ, id);
  function placeraSkylt(enhet) {
    const { e, id } = skylt, p = mittpunkt(id), storlek = 17 * enhet;
    e.setAttribute('font-size', storlek); e.setAttribute('stroke-width', 5 * enhet);
    const halva = e.getComputedTextLength() / 2 + 6 * enhet, prick = punkter.some(q => q.id === id), sjo = (arNara() && p.form === 'sjo') || p.grupp === 'Mindre plattor' || typ === 'granser';   // små ytor ska inte döljas av namnet
    e.setAttribute('x', Math.min(Math.max(p.x, v.x + halva), v.x + B / v.zoom - halva));
    e.setAttribute('y', p.y + (prick ? -12 * enhet : sjo ? -22 * enhet : storlek * 0.35));
  }

  function etikett(id, text) {
    clearTimeout(skyltTid);
    if (!skylt) skylt = { e: svgElement('text', { class: 'skylt', 'text-anchor': 'middle' }, svg) };
    skylt.id = id; skylt.e.textContent = text;
    placeraSkylt(enhetPerPixel());
  }

  /* ---------- Svar direkt på kartan ---------- */
  const SVARSTID = 1600;            // samma tid som animationen svarston i karta.css
  let skyltTid = 0;
  /* En färgad kopia läggs ovanpå platsen och tonar bort, så platsens egen färg behöver inte ändras */
  function visaSvar(id, sort, text) {
    svg.querySelectorAll('.svarston').forEach(e => e.remove());
    for (const e of delar.get(id) || []) {
      if (e.matches('.flodtraff')) continue;
      const kopia = svgElement(e.tagName, { class: `${e.classList[0]} svarston svarston--${sort}` });
      for (const a of ['d', 'cx', 'cy', 'r']) if (e.hasAttribute(a)) kopia.setAttribute(a, e.getAttribute(a));
      e.after(kopia);
      setTimeout(() => kopia.remove(), SVARSTID);
    }
    if (skylt) skylt.e.textContent = '';
    if (text) {
      etikett(id, text);
      skyltTid = setTimeout(() => { skylt.e.textContent = ''; }, SVARSTID);
    }
  }
  /* En ring där man klickade, så att det alltid syns att klicket gick fram */
  function ring(p, enhet) {
    const e = svgElement('circle', { class: 'ring', cx: p.x, cy: p.y, r: 28 * enhet }, svg);
    setTimeout(() => e.remove(), 450);
  }
  /* Platsen under fingret eller musknappen markeras redan innan man släpper */
  let tryckt = null;
  function tryck(id) {
    if (tryckt) delar.get(tryckt).forEach(e => e.classList.remove('tryckt'));
    tryckt = id && (!gar || gar.has(id)) ? id : null;
    if (tryckt) delar.get(tryckt).forEach(e => e.classList.add('tryckt'));
  }

  /* ---------- Zoom ---------- */
  let v = { x: 0, y: 0, zoom: 1 };
  const knappar = document.createElement('div');
  knappar.className = 'zoom';
  if (KARTA.ramar) {
    const p = document.createElement('p');
    p.textContent = 'Alaska och Hawaii visas i egen skala.';
    knappar.append(p);
  }
  const knapp = (text, namn, gor) => {
    const k = document.createElement('button');
    k.type = 'button'; k.textContent = text; k.setAttribute('aria-label', namn); k.title = namn;
    k.addEventListener('click', gor); knappar.append(k); return k;
  };
  const mitt = () => ({ x: v.x + B / v.zoom / 2, y: v.y + H / v.zoom / 2 });
  const ut = knapp('−', 'Zooma ut', () => zooma(1 / 1.6, mitt()));
  const inn = knapp('+', 'Zooma in', () => zooma(1.6, mitt()));
  ruta.append(knappar);

  function rita() {
    const b = B / v.zoom, h = H / v.zoom;
    v.x = Math.min(Math.max(v.x, 0), B - b); v.y = Math.min(Math.max(v.y, 0), H - h);
    svg.setAttribute('viewBox', `${v.x} ${v.y} ${b} ${h}`);
    svg.style.touchAction = v.zoom > 1 ? 'none' : 'pan-y';   // sidan går att rulla när kartan inte är inzoomad
    const enhet = enhetPerPixel();
    const px = (svg.clientWidth < 500 ? 4.5 : 6) * (punkter.length > 60 ? 0.7 : 1);
    for (const p of punkter) p.c.setAttribute('r', px * enhet);
    for (const t of gradtal) { t.setAttribute('font-size', (svg.clientWidth < 500 ? 10 : 13) * enhet); t.setAttribute('stroke-width', 4 * enhet); }
    svg.classList.toggle('smal', svg.clientWidth < 500 && v.zoom < 2);
    if (skylt) placeraSkylt(enhet);
    ut.disabled = v.zoom <= 1; inn.disabled = v.zoom >= MAX;
  }
  function enhetPerPixel() { const m = svg.getScreenCTM(); return m && m.a ? 1 / m.a : 1; }
  function tillKarta(x, y) { return new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse()); }
  function zooma(faktor, kring) {
    const ny = Math.min(Math.max(v.zoom * faktor, 1), MAX), f = v.zoom / ny;
    v = { x: kring.x - (kring.x - v.x) * f, y: kring.y - (kring.y - v.y) * f, zoom: ny };
    rita();
  }

  /* ---------- Dra, nyp och klicka ---------- */
  const fingrar = new Map();
  let drog = false, start = null, avstand = 0;
  const tva = () => { const [a, b] = [...fingrar.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  svg.addEventListener('pointerdown', e => {
    if (e.button) return;
    fingrar.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingrar.size === 1) { drog = false; start = { x: e.clientX, y: e.clientY }; tryck(traff(e)); }
    if (fingrar.size === 2) { drog = true; avstand = tva().d; tryck(null); }
  });
  svg.addEventListener('pointermove', e => {
    const f = fingrar.get(e.pointerId);
    if (!f) return;
    const fore = { ...f };
    f.x = e.clientX; f.y = e.clientY;
    if (fingrar.size === 2) {
      const t = tva();
      if (avstand) zooma(t.d / avstand, tillKarta(t.x, t.y));
      avstand = t.d;
    } else if (v.zoom > 1 && (drog || Math.hypot(f.x - start.x, f.y - start.y) > 8)) {
      if (!drog) { drog = true; tryck(null); svg.setPointerCapture(e.pointerId); }
      const enhet = enhetPerPixel();
      v.x -= (f.x - fore.x) * enhet; v.y -= (f.y - fore.y) * enhet;
      rita();
    }
  });
  const slapp = e => { fingrar.delete(e.pointerId); avstand = 0; tryck(null); };
  for (const h of ['pointerup', 'pointercancel', 'pointerleave']) svg.addEventListener(h, slapp);
  svg.addEventListener('wheel', e => {
    if (!e.ctrlKey && v.zoom === 1 && e.deltaY > 0) return;   // låt sidan rulla
    e.preventDefault();
    zooma(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), tillKarta(e.clientX, e.clientY));
  }, { passive: false });

  /* Floder möts och ligger tätt, så den som är närmast klicket räknas */
  const flodlinjer = !arLinje(typ) ? [] : urval.map(id => ({ id,
    delar: plats(typ, id).d.split('M').filter(Boolean).map(del => del.split('L').map(q => q.split(' ').map(Number))) }));
  function narmsteFlod(p, racka) {
    let id = null, bast = racka;
    for (const f of flodlinjer) for (const del of f.delar) for (let i = 1; i < del.length; i++) {
      const [ax, ay] = del[i - 1], dx = del[i][0] - ax, dy = del[i][1] - ay;
      const t = Math.min(1, Math.max(0, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(ax + t * dx - p.x, ay + t * dy - p.y);
      if (d < bast) { bast = d; id = f.id; }
    }
    return id;
  }

  /* Vilken plats ligger under klicket? */
  function traff(e) {
    const p = tillKarta(e.clientX, e.clientY), enhet = enhetPerPixel();
    const yta = e.target.closest('[data-id]');
    /* Prickar är små: ta den närmaste inom räckhåll i stället för att kräva en perfekt träff */
    /* Utanför Europa ligger markörerna tätt intill små länder (Palestina och Jordanien), så där räknas bara träff på själva markören */
    const iAnnatLand = KARTA.kod !== 'eu' && arLand(typ) && yta && yta.matches('.land');
    const racka = iAnnatLand ? 0 : yta && yta.matches('.riskyta') ? 5 : { stader: 24, statshuvudstader: 24, orter: 24, vulkaner: 24, jordbavningar: 24, sarbara: 16, koordinater: 24, tider: 24, hav: 12, sjoar: 12 }[typ] || 8;
    let narmast = null, bast = racka * enhet;
    for (const { c, id } of punkter) {
      const d = Math.hypot(c.cx.baseVal.value - p.x, c.cy.baseVal.value - p.y);
      if (d <= bast) { bast = d; narmast = id; }
    }
    return arLinje(typ) ? narmsteFlod(p, 12 * enhet) : narmast || (yta && yta.dataset.id);
  }
  svg.addEventListener('click', e => {
    if (drog) { drog = false; return; }
    const id = traff(e);
    if (!gar || gar.size) ring(tillKarta(e.clientX, e.clientY), enhetPerPixel());
    if (id) klick(id);
  });

  const vakt = new ResizeObserver(rita);
  vakt.observe(svg);
  rita();
  return {
    klass(id, namn, pa = true) { (delar.get(id) || []).forEach(e => e.classList.toggle(namn, pa)); },
    etikett, visaSvar,
    land(id, pa) { const l = svg.querySelector(`[data-land="${id}"]`); if (l) l.classList.toggle('hemland', pa); },
    synlig(id) {
      const p = mittpunkt(id), b = B / v.zoom, h = H / v.zoom, m = 0.08;
      if (p.x > v.x + b * m && p.x < v.x + b * (1 - m) && p.y > v.y + h * m && p.y < v.y + h * (1 - m)) return;
      v.x = p.x - b / 2; v.y = p.y - h / 2; rita();
    },
    stang() { vakt.disconnect(); }
  };
}
