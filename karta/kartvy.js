/* Gemensamt för hela verktyget, och kartan själv.
   Ritar kartan och sköter klick, zoom och panorering.
   const vy = Kartvy(ruta, { typ, urval, klick })
     typ    "lander" eller "stader"
     urval  koder för platserna som ingår, t.ex. ["SE", "NO"]
     klick  funktion som får koden för platsen man klickar på
   vy.klass(id, namn, pa)  sätter eller tar bort en klass på en plats
   vy.etikett(id, text)    skriver ett namn vid en plats
   vy.synlig(id)           flyttar kartan om platsen är utanför bild */
const $ = id => document.getElementById(id);
const STANDARDTITEL = { lander: 'Länder i Europa', stader: 'Huvudstäder i Europa' };
const LANDER = new Map(EUROPA.lander.map(l => [l.id, l]));

/* Vatikanstaten har ingen egen huvudstad att pricka ut */
const finnsSom = (typ, l) => typ === 'lander' || l.stad;
const namnPa = (typ, id) => typ === 'lander' ? LANDER.get(id).namn : LANDER.get(id).stad;
const arSmastat = id => LANDER.get(id).grupp === 'Småstater';

const mojliga = typ => EUROPA.lander.filter(l => finnsSom(typ, l)).map(l => l.id);
const forval = typ => mojliga(typ).filter(id => !arSmastat(id));

function svgElement(namn, attribut, foralder) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', namn);
  for (const [k, v] of Object.entries(attribut)) e.setAttribute(k, v);
  if (foralder) foralder.append(e);
  return e;
}

function ritaGrund(svg) {
  svgElement('path', { class: 'ovrigt', d: EUROPA.ovriga }, svg);
  const ytor = new Map();
  for (const l of EUROPA.lander) if (l.d) ytor.set(l.id, svgElement('path', { class: 'land', d: l.d }, svg));
  svgElement('path', { class: 'sjo', d: EUROPA.sjoar }, svg);
  return ytor;
}

function Kartvy(ruta, { typ, urval, klick }) {
  const B = EUROPA.bredd, H = EUROPA.hojd, MAX = 8;
  ruta.replaceChildren();
  const svg = svgElement('svg', { class: 'karta', role: 'group', 'aria-label': 'Karta över Europa' }, ruta);
  const delar = new Map();          // id -> alla element som hör till platsen
  const punkter = [];               // cirklar som ska vara lika stora oavsett zoom
  const lagg = (id, e) => { if (!delar.has(id)) delar.set(id, []); delar.get(id).push(e); };

  const ytor = ritaGrund(svg);
  if (typ === 'lander') {
    ytor.forEach((yta, id) => { yta.dataset.id = id; lagg(id, yta); });
    for (const id of urval.filter(arSmastat)) {
      const l = LANDER.get(id);
      const c = svgElement('circle', { class: 'markor', cx: l.x, cy: l.y, 'data-id': id }, svg);
      punkter.push({ c, id }); lagg(id, c);
    }
  } else {
    for (const id of urval) {
      const l = LANDER.get(id);
      const c = svgElement('circle', { class: 'stad', cx: l.sx, cy: l.sy, 'data-id': id }, svg);
      punkter.push({ c, id }); lagg(id, c);
    }
  }

  /* Tangentbord: Tabb flyttar mellan platserna, Enter väljer. Etiketten avslöjar inte svaret. */
  let nr = 0;
  delar.forEach((element, id) => {
    const e = element[element.length - 1];
    e.setAttribute('tabindex', '0'); e.setAttribute('role', 'button');
    e.setAttribute('aria-label', 'Plats ' + (++nr));
    element.forEach(x => x.classList.add('klickbar'));
    e.addEventListener('keydown', h => { if (h.key === 'Enter' || h.key === ' ') { h.preventDefault(); klick(id); } });
  });

  /* ---------- Namnskylt (läget Lär) ---------- */
  let skylt = null;
  const mittpunkt = id => { const l = LANDER.get(id); return typ === 'lander' ? { x: l.x, y: l.y } : { x: l.sx, y: l.sy }; };
  function placeraSkylt(enhet) {
    const { e, id } = skylt, p = mittpunkt(id), storlek = 17 * enhet;
    e.setAttribute('font-size', storlek); e.setAttribute('stroke-width', 5 * enhet);
    const halva = e.getComputedTextLength() / 2 + 6 * enhet, prick = punkter.some(q => q.id === id);
    e.setAttribute('x', Math.min(Math.max(p.x, v.x + halva), v.x + B / v.zoom - halva));
    e.setAttribute('y', p.y + (prick ? -12 * enhet : storlek * 0.35));
  }

  /* ---------- Zoom ---------- */
  let v = { x: 0, y: 0, zoom: 1 };
  const knappar = document.createElement('div');
  knappar.className = 'zoom';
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
    const px = svg.clientWidth < 500 ? 4.5 : 6;
    for (const p of punkter) p.c.setAttribute('r', px * enhet);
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
    if (fingrar.size === 1) { drog = false; start = { x: e.clientX, y: e.clientY }; }
    if (fingrar.size === 2) { drog = true; avstand = tva().d; }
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
      if (!drog) { drog = true; svg.setPointerCapture(e.pointerId); }
      const enhet = enhetPerPixel();
      v.x -= (f.x - fore.x) * enhet; v.y -= (f.y - fore.y) * enhet;
      rita();
    }
  });
  const slapp = e => { fingrar.delete(e.pointerId); avstand = 0; };
  for (const h of ['pointerup', 'pointercancel', 'pointerleave']) svg.addEventListener(h, slapp);
  svg.addEventListener('wheel', e => {
    if (!e.ctrlKey && v.zoom === 1 && e.deltaY > 0) return;   // låt sidan rulla
    e.preventDefault();
    zooma(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), tillKarta(e.clientX, e.clientY));
  }, { passive: false });

  svg.addEventListener('click', e => {
    if (drog) { drog = false; return; }
    const p = tillKarta(e.clientX, e.clientY), enhet = enhetPerPixel();
    /* Prickar är små: ta den närmaste inom räckhåll i stället för att kräva en perfekt träff */
    const racka = (typ === 'lander' ? 8 : 24) * enhet;
    let narmast = null, bast = racka;
    for (const { c, id } of punkter) {
      const d = Math.hypot(c.cx.baseVal.value - p.x, c.cy.baseVal.value - p.y);
      if (d <= bast) { bast = d; narmast = id; }
    }
    const yta = typ === 'lander' && e.target.closest('[data-id]');
    const id = narmast || (yta && yta.dataset.id);
    if (id) klick(id);
  });

  const vakt = new ResizeObserver(rita);
  vakt.observe(svg);
  rita();
  return {
    klass(id, namn, pa = true) { (delar.get(id) || []).forEach(e => e.classList.toggle(namn, pa)); },
    etikett(id, text) {
      if (!skylt) skylt = { e: svgElement('text', { class: 'skylt', 'text-anchor': 'middle' }, svg) };
      skylt.id = id; skylt.e.textContent = text;
      placeraSkylt(enhetPerPixel());
    },
    synlig(id) {
      const p = mittpunkt(id), b = B / v.zoom, h = H / v.zoom, m = 0.08;
      if (p.x > v.x + b * m && p.x < v.x + b * (1 - m) && p.y > v.y + h * m && p.y < v.y + h * (1 - m)) return;
      v.x = p.x - b / 2; v.y = p.y - h / 2; rita();
    },
    stang() { vakt.disconnect(); }
  };
}
