/* Klassrummet: bygga salen och placera elever.
   Alla mått är i centimeter, en sal är ungefär 860 × 780. Bänkarna ritas 90 × 60,
   lite större än i verkligheten, så att långa namn får plats.
   Rummet ritas om helt från datan varje gång något ändras (funktionen rita). */
const Rum = (() => {
  const $ = id => document.getElementById(id);
  const BW = 90, BH = 60;                      // bänkens bredd och djup
  const BREDD = { dorr: 90, fonster: 140, tavla: 240 };
  const NAMN = { dorr: 'Dörr', fonster: 'Fönster', tavla: 'Tavla' };
  /* Fristående inredning. Lägg till en rad här för att få en ny möbel. vagg: ställer sig med ryggen mot väggen när den dras dit. */
  const MOBEL = {
    kateder:  { namn: 'Kateder',     w: 140, h: 64,  farg: '#F0DDBB' },
    rund:     { namn: 'Rund kateder', text: 'Kateder', w: 120, h: 120, farg: '#F0DDBB', rund: true },
    skap:     { namn: 'Skåp',        w: 120, h: 50,  farg: '#DCC7A3', vagg: true, streck: 2 },
    hylla:    { namn: 'Hylla',       w: 160, h: 36,  farg: '#E8D6B5', vagg: true },
    yta:      { namn: 'Avlastningsbänk', kort: 'Avlast\u00ADning', text: 'Bänk', w: 180, h: 60, farg: '#ECEBEF', vagg: true },
    bord:     { namn: 'Runt bord',   text: 'Bord', w: 120, h: 120, farg: '#FFFFFF', rund: true },
    soffa:    { namn: 'Soffa',       w: 180, h: 80,  farg: '#C9D6E6', vagg: true, rygg: true }
  };
  const FAST = { bank: 'Bänk', par: 'Bänkpar', dorr: 'Dörr', fonster: 'Fönster', tavla: 'Tavla', vagg: 'Innervägg' };
  const GOLV = {
    ljust:  { namn: 'Ljust trä', golv: '#FBF5E8', planka: '#EFE4CE' },
    ek:     { namn: 'Ek',        golv: '#EDD9B8', planka: '#DCC39A' },
    gra:    { namn: 'Grå matta', golv: '#E3E3E7' },
    bla:    { namn: 'Blågrå matta', golv: '#D3DEE8' },
    sand:   { namn: 'Sandfärgad matta', golv: '#E9E0D2' }
  };
  /* Färger att välja på för bänkar och möbler. Alla är ljusa, så att namnen går att läsa. */
  const FARG = {
    vit: { namn: 'Vit', farg: '#FFFFFF' }, bjork: { namn: 'Björk', farg: '#F0DDBB' }, ek: { namn: 'Ek', farg: '#DCC7A3' }, gra: { namn: 'Grå', farg: '#D9D8DE' },
    bla: { namn: 'Blå', farg: '#C9DDF5' }, gron: { namn: 'Grön', farg: '#CFE8D0' }, gul: { namn: 'Gul', farg: '#FCEBB8' }, rosa: { namn: 'Rosa', farg: '#F8D3E0' }
  };
  const GRUPPFARG = [['#E0ECFA', '#1D68BF'], ['#FBECE0', '#B64900'], ['#EAE2F8', '#7946D1'], ['#E5F5F5', '#2A726E'], ['#FBE0EA', '#C7185A'], ['#FBF2E0', '#9D5E00']];
  const matt2 = k => ({ w: k.w || MOBEL[k.typ].w, h: k.h || MOBEL[k.typ].h });
  function ikon(v) {                           // liten bild på knappen, ritad som i salen
    const ruta = (x, y, w, h, farg = '#fff', rx = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${farg}"/>`;
    const m = MOBEL[v], w = m && 34 * Math.min(1, m.w / 180) , h = m && Math.max(8, 34 * m.h / 180);
    const bild = m ? (m.rund ? `<circle cx="20" cy="13" r="10" fill="${m.farg}"/>` : ruta(20 - w / 2, 13 - h / 2, w, h, m.farg, m.rygg ? 5 : 2)) : {
      bank: ruta(10, 6, 20, 14), par: ruta(2, 6, 18, 14) + ruta(20, 6, 18, 14), tavla: ruta(3, 10, 34, 6), fonster: ruta(3, 10, 34, 6, '#E0ECFA') + '<path d="M3 13H37"/>',
      dorr: '<path d="M10 3V23"/><path d="M10 23A20 20 0 0 0 30 3" stroke-dasharray="3 3" fill="none"/>', vagg: '<path d="M4 13H36" stroke-width="5"/>' }[v];
    return `<svg viewBox="0 0 40 26" aria-hidden="true">${bild}</svg>`;
  }
  const mobelText = k => k.text ?? MOBEL[k.typ].text ?? MOBEL[k.typ].namn;
  let app;
  let sel = new Set();                         // markerat: "b12" bänk, "s3" sak, "i2" innervägg, "h0" hörn
  let vaggar = false, elevVald = null, lyftP = null, overHyllan = false, besked = '', historik = [], drag = null, linjer = [], ram = null;
  const oppna = { bank: true, farg: true, inred: false, sal: false };   // vilka delar av panelen som är utfällda
  const mall = { typ: 'par', kol: 3, rader: 5 };
  const standardfarg = k => MOBEL[k?.typ]?.farg || '#FFFFFF', farg = k => FARG[k.farg]?.farg || standardfarg(k);
  const bankfarg = r => r.bankar.length && r.bankar.every(b => b.farg === r.bankar[0].farg) ? r.bankar[0].farg : undefined;   // nya bänkar får samma färg som de andra
  function farglagg() {                        // det som får ny färg: det markerade, annars alla bänkar
    const r = rum(), lista = [...r.bankar, ...r.saker.filter(k => MOBEL[k.typ])].filter(k => sel.has(k.id));
    return lista.length ? { lista, text: lista.length > 1 ? `Gäller de ${lista.length} markerade.` : 'Gäller det markerade.' } : { lista: r.bankar, text: 'Gäller alla bänkar. Markera något för att bara färga det.' };
  }
  const nyttId = b => b + Math.random().toString(36).slice(2, 10);

  /* ---------- Geometri ---------- */
  const avst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const vrid = (x, y, g) => { const r = g * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return { x: x * c - y * s, y: x * s + y * c }; };
  const vaggLista = r => [...r.pts.map((p, i) => [p, r.pts[(i + 1) % r.pts.length]]), ...r.inner.map(w => [w.a, w.b])];
  function narmast(p, [a, b]) {                // närmaste punkten på en vägg
    const l = avst(a, b) || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (l * l)));
    const q = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
    return { ...q, d: avst(p, q), a, b, l };
  }
  function inne(p, pts) {
    let i = false;
    pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length]; if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) i = !i; });
    return i;
  }
  function paVagg(r, s) {                      // dörrar, fönster och tavla sitter alltid fast i närmaste vägg
    const v = vaggLista(r).map(w => narmast(s, w)).sort((a, b) => a.d - b.d)[0];
    const ux = (v.b.x - v.a.x) / v.l, uy = (v.b.y - v.a.y) / v.l;
    const m = Math.min((BREDD[s.typ] || matt2(s).w) / 2 + 6, v.l / 2), t = Math.max(m, Math.min(v.l - m, (v.x - v.a.x) * ux + (v.y - v.a.y) * uy));
    const x = v.a.x + ux * t, y = v.a.y + uy * t;
    let n = { x: -uy, y: ux };                 // normal in i rummet
    if (!inne({ x: x + n.x * 15, y: y + n.y * 15 }, r.pts)) n = { x: uy, y: -ux };
    return { x, y, n, rot: Math.atan2(-n.x, n.y) * 180 / Math.PI, vagg: [v.a, v.b] };
  }
  const box = pts => ({ x1: Math.min(...pts.map(p => p.x)), x2: Math.max(...pts.map(p => p.x)), y1: Math.min(...pts.map(p => p.y)), y2: Math.max(...pts.map(p => p.y)) });
  function framat(r) {                         // var är "längst fram"? Där tavlan sitter.
    const t = r.saker.find(s => s.typ === 'tavla');
    if (t) return paVagg(r, t);
    const b = box(r.pts); return { x: (b.x1 + b.x2) / 2, y: b.y1, n: { x: 0, y: 1 }, rot: 0 };
  }

  /* ---------- Färdiga möbleringar ---------- */
  const MALL = {                               // vad de två valen betyder, största antal, och vad som är förvalt
    par:     { namn: 'Bänkpar i kolumner', kol: ['Kolumner', 4], rader: ['Rader', 6], std: [3, 5] },
    langa:   { namn: 'Långa rader', kol: ['Bänkar per rad', 12], rader: ['Rader', 6], std: [8, 4] },
    enstaka: { namn: 'Enstaka bänkar, till exempel vid prov', kol: ['Bänkar per rad', 8], rader: ['Rader', 6], std: [6, 5] },
    fyra:    { namn: 'Grupper om fyra', kol: ['Kolumner', 4], rader: ['Rader', 4], std: [3, 3] },
    sex:     { namn: 'Grupper om sex', kol: ['Kolumner', 4], rader: ['Rader', 4], std: [2, 3] },
    halv:    { namn: 'Halvcirkel', rader: ['Bågar', 4], std: [1, 3] },
    u:       { namn: 'Hästsko', kol: ['Bredd', 4], rader: ['Djup', 6], std: [4, 6] }
  };
  const BAGE = { mitt: 170, radie: 270, steg: 130 };       // halvcirkelns mitt räknat från tavlan, inre bågens radie och avståndet mellan bågarna
  function salmatt(r) { const f = framat(r), b = box(r.pts), tvar = Math.abs(f.n.x) > Math.abs(f.n.y); return { f, b, djup: tvar ? b.x2 - b.x1 : b.y2 - b.y1, bredd: tvar ? b.y2 - b.y1 : b.x2 - b.x1 }; }
  function ryms(r, typ) {                      // hur många kolumner och rader som får plats i salen
    const { djup, bredd } = salmatt(r), k = (w, lucka) => (bredd - 40 + lucka) / (w + lucka), grupp = (djup - 97 - 170) / 160 + 1;
    const [kol, rader] = { par: [k(180, 40), (djup - 230) / 100 + 1], langa: [k(90, 0), (djup - 230) / 100 + 1], enstaka: [k(90, 35), (djup - 230) / 100 + 1], fyra: [k(180, 40), grupp], sex: [k(270, 40), grupp],
      halv: [1, (djup - BAGE.mitt - BAGE.radie - 50) / BAGE.steg + 1], u: [(bredd - 130) / 180, (djup - 220) / 90] }[typ];
    return { kol: Math.max(1, Math.min(MALL[typ].kol?.[1] || 1, Math.floor(kol))), rader: Math.max(1, Math.min(MALL[typ].rader[1], Math.floor(rader))) };
  }
  function mobleraOm(r, m) {
    const { f, b, djup, bredd } = salmatt(r), n = f.n, t = { x: n.y, y: -n.x }, mitt = { x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2 };
    const sida = (mitt.x - f.x) * t.x + (mitt.y - f.y) * t.y, max = ryms(r, m.typ), kol = Math.min(m.kol, max.kol), rader = Math.min(m.rader, max.rader);
    const nyfarg = bankfarg(r), ut = [], satt = (u, v, rot = 0, par = null) => ut.push({ id: nyttId('b'), x: Math.round(f.x + n.x * v + t.x * (u + sida)), y: Math.round(f.y + n.y * v + t.y * (u + sida)), rot: (Math.round(f.rot + rot) + 720) % 360, par });
    const stegV = (hogst, plats) => rader < 2 ? 0 : Math.min(hogst, plats / (rader - 1)), stegU = (hogst, w) => kol < 2 ? 0 : Math.min(hogst, (bredd - 40 - w) / (kol - 1));
    const varje = gor => { for (let i = 0; i < rader; i++) for (let k = 0; k < kol; k++) gor(i, k); };
    if (m.typ === 'par') varje((i, k) => {
      const u = (k - (kol - 1) / 2) * stegU(265, 180), v = 180 + i * stegV(130, djup - 240), par = nyttId('p');
      satt(u - BW / 2, v, 0, par); satt(u + BW / 2, v, 0, par);
    });
    if (m.typ === 'langa') {                   // två och två är bänkkamrater, så att regler och grupper fungerar som vanligt
      const par = {}; varje((i, k) => satt((k - (kol - 1) / 2) * BW, 180 + i * stegV(130, djup - 240), 0, k === kol - 1 && kol % 2 ? null : par[i + '|' + (k >> 1)] ||= nyttId('p')));
    }
    if (m.typ === 'enstaka') varje((i, k) => satt((k - (kol - 1) / 2) * stegU(150, 90), 180 + i * stegV(130, djup - 240)));
    if (m.typ === 'fyra' || m.typ === 'sex') { // två rader mitt emot varandra
      const per = m.typ === 'sex' ? 3 : 2;
      varje((i, k) => {
        const u = (k - (kol - 1) / 2) * stegU(per * BW + 85, per * BW), v = 170 + i * stegV(230, djup - 97 - 170), par = nyttId('p');
        for (const [dv, rot] of [[0, 180], [BH, 0]]) for (let q = 0; q < per; q++) satt(u + (q - (per - 1) / 2) * BW, v + dv, rot, par);
      });
    }
    if (m.typ === 'halv') for (let i = 0; i < rader; i++) {        // så många bänkar som får plats på varje båge, vända mot mitten
      const R = BAGE.radie + i * BAGE.steg, v = 2 * Math.asin(47 / (R - BH / 2)), ytterst = Math.min(75 * Math.PI / 180, Math.asin(Math.min(1, (bredd / 2 - 50) / R))), antal = Math.floor(2 * ytterst / v) + 1;
      for (let k = 0; k < antal; k++) { const a = (k - (antal - 1) / 2) * v; satt(R * Math.sin(a), BAGE.mitt + R * Math.cos(a), -a * 180 / Math.PI); }
    }
    if (m.typ === 'u') {
      const bak = kol * 2, halv = bak * BW / 2 + 25;
      for (let i = 0; i < rader; i++) { satt(-halv, 165 + i * BW, 90); satt(halv, 165 + i * BW, 270); }
      for (let k = 0; k < bak; k++) satt((k - (bak - 1) / 2) * BW, 165 + rader * BW + 10, 0);
    }
    r.bankar = ut.map(q => ({ ...q, farg: nyfarg }));
  }
  function mobleraMedElever(r, m) {            // de som sitter ihop följer med till de nya bänkarna, i alla klasser som har en placering här
    const klasser = Klasser.alla().map(k => ({ nyckel: r.id + '|' + k.id, finns: id => k.elever.some(e => e.id === id), id: k.id })).filter(k => Object.values(S().plats[k.nyckel] || {}).some(k.finns));
    klasser.forEach(k => k.ihop = sittIhop(r, k.id, k.finns)); mobleraOm(r, m);
    Object.keys(S().plats).filter(k => k.startsWith(r.id + '|')).forEach(k => { delete S().plats[k]; delete S().las[k]; delete S().ok[k]; });
    klasser.forEach(k => S().plats[k.nyckel] = laggUt(k.ihop, k.finns, r).ut);
  }
  function tommaBankar(r) {                    // bänkar där ingen elev sitter, i någon klass. Bakifrån, och det blir alltid kvar en bänk till varje elev.
    const har = Klasser.alla().filter(k => k.elever.some(e => Object.values(S().plats[r.id + '|' + k.id] || {}).includes(e.id))), f = framat(r), v = b => (b.x - f.x) * f.n.x + (b.y - f.y) * f.n.y;
    const upptagna = new Set(Klasser.alla().flatMap(k => Object.entries(S().plats[r.id + '|' + k.id] || {}).filter(([, id]) => k.elever.some(e => e.id === id)).map(([b]) => b)));
    return har.length ? r.bankar.filter(b => !upptagna.has(b.id)).sort((a, b) => v(b) - v(a)).slice(0, Math.max(0, r.bankar.length - Math.max(...har.map(k => k.elever.length)))) : [];
  }

  function standardsal(namn) {                 // tre kolumner med bänkpar, fem rader
    const sak = (typ, x, y) => ({ id: nyttId('s'), typ, x, y, rot: 0 });
    const r = { id: nyttId('r'), namn, inner: [], bankar: [], pts: [{ x: 0, y: 0 }, { x: 860, y: 0 }, { x: 860, y: 780 }, { x: 0, y: 780 }],
      saker: [sak('tavla', 430, 0), sak('kateder', 185, 75), sak('dorr', 0, 90), sak('fonster', 860, 200), sak('fonster', 860, 400), sak('fonster', 860, 600)] };
    mobleraOm(r, { typ: 'par', kol: 3, rader: 5 });
    return r;
  }

  function demosal() {                         // visar att en sal kan ha skiljevägg och sneda hörn
    const sak = (typ, x, y) => ({ id: nyttId('s'), typ, x, y, rot: 0 });
    const r = { id: nyttId('r'), golv: 'bla', namn: 'Sal 108, skiljevägg', bankar: [], pts: [{ x: 0, y: 0 }, { x: 980, y: 0 }, { x: 980, y: 560 }, { x: 820, y: 760 }, { x: 0, y: 760 }],
      inner: [{ id: nyttId('i'), a: { x: 490, y: 760 }, b: { x: 490, y: 400 } }],
      saker: [sak('tavla', 490, 0), sak('rund', 800, 95), sak('yta', 655, 722), sak('hylla', 250, 735), sak('dorr', 980, 180), sak('fonster', 0, 230), sak('fonster', 0, 430)] };
    [[160, 200], [370, 200], [600, 200], [160, 330], [370, 330], [160, 460], [370, 460], [160, 590], [370, 590], [620, 350], [620, 480], [620, 610], [850, 340, 30], [820, 490, 30]].forEach(([x, y, rot = 0]) => {
      const par = nyttId('p'), d = vrid(BW / 2, 0, rot);
      r.bankar.push({ id: nyttId('b'), x: x - d.x, y: y - d.y, rot, par }, { id: nyttId('b'), x: x + d.x, y: y + d.y, rot, par });
    });
    return r;
  }

  /* ---------- Data för aktuell sal och klass ---------- */
  const S = () => app.S();
  const rum = () => S().rum.find(r => r.id === S().rumId);
  const nyckel = () => S().rumId + '|' + S().klass;
  const plats = () => S().plats[nyckel()] ||= {};       // bänkens id: elevens id
  const las = () => S().las[nyckel()] ||= {};           // elevens id: bänkens id
  const elev = id => app.elever().find(e => e.id === id);
  const prov = () => !!rum().provAv;                     // salens variant vid prov är en egen sal som hör till den ordinarie
  const bygger = () => S().flik === 'klassrum', narvaro = () => S().flik === 'narvaro', utskrift = () => S().flik === 'utskrift';
  const oppet = () => !!S().oppet;                       // regler syns bara när läraren har valt det, och aldrig efter att sidan laddats om
  const ren = () => S().visning || utskrift();           // salen utan regler, lås och frånvaro
  const minns = () => { historik.push(JSON.stringify(S())); if (historik.length > 60) historik.shift(); };

  /* Samarbetsgrupper: bänkparet på rad 1 och paret bakom, rad 3 och paret bakom, och så vidare i varje kolumn.
     Ett par som blir över längst bak, till exempel rad 5, hör till gruppen framför. Fyra bänkar ihop är redan en grupp. */
  function grupper(r, f, info) {
    const par = {}, kol = []; let nr = 0;
    r.bankar.forEach(b => { if (b.par) (par[b.par] ||= []).push(b); });
    const enhet = Object.values(par).map(b => { const x = b.reduce((a, q) => a + q.x, 0) / b.length - f.x, y = b.reduce((a, q) => a + q.y, 0) / b.length - f.y; return { b, u: x * f.n.y - y * f.n.x, v: x * f.n.x + y * f.n.y }; });
    enhet.sort((a, b) => a.v - b.v).forEach(e => { const k = kol.find(k => Math.abs(k.at(-1).u - e.u) < 60 && e.v - k.at(-1).v < 200); k ? k.push(e) : kol.push([e]); });
    const alla = kol.flatMap(k => {
      if (k.some(e => e.b.length > 2)) return k.map(e => [e]);
      const g = []; k.forEach((e, i) => i % 2 && g.length || (i === k.length - 1 && g.length) ? g.at(-1).push(e) : g.push([e])); return g;
    });
    alla.sort((a, b) => Math.abs(a[0].v - b[0].v) > 45 ? a[0].v - b[0].v : a[0].u - b[0].u).forEach(g => { nr++; g.forEach(e => e.b.forEach(b => info[b.id].grupp = nr)); });
  }

  function platsInfo(r) {                      // bänkrader, fönstersida och dörrsida räknas ut från möbleringen
    const f = framat(r), info = {};
    const lista = r.bankar.map(b => ({ b, v: (b.x - f.x) * f.n.x + (b.y - f.y) * f.n.y })).sort((a, b) => a.v - b.v);
    let rad = 0, start = -1e9;
    lista.forEach(q => { if (q.v - start > 45) { rad++; start = q.v; } info[q.b.id] = { rad }; });
    const finns = {};
    for (const typ of ['fonster', 'dorr', 'kateder']) {    // den tredjedel av bänkarna som är närmast
      const mal = r.saker.filter(s => typ === 'kateder' ? ['kateder', 'rund'].includes(s.typ) : s.typ === typ).map(s => typ === 'kateder' ? s : paVagg(r, s));
      const d = r.bankar.map(b => Math.min(...mal.map(m => typ === 'fonster' ? narmast(b, m.vagg).d : avst(b, m))));
      const lo = Math.min(...d), hi = Math.max(...d); finns[typ] = mal.length > 0;
      r.bankar.forEach((b, i) => info[b.id][typ] = mal.length > 0 && d[i] <= lo + (hi - lo) / 3);
    }
    grupper(r, f, info);
    return { info, rader: rad, finns, bankar: r.bankar.map(b => ({ ...b, ...info[b.id] })) };
  }
  function sitter() {                          // bara bänkar och elever som finns kvar. Den som är borta i dag behåller sin plats.
    const p = plats(), ut = {};
    rum().bankar.forEach(b => { const e = elev(p[b.id]); if (e) ut[b.id] = e; });
    return ut;
  }
  const narvarande = () => Object.fromEntries(Object.entries(sitter()).filter(([, e]) => e.har));   // reglerna räknas bara på dem som är här
  const godkanda = () => S().ok[nyckel()] ||= [];         // avsteg som läraren har godkänt i den här placeringen
  const avsteg = () => Regler.avsteg(platsInfo(rum()), narvarande());
  const kvarstar = () => avsteg().filter(q => !godkanda().includes(q.id));
  function brott() { const ut = new Set(); kvarstar().forEach(q => { ut.add(q.a); if (Regler.arElev(q)) ut.add(q.b); }); return ut; }
  function slumpa() {
    const { plats: ny, utan } = Regler.placera(platsInfo(rum()), las(), S().nyplats, { ...plats() }, prov()), fore = { ...plats() };
    if (!app.elever().length) return '';
    minns(); S().plats[nyckel()] = ny; S().ok[nyckel()] = [];
    const a = avsteg(), m = a.filter(q => Math.abs(q.niva) === 2).length, o = a.length - m, kvar = S().nyplats ? Object.keys(ny).filter(b => ny[b] === fore[b] && las()[ny[b]] !== b).length : 0;
    return (utan ? `${utan} elever fick ingen plats, det finns för få bänkar. ` : '') + (!a.length ? 'Alla regler stämmer.' : m ? `Alla regler gick inte ihop. Bästa förslaget bryter ${m} måste-${m === 1 ? 'regel' : 'regler'}${o ? ` och ${o} "helst"` : ''}.` : `Alla måste-regler stämmer. ${o} "helst" gick inte ihop.`) + (kvar ? ` ${kvar} ${kvar === 1 ? 'elev' : 'elever'} fick sitta kvar på samma bänk.` : '') + (prov() && !Regler.harSiffror() ? ' Ge eleverna siffror under Regler för att styra provplaceringen.' : '');
  }
  function ratta() {
    const fore = kvarstar().length, svar = Regler.ratta(platsInfo(rum()), plats(), las(), godkanda(), prov());
    if (!svar) return 'Det går inte att rätta genom att flytta elever. Titta på reglerna, eller på vilka som är låsta.';
    minns(); S().plats[nyckel()] = svar.plats; const n = svar.flyttade.map(e => e.namn), kvar = kvarstar().length;
    return `${n.length > 1 ? n.slice(0, -1).join(', ') + ' och ' + n.at(-1) : n[0]} har flyttat. ${kvar ? `${kvar} av ${fore} avsteg är kvar.` : 'Alla andra sitter kvar.'}`;
  }

  /* ---------- Sparade placeringar ----------
     Varje sparad placering minns vilka som satt bredvid varandra, så att nästa slumpning kan variera. */
  const sparade = () => S().sparade[S().klass] ||= [];
  function parNu() {                           // alla som delar bänkpar just nu, som "id|id"
    const g = {}, p = plats(); rum().bankar.forEach(b => { if (b.par && elev(p[b.id])) (g[b.par] ||= []).push(p[b.id]); });
    return Object.values(g).flatMap(a => a.flatMap((x, i) => a.slice(i + 1).map(y => app.parNamn(x, y))));
  }
  function sparaPlacering() {
    minns(); const datum = new Date().toLocaleDateString('sv-SE'), lista = sparade().filter(q => !(q.datum === datum && q.rumId === S().rumId));
    S().sparade[S().klass] = [{ id: nyttId('q'), datum, rumId: S().rumId, plats: { ...plats() }, las: { ...las() }, par: prov() ? [] : parNu() }, ...lista];
    besked = prov() ? 'Sparad.' : 'Sparad. Nästa gång du slumpar undviks samma bänkkamrater.'; rita();
  }

  /* ---------- Samma elever ihop i en annan sal ----------
     En placering kan beskrivas utan sal: [bordsgrupp: [bänkpar: [elevens id]]]. Då går den att lägga ut i vilken möblering som helst. */
  function enheter(r) {                        // salens bänkar på samma sätt: [grupp: [par: [bänkens id]]], framifrån och bakåt
    const { info } = platsInfo(r), f = framat(r), pos = b => ({ b, u: (b.x - f.x) * f.n.y - (b.y - f.y) * f.n.x, v: (b.x - f.x) * f.n.x + (b.y - f.y) * f.n.y });
    const mitt = e => ({ x: e.reduce((a, q) => a + q.b.x, 0) / e.length, y: e.reduce((a, q) => a + q.b.y, 0) / e.length }), ut = {}, ihop = {}; let nr = 1000;
    const alla = r.bankar.map(pos).sort((a, b) => Math.abs(a.v - b.v) > 20 ? a.v - b.v : a.u - b.u);
    alla.filter(q => q.b.par).forEach(q => (ihop[q.b.par + '|' + q.b.rot] ||= []).push(q));         // fyra bänkar mot varandra är två par
    Object.values(ihop).forEach(e => { for (let i = 0; i < e.length; i += 2) (ut[info[e[i].b.id].grupp] ||= []).push(e.slice(i, i + 2)); });
    const paraIhop = (kvar, max, var_) => { const par = []; while (kvar.length) { const a = kvar.shift(), n = kvar.map((q, i) => ({ i, l: avst(var_(a), var_(q)) })).sort((x, y) => x.l - y.l)[0]; par.push(n && n.l < max ? [a, kvar.splice(n.i, 1)[0]] : [a]); } return par; };
    paraIhop(paraIhop(alla.filter(q => !q.b.par), 115, q => q.b), 260, mitt).forEach(g => ut[nr++] = g);   // lösa bänkar, till exempel i en hästsko
    return Object.values(ut).map(g => g.map(e => e.map(q => q.b.id)));
  }
  function sittIhop(r, klass = S().klass, finns = elev) {    // vilka som sitter ihop i en sal just nu
    const p = S().plats[r.id + '|' + klass] || {};
    return enheter(r).map(g => g.map(e => e.map(b => p[b]).filter(id => finns(id))).filter(e => e.length)).filter(g => g.length);
  }
  function laggUt(grupper, finns, r) {         // par hålls ihop i första hand, sedan grupper. Den som inte får plats ligger i listan.
    const lediga = enheter(r).map((g, i) => ({ i, fri: true, e: g.map(e => [...e]) })), ut = {}, rest = [], antal = l => l.flat().length;
    const lista = grupper.map(g => g.map(e => e.filter(id => finns(id))).flatMap(e => e.length > 2 ? Array.from({ length: Math.ceil(e.length / 2) }, (_, i) => e.slice(i * 2, i * 2 + 2)) : [e]).filter(e => e.length).sort((a, b) => b.length - a.length)).filter(g => g.length);
    const satt = (par, e) => { const plats = e.find(x => x.length === par.length) || e.find(x => x.length > par.length); if (plats) par.forEach(id => ut[plats.shift()] = id); return !!plats; };
    lista.forEach((g, i) => {
      const n = antal(g), kostnad = m => Math.abs(m.i - i) + Math.abs(antal(m.e) - n) + (antal(m.e) < n ? 100 : 0);
      const mal = lediga.filter(m => m.fri).sort((a, b) => kostnad(a) - kostnad(b))[0]; if (mal) mal.fri = false;
      g.forEach(par => { if (!mal || !satt(par, mal.e)) rest.push(par); });
    });
    let delade = 0; const kvar = lediga.flatMap(m => m.e);
    rest.forEach(par => { if (!satt(par, kvar)) { if (par.length > 1) delade++; par.forEach(id => satt([id], kvar)); } });
    return { ut, delade };
  }
  function placeraSom(grupper, kalla) {
    const { ut, delade } = laggUt(grupper, elev, rum());
    minns(); S().plats[nyckel()] = ut; S().las[nyckel()] = {}; S().ok[nyckel()] = [];
    const utan = app.elever().length - Object.keys(ut).length;
    besked = `Placerat ${kalla}. ${rum().bankar.length < app.elever().length ? 'Salen har för få bänkar.' : delade ? `${delade} par fick delas.` : 'Alla par sitter ihop.'}${utan ? ` ${utan} utan plats ligger i listan.` : ''}`; rita();
  }
  const forslag = () => S().forslag[S().klass];
  function andraSalar() {                      // klassens placeringar i andra salar. En grupp kan även utgå från hela klassens placering.
    const finns = (r, klass) => Object.values(S().plats[r.id + '|' + klass] || {}).some(elev), hel = Klasser.alla().find(k => k.id === S().rot)?.namn;
    return [...S().rum.filter(r => r.id !== S().rumId && finns(r, S().klass)).map(r => ({ r, klass: S().klass, text: `som i ${r.namn}` })),
      ...(S().rot === S().klass ? [] : S().rum.filter(r => finns(r, S().rot)).map(r => ({ r, klass: S().rot, text: `som ${hel} i ${r.namn}` })))];
  }
  function delaExcel() {                       // klassen med bordsgrupp och bänkpar, utan regler
    const ihop = {}; sittIhop(rum()).forEach((g, i) => g.forEach((e, j) => e.forEach(id => ihop[id] = { grupp: String(i + 1), par: i + 1 + String.fromCharCode(97 + j) })));
    const elever = app.elever().map(e => ({ namn: e.namn, kon: e.kon, ...ihop[e.id] })).sort((a, b) => (a.par || 'ö').localeCompare(b.par || 'ö', 'sv', { numeric: true }));
    Klasser.sparaFil(Excel.skapa([{ namn: app.klassnamn(), elever }]), Klasser.filnamn('placering-' + app.klassnamn(), 'xlsx'));
    besked = 'Excel-filen hamnar bland dina hämtade filer. Den innehåller elevnamn men inga regler.'; rita();
  }

  /* Namnet mäts på riktigt. Dubbelnamn delas på två rader, övriga långa namn krymper så lite som möjligt. */
  const matt = document.createElement('canvas').getContext('2d');
  function passaNamn(namn, brett) {
    const bredd = t => { matt.font = '500 100px Lexend, sans-serif'; return matt.measureText(t).width / 100; };
    const storlek = (rader, max) => Math.min(max, brett / Math.max(...rader.map(bredd)));
    const en = [namn], st = storlek(en, 18), i = namn.search(/[ -]/);
    if (st > 15 || i < 1) return { rader: en, st };
    const tva = [namn.slice(0, namn[i] === '-' ? i + 1 : i), namn.slice(i + 1)];
    const st2 = storlek(tva, 17); return st2 > st ? { rader: tva, st: st2 } : { rader: en, st };
  }

  /* ---------- Rita ---------- */
  function passaHojd() {                       // salen blir så stor som får plats under knapparna, utan att man behöver skrolla
    const sal = $('sal').parentNode, y = q => q.getBoundingClientRect().top, topp = y($('rumsyta')) + window.scrollY + y(sal) - y(sal.closest('.rumsdel'));   // räknat från panelens överkant, som inte påverkas av skrollning
    if (window.innerWidth > 860 && sal.offsetParent) sal.parentNode.style.setProperty('--hojd', Math.max(420, window.innerHeight - topp - 20) + 'px');
  }

  function ritaSal() {
    const r = rum(), b = box([...r.pts, ...r.inner.flatMap(w => [w.a, w.b])]), esc = app.esc, vand = !bygger() && S().vand;
    const svg = $('sal'), M = 40, d = p => p.map((q, i) => (i ? 'L' : 'M') + q.x + ' ' + q.y).join('');
    if (!drag) svg.setAttribute('viewBox', `${b.x1 - M} ${b.y1 - M} ${b.x2 - b.x1 + 2 * M} ${b.y2 - b.y1 + 2 * M}`);
    const s = bygger() ? {} : sitter(), har = bygger() ? {} : narvarande(), vald = elev(lyftId()), marks = !bygger() && !ren(), sal = platsInfo(r), { info } = sal, fel = bygger() || narvaro() || ren() || !oppet() ? new Set() : brott(), G = Utskrift.utanFarg() ? { golv: '#fff' } : GOLV[r.golv] || GOLV.ljust;
    let brickor = '';
    let h = `<defs><pattern id="golv" width="160" height="40" patternUnits="userSpaceOnUse"><rect width="160" height="40" fill="${G.golv}"/>${G.planka ? `<path d="M0 0H160M0 20H160M40 0V20M120 20V40" stroke="${G.planka}" stroke-width="1.5"/>` : ''}</pattern></defs>`;
    h += `<g ${vand ? `transform="rotate(180 ${(b.x1 + b.x2) / 2} ${(b.y1 + b.y2) / 2})"` : ''}>`;
    h += `<path id="golvyta" d="${d(r.pts)}Z" fill="url(#golv)" stroke="var(--vagg)" stroke-width="14" stroke-linejoin="round"/>`;
    r.inner.forEach(w => { h += `<path data-k="${w.id}" class="${vaggar ? 'grepp' : ''}" d="${d([w.a, w.b])}" stroke="${sel.has(w.id) ? 'var(--mark)' : 'var(--vagg)'}" stroke-width="14" stroke-linecap="round"/>`; });
    r.saker.forEach(k => {
      const mark = sel.has(k.id), g = bygger() ? 'grepp' : '';
      if (MOBEL[k.typ]) {
        const m = MOBEL[k.typ], { w, h: d2 } = matt2(k), stil = `style="fill:${farg(k)}"`, t = mobelText(k), ra = k.rot * Math.PI / 180;
        h += `<g data-k="${k.id}" class="mobel ${g} ${mark ? 'vald' : ''}" transform="translate(${k.x} ${k.y}) rotate(${k.rot})">` + (m.rund
          ? `<ellipse class="skiva" rx="${w / 2}" ry="${d2 / 2}" ${stil}/>` : `<rect class="skiva" x="${-w / 2}" y="${-d2 / 2}" width="${w}" height="${d2}" rx="${m.rygg ? 14 : 5}" ${stil}/>`);
        if (m.streck) h += `<path class="detalj" d="M0 ${d2 / 2 - 9}V${d2 / 2}M-7 ${d2 / 2 + 4}h-8M7 ${d2 / 2 + 4}h8"/>`;
        if (m.rygg) h += `<path class="detalj" d="M${-w / 2 + 16} ${d2 / 2 - 2}V${-d2 / 2 + 20}H${w / 2 - 16}V${d2 / 2 - 2}"/>`;
        if (t) {
          let tv = -k.rot - (vand ? 180 : 0), p = passaNamn(t, Math.min(w / Math.max(.01, Math.abs(Math.cos(ra))), d2 / Math.max(.01, Math.abs(Math.sin(ra)))) - 12);
          if (p.st < 13 && w > d2) { p = passaNamn(t, w - 12); const tot = (k.rot + (vand ? 180 : 0)) % 360; tv = tot > 90 && tot <= 270 ? 180 : 0; }
          const st = Math.min(14, p.st); h += `<g transform="rotate(${tv})">${p.rader.map((x, i) => `<text y="${(i - (p.rader.length - 1) / 2) * st * 1.1 + (m.rygg ? 4 : 0)}" font-size="${st.toFixed(1)}">${esc(x)}</text>`).join('')}</g>`;
        }
        h += '</g>'; return;
      }
      const v = paVagg(r, k), w = BREDD[k.typ], f = mark ? 'var(--mark)' : null;
      h += `<g data-k="${k.id}" class="${g}" transform="translate(${v.x} ${v.y}) rotate(${v.rot})"><rect x="${-w / 2}" y="-18" width="${w}" height="40" fill="transparent"/>`;
      if (k.typ === 'fonster') h += `<rect x="${-w / 2}" y="-7" width="${w}" height="14" fill="#E0ECFA" stroke="${f || 'var(--glas)'}" stroke-width="3"/><path d="M${-w / 2} 0H${w / 2}" stroke="${f || 'var(--glas)'}" stroke-width="2"/>`;
      if (k.typ === 'dorr') { const o = k.sp ? -1 : 1; h += `<rect x="${-w / 2}" y="-8" width="${w}" height="16" fill="${G.golv}"/><path d="M${-o * w / 2} 0V${w}" stroke="${f || '#A9744F'}" stroke-width="7" stroke-linecap="round"/><path d="M${-o * w / 2} ${w}A${w} ${w} 0 0 ${k.sp ? 1 : 0} ${o * w / 2} 0" fill="none" stroke="${f || '#8A869A'}" stroke-width="2" stroke-dasharray="6 5"/>`; }
      if (k.typ === 'tavla') h += `<rect x="${-w / 2}" y="7" width="${w}" height="16" rx="3" fill="#fff" stroke="${f || 'var(--linje)'}" stroke-width="2.5"/>`;
      h += '</g>';
    });
    if (!bygger() && S().grupper && !prov()) {            // en färgad yta runt varje samarbetsgrupp
      const g = {}, stol = Utskrift.vidBank(0, BW, 0) ? 26 : 13; r.bankar.forEach(k => { if (info[k.id].grupp) (g[info[k.id].grupp] ||= []).push(k); });
      Object.entries(g).forEach(([nr, bb]) => {
        if (!bb.some(k => s[k.id])) return;
        const B = box(bb.filter(k => s[k.id]).flatMap(k => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => { const q = vrid(a * BW / 2, c * BH / 2 + (c > 0 ? stol : 0), k.rot); return { x: k.x + q.x, y: k.y + q.y }; })));
        const tatt = r.bankar.some(q => !bb.includes(q) && bb.some(k => avst(k, q) < BW + 8)), luft = tatt ? 0 : 13;     // i långa rader ligger grupperna kant i kant
        const [yta, kant] = GRUPPFARG[(nr - 1) % GRUPPFARG.length], ut = stol > 13 ? 10 : 0, x = vand ? B.x2 + 4 + ut : B.x1 - 4 - ut, y = vand ? B.y2 + 2 + ut : B.y1 - 2 - ut;
        h += `<g class="gruppyta"><rect x="${B.x1 - luft}" y="${B.y1 - 11}" width="${B.x2 - B.x1 + 2 * luft}" height="${B.y2 - B.y1 + 20}" rx="16" fill="${yta}" stroke="${kant}" stroke-width="3"/></g>`;
        brickor += `<g class="gruppyta" transform="translate(${x} ${y})${vand ? ' rotate(180)' : ''}"><circle r="14" fill="${kant}"/><text font-size="16" style="fill:#fff">${nr}</text></g>`;
      });
    }
    r.bankar.forEach((k, i) => {
      const e = s[k.id], rad = k.rot * Math.PI / 180, kl = ['grepp'];
      if (sel.has(k.id) || (vald && e === vald)) kl.push(e && vald ? 'lyftfran' : 'vald');
      else if (vald && oppet()) kl.push(['passar', 'nastan', 'passarej'][Regler.provaBank(vald, sal.bankar[i], sal, har)]);
      if (e && marks && !e.har) kl.push('borta'); else if (e?.sen && marks) kl.push('sen');
      if (!e && !bygger()) kl.push('tom');
      const brett = Math.min(BW / Math.max(.01, Math.abs(Math.cos(rad))), BH / Math.max(.01, Math.abs(Math.sin(rad)))) - 8;
      let { rader, st } = e ? passaNamn(e.namn, brett) : {}, tv = -k.rot - (vand ? 180 : 0);
      if (e && st < 12.5) {                    // bänken står på tvären: skriv långa namn längs bänken i stället
        ({ rader, st } = passaNamn(e.namn, BW - 8)); const tot = (k.rot + (vand ? 180 : 0)) % 360; tv = tot > 90 && tot <= 270 ? 180 : 0;
      }
      const trangt = [-40, 40].some(u => { const q = vrid(u, BH / 2 + 34, k.rot); return !inne({ x: k.x + q.x, y: k.y + q.y }, r.pts); });   // bänken står mot väggen: symbolerna hamnar framför i stället
      const symb = e ? Utskrift.vidBank(k.rot + (vand ? 180 : 0), BW, trangt ? -BH / 2 - 30 : BH / 2 + 4) : '';
      h += `<g data-k="${k.id}" class="${kl.join(' ')}" transform="translate(${k.x} ${k.y}) rotate(${k.rot})" style="--skiva:${farg(k)}">${symb && !trangt ? '' : `<rect class="stol" x="-19" y="${BH / 2 - 4}" width="38" height="17" rx="7"/>`}${symb}<rect class="skiva" x="${-BW / 2 + 1}" y="${-BH / 2}" width="${BW - 2}" height="${BH}" rx="6"/>`;
      if (e) h += `<g transform="rotate(${tv})">${rader.map((t, j) => `<text y="${(j - (rader.length - 1) / 2) * st * 1.1 - (marks && (!e.har || e.sen) ? 9 : 0)}" font-size="${st.toFixed(1)}">${esc(t)}</text>`).join('')}${marks && !e.har ? '<text y="19" font-size="14">borta</text>' : marks && e.sen ? `<text y="19" font-size="14">sen ${esc(e.sen)}</text>` : narvaro() ? '' : !ren() && las()[e.id] === k.id ? '<text y="22" font-size="10">låst</text>' : fel.has(e.id) ? '<text y="22" font-size="10" style="fill:#B64900">! regel</text>' : ''}</g>`;
      if (e && oppet() && prov() && !ren() && Regler.siffra(e.id)) h += `<g class="provsiffra" transform="translate(${BW / 2 - 9} ${-BH / 2 + 9}) rotate(${-k.rot - (vand ? 180 : 0)})"><circle r="11"/><text font-size="14">${Regler.siffra(e.id)}</text></g>`;
      h += '</g>';
    });
    if (vald) {                                // radnummer syns medan man sätter regler
      const f = framat(r), forst = {};
      r.bankar.forEach(k => { const u = (k.x - f.x) * f.n.y - (k.y - f.y) * f.n.x, q = info[k.id].rad; if (!forst[q] || u < forst[q].u) forst[q] = { u, k }; });
      Object.entries(forst).forEach(([q, { k }]) => { const x = k.x - f.n.y * 72, y = k.y + f.n.x * 72; h += `<text class="radnr" x="${x}" y="${y}" ${vand ? `transform="rotate(180 ${x} ${y})"` : ''}>Rad ${q}</text>`; });
    }
    if (bygger() && vaggar) {
      r.pts.forEach((p, i) => { const q = r.pts[(i + 1) % r.pts.length]; h += `<g data-k="n${i}"><circle class="ny" cx="${(p.x + q.x) / 2}" cy="${(p.y + q.y) / 2}" r="13"/><path d="M${(p.x + q.x) / 2 - 6} ${(p.y + q.y) / 2}h12m-6 -6v12" stroke="var(--mark)" stroke-width="3" pointer-events="none"/></g>`; });
      r.pts.forEach((p, i) => h += `<circle data-k="h${i}" class="handtag ${sel.has('h' + i) ? 'vald' : ''}" cx="${p.x}" cy="${p.y}" r="14"/>`);
      r.inner.forEach(w => ['a', 'b'].forEach(x => h += `<circle data-k="e${x}${w.id}" class="handtag" cx="${w[x].x}" cy="${w[x].y}" r="12"/>`));
    }
    if (vald && oppet()) {                     // streck till elever som den valda har regler med
      const bank = id => r.bankar.find(k => s[k.id]?.id === id), a = bank(vald.id);
      if (a) Regler.forElev(vald.id).filter(Regler.arElev).forEach(q => { const c = bank(q.a === vald.id ? q.b : q.a); if (c) h += `<path class="band ${q.niva > 0 ? 'ja' : 'nej'}" d="M${a.x} ${a.y}L${c.x} ${c.y}"/><circle class="band ${q.niva > 0 ? 'ja' : 'nej'}" cx="${c.x}" cy="${c.y}" r="${BW / 2 + 8}"/>`; });
    }
    h += brickor;
    linjer.forEach(l => h += `<path class="hjalp" d="M${l.join(' ')}"/>`);
    if (ram) h += `<rect x="${Math.min(ram.x, ram.x2)}" y="${Math.min(ram.y, ram.y2)}" width="${Math.abs(ram.x2 - ram.x)}" height="${Math.abs(ram.y2 - ram.y)}" fill="rgba(93,89,102,.12)" stroke="var(--mark)" stroke-dasharray="6 5"/>`;
    svg.innerHTML = h + '</g>'; ritaLyft();
  }

  /* ---------- Eleven som flyttas ----------
     En namnlapp följer med pekaren, antingen medan man drar eller efter att man har klickat på eleven. */
  const lyftId = () => S().flik !== 'placering' || S().visning ? null : drag?.typ === 'elev' && drag.rord ? drag.id : elevVald;
  const bankId = id => rum().bankar.find(b => plats()[b.id] === id)?.id;
  function malbank(p) {                        // bänken under pekaren
    const b = p && rum().bankar.map(b => ({ id: b.id, l: avst(b, p) })).sort((a, b) => a.l - b.l)[0];
    return b?.l < 65 ? b.id : null;
  }
  function ritaLyft() {
    const svg = $('sal'), e = elev(lyftId()); svg.querySelector('#lyft')?.remove();
    svg.classList.toggle('lyfter', !!e); $('hylla').classList.toggle('mal', !!e && overHyllan); svg.querySelectorAll('.mal').forEach(g => g.classList.remove('mal'));
    if (!e) return;
    const hemma = bankId(e.id), p = lyftP || rum().bankar.find(b => b.id === hemma), mal = overHyllan ? null : malbank(lyftP); if (!p) return;
    if (mal && mal !== hemma) svg.querySelector(`[data-k="${mal}"]`).classList.add('mal');
    const { rader, st } = passaNamn(e.namn, 100), g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'lyft';
    g.setAttribute('transform', `translate(${p.x} ${p.y})${S().vand ? ' rotate(180)' : ''} translate(0 -52) rotate(-3) scale(1.25)`);
    g.innerHTML = `<rect x="-59" y="-25" width="118" height="50" rx="8"/>${rader.map((t, j) => `<text y="${(j - (rader.length - 1) / 2) * st * 1.2}" font-size="${(st * 1.1).toFixed(1)}">${app.esc(t)}</text>`).join('')}`;
    svg.querySelector(':scope > g').append(g);
  }
  function flyttaElev(id, till) {              // sitter någon redan där byter de plats med varandra
    minns(); const a = plats(), fran = bankId(id), annan = elev(a[till]);
    Object.keys(a).forEach(k => { if (a[k] === id) delete a[k]; }); a[till] = id; delete las()[id];
    if (annan) { delete las()[annan.id]; if (fran) a[fran] = annan.id; }
    besked = !annan ? `${elev(id).namn} har fått en ny plats.` : fran ? `${elev(id).namn} och ${annan.namn} bytte plats.` : `${elev(id).namn} fick platsen. ${annan.namn} ligger i listan nu.`;
  }
  const slapp = () => { elevVald = null; lyftP = null; overHyllan = false; };
  const lyft = id => { slapp(); elevVald = id; besked = ''; rita(); };

  /* ---------- Elevlistan till höger ----------
     De som saknar plats ligger överst. Dit kan man lägga någon en stund medan man flyttar runt de andra. */
  function laggUndan(id) {
    if (!bankId(id)) return;                   // låg redan där
    minns(); const a = plats(); Object.keys(a).forEach(k => { if (a[k] === id) delete a[k]; }); delete las()[id];
    besked = `${elev(id).namn} ligger i listan. Bänken är ledig.`;
  }
  const iHyllan = ev => { const r = $('hylla').getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; };
  function ritaHylla() {
    const har = new Set(Object.values(sitter()).map(e => e.id)), alla = app.elever(), utan = alla.filter(e => !har.has(e.id)), med = alla.filter(e => har.has(e.id)), topp = $('hylla').scrollTop;
    $('hylla').hidden = S().flik !== 'placering' || S().visning || !alla.length;
    const info = e => [!e.har && 'borta', e.sen && 'sen', las()[e.id] && 'låst'].filter(Boolean).join(', ');
    const knapp = (e, klass) => `<button type="button" class="${klass} ${e.id === elevVald ? 'lyft' : ''}" data-u="${e.id}"><span>${app.esc(e.namn)}</span>${info(e) ? `<small>${info(e)}</small>` : ''}</button>`;
    $('hylla').innerHTML = `<h2>${utan.length ? `${utan.length} utan plats` : 'Alla har en plats'}</h2>${utan.length ? `<div class="namnrutor lappar">${utan.map(e => knapp(e, 'lapp')).join('')}</div>` : '<p>Lägg undan en elev här.</p>'}
      ${med.length ? `<h2>I salen</h2><div class="namnrutor">${med.map(e => knapp(e, 'plats')).join('')}</div>` : ''}`;
    // två kolumner, och raderna blir så låga som behövs för att alla ska synas utan att skrolla
    const u = Math.ceil(utan.length / 2), m = Math.ceil(med.length / 2), hojd = (parseFloat($('hylla').parentNode.style.getPropertyValue('--hojd')) || 600) - 128;
    const rad = (plats, antal) => Math.max(21, Math.min(38, Math.floor(plats / (antal || 1)))), lapp = Math.max(rad(hojd, u + m), u < 5 ? 34 : 0);
    $('hylla').style.setProperty('--lapp', lapp + 'px'); $('hylla').style.setProperty('--rad', rad(hojd - u * lapp, m) + 'px'); $('hylla').scrollTop = topp;
  }
  function ritaLyftval() {                     // det man kan göra med eleven som är lyft
    const e = S().visning ? null : elev(elevVald), knapp = (v, t) => `<button class="pt-knapp pt-knapp--sekundar" type="button" data-lv="${v}">${t}</button>`;
    $('lyftval').innerHTML = !e ? '' : (bankId(e.id) ? knapp('las', las()[e.id] ? 'Lås upp platsen' : 'Lås platsen') : '') + knapp('regler', 'Regler');
  }

  function ritaValrad() {
    const r = rum(), b = r.bankar.filter(k => sel.has(k.id)), mob = r.saker.filter(k => sel.has(k.id) && MOBEL[k.typ]), hel = b.length + mob.length === sel.size;
    const knapp = (g, t) => `<button class="pt-knapp pt-knapp--sekundar" type="button" data-g="${g}">${t}</button>`;
    let h = '';
    if (!sel.size) h = `<span class="pt-muted">${vaggar ? 'Dra i ett hörn för att ändra salens form. Tryck på + för ett nytt hörn.' : 'Dra för att flytta. Dra över golvet för att markera flera.'}</span>`;
    else {
      const id = [...sel][0], sak = r.saker.find(k => k.id === id);
      h = `<span><b>${sel.size > 1 ? sel.size + ' markerade' : b.length ? 'Bänk' : sak ? NAMN[sak.typ] || MOBEL[sak.typ].namn : id[0] === 'h' ? 'Hörn' : 'Innervägg'}</b></span>`;
      if (b.length || mob.length) h += knapp('v-', 'Vrid vänster') + knapp('v+', 'Vrid höger');
      if (sak?.typ === 'dorr' && sel.size === 1) h += knapp('spegla', 'Byt håll');
      if (hel) h += knapp('kopia', 'Kopiera');
      if (b.length && b.some(k => k.par)) h += knapp('dela', 'Dela paret');
      if (b.length === 2 && sel.size === 2 && !b[0].par && !b[1].par) h += knapp('para', 'Para ihop');
      h += knapp('bort', 'Ta bort');
      const m = sel.size === 1 && mob[0];        // en möbel: mått i centimeter och text
      if (m) h += `<label>Bredd <input class="falt" type="number" data-m="w" min="30" max="600" step="10" value="${matt2(m).w}"></label><label>Djup <input class="falt" type="number" data-m="h" min="20" max="400" step="10" value="${matt2(m).h}"></label><label>Text <input class="falt text" data-m="text" maxlength="24" value="${app.esc(mobelText(m))}"></label>`;
    }
    $('valrad').innerHTML = h;
  }

  function ritaPanel() {
    const p = $('panel'), esc = app.esc, val = (v, t, nu) => `<option value="${v}" ${String(v) === String(nu) ? 'selected' : ''}>${t}</option>`;
    if (bygger()) {
      const r = rum(), tal = (n, a) => Array.from({ length: a }, (_, i) => val(i + 1, i + 1, n)).join('');
      const palett = lista => `<div class="palett">${lista.map(([v, t]) => `<button type="button" data-l="${v}">${ikon(v)}<span>${t}</span></button>`).join('')}</div>`;
      const far = ryms(r, mall.typ), tomma = tommaBankar(r); mall.kol = Math.min(mall.kol, far.kol); mall.rader = Math.min(mall.rader, far.rader);
      const mal = farglagg(), nu = new Set(mal.lista.map(k => k.farg || '')), std = standardfarg(mal.lista[0]);
      const prov = [['', { namn: 'Som från början', farg: std }], ...Object.entries(FARG).filter(([, f]) => f.farg !== std)];
      p.innerHTML = `<details data-del="bank" ${oppna.bank ? 'open' : ''}><summary>Bänkar</summary>${palett(['bank', 'par'].map(v => [v, FAST[v]]))}
        <div><label class="pt-etikett" for="m-typ">Färdig möblering</label><select class="falt" id="m-typ">${Object.entries(MALL).map(([v, q]) => val(v, q.namn, mall.typ)).join('')}</select></div>
        <div class="tvaspalt" style="margin-top:12px">${MALL[mall.typ].kol ? `<div><label class="pt-etikett" for="m-kol">${MALL[mall.typ].kol[0]}</label><select class="falt" id="m-kol">${tal(mall.kol, far.kol)}</select></div>` : ''}<div><label class="pt-etikett" for="m-rader">${MALL[mall.typ].rader[0]}</label><select class="falt" id="m-rader">${tal(mall.rader, far.rader)}</select></div></div>
        <button class="pt-knapp pt-knapp--sekundar" type="button" id="m-gor" title="Ersätter bänkarna i salen. Du kan ångra." style="width:100%">Möblera om</button><p class="pt-muted" style="margin:8px 0 0">De som sitter ihop följer med.</p>${tomma.length ? `<button class="pt-knapp pt-knapp--sekundar hel" type="button" id="m-tomma" style="margin-top:12px" title="Bänkar där ingen elev sitter, i någon klass. Du kan ångra.">Ta bort ${tomma.length} ${tomma.length === 1 ? 'tom bänk' : 'tomma bänkar'}</button>` : ''}</details>
        <details data-del="farg" ${oppna.farg ? 'open' : ''}><summary>Färg</summary><p class="pt-muted" style="margin:0 0 8px">${mal.text}</p>
        <div class="golvval slat" id="m-farg">${prov.map(([v, f]) => `<button type="button" data-v="${v}" aria-pressed="${nu.size === 1 && nu.has(v)}" aria-label="${f.namn}" title="${f.namn}" style="background:${f.farg}"></button>`).join('')}</div></details>
        <details data-del="inred" ${oppna.inred ? 'open' : ''}><summary>Inredning</summary>${palett([...['dorr', 'fonster', 'tavla', 'vagg'].map(v => [v, FAST[v]]), ...Object.entries(MOBEL).map(([v, m]) => [v, m.kort || m.namn])])}</details>
        <details data-del="sal" ${oppna.sal ? 'open' : ''}><summary>Om salen</summary>
        <label class="pt-etikett" for="m-namn">Salens namn</label><input class="falt" id="m-namn" value="${esc(r.namn)}"><div class="block" style="margin-top:20px"><span class="pt-etikett">Golv</span><div class="golvval" id="m-golv">${Object.entries(GOLV).map(([v, g]) => `<button type="button" data-v="${v}" aria-pressed="${(r.golv || 'ljust') === v}" aria-label="${g.namn}" title="${g.namn}" style="background:${g.golv};--p:${g.planka || g.golv}"></button>`).join('')}</div></div><div class="block"><button class="pt-pill" type="button" data-l="form" aria-pressed="${vaggar}">Ändra väggar</button></div><p class="pt-muted" style="margin-top:12px">${r.bankar.length} bänkar</p><button class="pt-knapp pt-knapp--diskret" type="button" id="m-ny" style="width:100%">Ny sal</button><button class="pt-knapp pt-knapp--diskret" type="button" id="m-bort" style="width:100%" ${r.provAv || S().rum.filter(q => !q.provAv).length > 1 ? '' : 'disabled'}>Ta bort salen</button></details>`;
      $('m-bort').onclick = () => { minns(); S().rum = S().rum.filter(q => q !== r && q.provAv !== r.id); S().rumId = r.provAv || S().rum[0].id; sel.clear(); app.rita(); };
      $('m-ny').onclick = nySal;
      $('m-golv').onclick = e => { const b = e.target.closest('button'); if (b) { minns(); rum().golv = b.dataset.v; rita(); } };
      $('m-farg').onclick = e => { const b = e.target.closest('button'); if (b) { minns(); farglagg().lista.forEach(k => k.farg = b.dataset.v || undefined); rita(); } };
      $('m-typ').onchange = e => { mall.typ = e.target.value; [mall.kol, mall.rader] = MALL[mall.typ].std; rita(); $('m-typ').focus(); }; if ($('m-kol')) $('m-kol').onchange = e => mall.kol = +e.target.value; $('m-rader').onchange = e => mall.rader = +e.target.value;
      $('m-gor').onclick = () => { minns(); sel.clear(); mobleraMedElever(rum(), mall); rita(); };
      if ($('m-tomma')) $('m-tomma').onclick = () => { minns(); sel.clear(); const bort = new Set(tommaBankar(rum()).map(b => b.id)); rum().bankar = rum().bankar.filter(b => !bort.has(b.id)); rita(); };
      $('m-namn').onchange = e => { if (e.target.value.trim()) { minns(); rum().namn = e.target.value.trim(); S().rum.filter(q => q.provAv === rum().id).forEach(q => q.namn = provnamn(rum())); rita(); } };
      return;
    }
    if (narvaro()) return ritaNarvaro(p);
    if (utskrift()) return Utskrift.panel(p);
    const a = avsteg(), ok = godkanda(), siffror = prov() ? Regler.likaSiffror(platsInfo(rum()), sitter()) : 0, lika = S().varva[S().rot] && !prov() ? Regler.likaPar(platsInfo(rum()), narvarande()) : 0;
    const kvar = kvarstar().length, finns = a.length > 0, knappar = finns ? `<p>${oppet() ? '' : `${a.length} avsteg från reglerna${a.length > kvar ? `, varav ${a.length - kvar} godkända` : ''}.`}</p><div class="avstegval">${kvar ? '<button class="pt-knapp" type="button" id="ratta">Rätta med få flyttar</button>' : ''}<button class="pt-pill" type="button" data-oppet aria-pressed="${oppet()}">${oppet() ? 'Dölj reglerna' : 'Visa reglerna'}</button></div>` : '';
    const igen = prov() ? 0 : parNu().filter(x => app.grannarForut().has(x)).length;
    p.innerHTML = `${a.length || lika || igen || (siffror && oppet()) ? `<div class="avsteg"><h2>Avsteg</h2>${knappar}<ul>${!oppet() ? '' : a.sort((x, y) => Math.abs(y.niva) - Math.abs(x.niva)).map(q => `<li class="${ok.includes(q.id) ? 'godkand' : ''}"><span><b>${esc(elev(q.a).namn)}</b> ${esc(Regler.text(q).replace(/^(Måste|Helst inte|Helst|Får inte)/, x => x.toLowerCase() + ' sitta'))}${Regler.kalla(q) ? ` <small>(${esc(Regler.kalla(q))})</small>` : ''}</span><button class="pt-knapp pt-knapp--sekundar pt-knapp--liten" type="button" data-ok="${q.id}">${ok.includes(q.id) ? 'Ångra' : 'Godkänn'}</button></li>`).join('')}${siffror && oppet() ? `<li><span>${siffror} grannpar har samma siffra.</span></li>` : ''}${lika ? `<li><span>${lika} bänkpar är inte blandade.</span></li>` : ''}${igen ? `<li><span>${igen} bänkpar har suttit ihop förut.</span></li>` : ''}</ul></div>` : `<h2>Avsteg</h2><p class="pt-muted">${Object.keys(sitter()).length ? 'Alla regler stämmer.' : 'Här syns det om placeringen bryter mot någon regel.'}</p>${Regler.finns() || (prov() && Regler.harSiffror()) ? `<button class="pt-pill" type="button" data-oppet aria-pressed="${oppet()}">${oppet() ? 'Dölj reglerna' : 'Visa reglerna'}</button>` : ''}`}
<div class="sparade"><h2>När du slumpar</h2><label class="kryss"><input type="checkbox" id="nyplats" ${S().nyplats ? 'checked' : ''}> Alla får ny plats</label></div>${forslag() || andraSalar().length ? `<div class="sparade"><h2>Använd här</h2><p class="pt-muted">Samma elever sitter ihop, men utplacerade i den här salen.</p><ul>${forslag() ? `<li><button type="button" class="namnknapp" data-som="excel">Förslag från Excel<small>Inläst ${esc(forslag().datum)}</small></button><button type="button" class="bort" data-glomforslag aria-label="Ta bort förslaget från Excel">✕</button></li>` : ''}${andraSalar().map((k, i) => `<li><button type="button" class="namnknapp" data-som="${i}">${esc(k.text[0].toUpperCase() + k.text.slice(1))}</button></li>`).join('')}</ul></div>` : ''}${sparade().length ? `<div class="sparade"><h2>Sparade placeringar</h2><ul>${sparade().map(q => { const sal = S().rum.find(x => x.id === q.rumId); return `<li><button type="button" class="namnknapp" data-visa="${q.id}" ${sal ? '' : 'disabled'}>${q.datum}<small>${esc(sal ? sal.namn : 'Salen är borttagen')}</small></button><button type="button" class="bort" data-glom="${q.id}" aria-label="Ta bort placeringen ${q.datum}">✕</button></li>`; }).join('')}</ul></div>` : ''}${Object.keys(sitter()).length ? '<div class="sparade"><h2>Dela med en kollega</h2><p class="pt-muted">En Excel-fil med klassen och vilka som sitter ihop. Reglerna följer inte med.</p><button class="pt-knapp pt-knapp--sekundar hel" type="button" id="delaexcel">Spara som Excel</button></div>' : ''}`;
    const gammal = Klasser.kopiaGammal(); if (gammal) p.insertAdjacentHTML('beforeend', `<p class="pt-muted kopiarad">${gammal} <a href="../klasser/">Spara en kopia</a></p>`);
  }

  /* ---------- Närvaro ---------- */
  function ritaNarvaro(p) {
    const esc = app.esc, alla = app.elever(), s = new Set(Object.values(sitter()).map(e => e.id)), borta = alla.filter(e => !e.har), sena = alla.filter(e => e.sen);
    const del = (rubrik, lista, info) => lista.length ? `<h3>${rubrik}</h3><ul class="elevlista fri">${lista.map(e => `<li><button type="button" data-n="${e.id}">${esc(e.namn)}${info(e) ? `<small>${esc(info(e))}</small>` : ''}</button></li>`).join('')}</ul>` : '';
    p.innerHTML = `<h2>${esc(app.klassnamn())}</h2><p class="antal"><b>${alla.length - borta.length}</b> av ${alla.length} är här</p>
      <p class="pt-muted">Klicka på en bänk: en gång för borta, en gång till för sen, en tredje gång för här.</p>
      ${del('Borta', borta, () => '')}${del('Sena', sena, e => 'Kom ' + e.sen)}${del('Utan plats i salen', alla.filter(e => !s.has(e.id) && e.har && !e.sen), () => '')}
      <button class="pt-knapp pt-knapp--sekundar" type="button" id="n-ny" style="width:100%;margin-top:20px" ${borta.length || sena.length ? '' : 'disabled'}>Ny lektion, alla är här</button>
      <p class="pt-muted" style="margin:12px 0 0">Gäller bara i dag och sparas bara på den här datorn.</p>`;
    $('n-ny').onclick = () => Klasser.sattNarvaro(alla.map(e => e.id), 'har');
    p.querySelectorAll('[data-n]').forEach(b => b.onclick = () => nastaLage(elev(b.dataset.n)));
  }
  const nastaLage = e => Klasser.sattNarvaro(e.id, !e.har ? 'sen' : e.sen ? 'har' : 'borta');

  function rita() {
    app.spara();
    const s = S(), visa = !bygger() && s.visning, tomt = !app.elever().length;
    document.documentElement.classList.toggle('visning', visa);
    $('salval').hidden = !['klassrum', 'placering', 'narvaro', 'utskrift'].includes(s.flik);
    if ($('salval').hidden) { $('prov').hidden = true; return; }
    $('bygg').hidden = !bygger(); $('placera').hidden = s.flik !== 'placering'; $('panel').hidden = visa;
    $('rumsyta').className = 'tva' + (visa ? ' stort' : '');
    $('prov').hidden = $('salval').hidden; $('prov').setAttribute('aria-pressed', prov()); $('grupper').hidden = prov();
    $('rumval').innerHTML = s.rum.filter(r => !r.provAv).map(r => `<option value="${r.id}" ${r.id === (rum().provAv || s.rumId) ? 'selected' : ''}>${app.esc(r.namn)}</option>`).join('');
    document.querySelectorAll('[data-angra]').forEach(b => b.disabled = !historik.length);
    $('vand').textContent = s.vand ? 'Elevernas vy' : 'Lärarens vy'; $('visa').textContent = visa ? 'Tillbaka' : 'Visa för klassen';
    $('grupper').setAttribute('aria-pressed', !!s.grupper);
    ['sparaplats', 'skrivut'].forEach(id => $(id).hidden = visa);
    $('besked').textContent = visa ? '' : elev(elevVald) ? `Du flyttar ${elev(elevVald).namn}. ${oppet() && Regler.forElev(elevVald).length ? 'Bleka bänkar bryter mot en regel.' : 'Klicka på en bänk eller i listan.'}` : besked || (tomt ? 'Lägg till elever under Klasslistor först.' : Object.keys(sitter()).length ? 'Dra en elev till en annan bänk, eller klicka på eleven och sedan på bänken.' : 'Tryck på Slumpa placering för att börja.');
    $('slumpa').disabled = tomt; $('sparaplats').disabled = $('skrivut').disabled = !Object.keys(plats()).length;
    Utskrift.rita(); ritaValrad(); ritaPanel(); ritaLyftval(); passaHojd(); ritaHylla(); ritaSal();
  }

  /* ---------- Händelser ---------- */
  function gor(g) {
    const r = rum(), b = r.bankar.filter(k => sel.has(k.id)); minns();
    if (g === 'v-' || g === 'v+') {
      const grad = g === 'v+' ? 15 : -15, alla = [...b, ...r.saker.filter(k => sel.has(k.id) && MOBEL[k.typ])];
      const m = { x: alla.reduce((a, k) => a + k.x, 0) / alla.length, y: alla.reduce((a, k) => a + k.y, 0) / alla.length };
      alla.forEach(k => { const p = vrid(k.x - m.x, k.y - m.y, grad); k.x = m.x + p.x; k.y = m.y + p.y; k.rot = (k.rot + grad + 360) % 360; });
    }
    if (g === 'spegla') r.saker.forEach(k => { if (sel.has(k.id)) k.sp = !k.sp; });
    if (g === 'dela') b.forEach(k => k.par = null);
    if (g === 'para') { const p = nyttId('p'); b.forEach(k => k.par = p); }
    if (g === 'kopia') { const par = {}; sel = new Set(b.map(k => { const ny = { ...k, id: nyttId('b'), x: k.x + 30, y: k.y + 30, par: k.par && (par[k.par] ||= nyttId('p')) }; r.bankar.push(ny); return ny.id; }).concat(r.saker.filter(k => sel.has(k.id) && MOBEL[k.typ]).map(k => { const ny = { ...k, id: nyttId('s'), x: k.x + 30, y: k.y + 30 }; r.saker.push(ny); return ny.id; }))); }
    if (g === 'bort') {
      const h = [...sel].find(k => k[0] === 'h'); if (h && r.pts.length > 3) r.pts.splice(+h.slice(1), 1);
      r.bankar = r.bankar.filter(k => !sel.has(k.id)); r.saker = r.saker.filter(k => !sel.has(k.id)); r.inner = r.inner.filter(k => !sel.has(k.id)); sel.clear();
    }
    rita();
  }
  function lagg(v) {
    if (v === 'form') { vaggar = !vaggar; sel.clear(); return rita(); }
    minns(); const r = rum(), b = box(r.pts), x = (b.x1 + b.x2) / 2, y = (b.y1 + b.y2) / 2;
    const ledig = (w, h) => {                  // närmaste tomma yta från mitten av salen
      const upptaget = [...r.bankar.map(q => ({ ...q, r: 55 })), ...r.saker.map(q => MOBEL[q.typ] ? { ...q, r: Math.max(matt2(q).w, matt2(q).h) / 2 } : { ...paVagg(r, q), r: q.typ === 'dorr' ? 95 : 30 })], ut = [];
      for (let px = b.x1 + w / 2 + 10; px <= b.x2 - w / 2 - 10; px += 15) for (let py = b.y1 + h / 2 + 10; py <= b.y2 - h / 2 - 10; py += 15) {
        const horn = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, c]) => inne({ x: px + a * w / 2, y: py + c * h / 2 }, r.pts));
        if (horn && upptaget.every(q => Math.hypot(Math.max(0, Math.abs(q.x - px) - w / 2), Math.max(0, Math.abs(q.y - py) - h / 2)) > q.r) && r.inner.every(q => narmast({ x: px, y: py }, [q.a, q.b]).d > Math.max(w, h) / 2 + 10)) ut.push({ x: px, y: py, d: Math.hypot(px - x, py - y) });
      }
      return ut.sort((a, c) => a.d - c.d)[0] || { x, y };
    };
    if (MOBEL[v]) { const { w, h } = MOBEL[v], q = ledig(w, h), k = { id: nyttId('s'), typ: v, x: q.x, y: q.y, rot: 0 }; r.saker.push(k); sel = new Set([k.id]); }
    else if (v === 'bank') { const q = ledig(BW, BH + 26), k = { id: nyttId('b'), x: q.x, y: q.y, rot: 0, par: null, farg: bankfarg(r) }; r.bankar.push(k); sel = new Set([k.id]); }
    else if (v === 'par') { const q = ledig(2 * BW, BH + 26), p = nyttId('p'), k = [-1, 1].map(o => ({ id: nyttId('b'), x: q.x + o * BW / 2, y: q.y, rot: 0, par: p, farg: bankfarg(r) })); r.bankar.push(...k); sel = new Set(k.map(q => q.id)); }
    else if (v === 'vagg') { const k = { id: nyttId('i'), a: { x: x - 100, y }, b: { x: x + 100, y } }; r.inner.push(k); vaggar = true; sel = new Set([k.id]); }
    else { const k = { id: nyttId('s'), typ: v, rot: 0, x: v === 'fonster' ? b.x2 : x, y: v === 'dorr' ? b.y2 : v === 'tavla' ? b.y1 : y }; Object.assign(k, (({ x, y }) => ({ x, y }))(paVagg(r, k))); r.saker.push(k); sel = new Set([k.id]); }
    rita();
  }

  const punkt = ev => { const g = $('sal').querySelector(':scope > g').getScreenCTM().inverse(); return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(g); };
  function ner(ev) {
    if (ren() || ev.button) return;
    $('sal').parentNode.classList.add('mus');   // fokusring visas bara när man använder tangentbordet
    const k = ev.target.closest('[data-k]')?.dataset.k, p = punkt(ev), r = rum();
    ev.preventDefault(); $('sal').focus({ preventScroll: true }); $('sal').setPointerCapture(ev.pointerId);
    if (narvaro()) { const e = k?.[0] === 'b' && sitter()[k]; if (e) nastaLage(e); return; }
    if (!bygger()) {
      if (elev(elevVald)) drag = { typ: 'slapp' };
      else if (k?.[0] === 'b' && sitter()[k]) drag = { typ: 'elev', id: plats()[k], p };
      return;
    }
    const fore = JSON.stringify(S());
    if (!k) { if (!ev.shiftKey) sel.clear(); drag = { typ: 'ram', fore }; ram = { x: p.x, y: p.y, x2: p.x, y2: p.y }; return rita(); }
    if (k[0] === 'n') { minns(); const i = +k.slice(1), q = r.pts[(i + 1) % r.pts.length], a = r.pts[i]; r.pts.splice(i + 1, 0, { x: (a.x + q.x) / 2, y: (a.y + q.y) / 2 }); sel = new Set(['h' + (i + 1)]); drag = { typ: 'horn', i: i + 1, fore: null }; return rita(); }
    if (k[0] === 'h') { sel = new Set([k]); drag = { typ: 'horn', i: +k.slice(1), fore }; return rita(); }
    if (k[0] === 'e') { drag = { typ: 'ande', w: r.inner.find(w => w.id === k.slice(2)), x: k[1], fore }; return; }
    if (k[0] === 'i' && !vaggar) return;
    const bank = r.bankar.find(b => b.id === k), grupp = bank?.par ? r.bankar.filter(b => b.par === bank.par).map(b => b.id) : [k];
    if (ev.shiftKey) grupp.forEach(g => sel.has(g) ? sel.delete(g) : sel.add(g));
    else if (!sel.has(k)) sel = new Set(grupp);
    drag = { typ: 'flytta', k, p, fore, start: Object.fromEntries([...r.bankar, ...r.saker].filter(q => sel.has(q.id)).map(q => [q.id, { x: q.x, y: q.y }])), inner: r.inner.filter(w => sel.has(w.id)).map(w => ({ w, a: { ...w.a }, b: { ...w.b } })) };
    rita();
  }
  const jamn = v => Math.round(v / 10) * 10;
  function flytta(ev) {
    if (elevVald && !bygger() && drag?.typ !== 'elev') return;     // följPekaren sköter den
    if (!drag) return; const p = punkt(ev), r = rum(); linjer = [];
    if (drag.typ === 'ram') { ram.x2 = p.x; ram.y2 = p.y; return ritaSal(); }
    if (drag.typ === 'elev') {
      lyftP = p; overHyllan = iHyllan(ev); if (drag.rord) return ritaLyft();
      if (avst(p, drag.p) > 8) { drag.rord = true; ritaSal(); }
      return;
    }
    drag.rord = true;
    if (drag.typ === 'horn' || drag.typ === 'ande') {
      const m = drag.typ === 'horn' ? r.pts[drag.i] : drag.w[drag.x]; m.x = jamn(p.x); m.y = jamn(p.y);
      const grannar = drag.typ === 'horn' ? [r.pts.at(drag.i - 1), r.pts[(drag.i + 1) % r.pts.length]] : [drag.w[drag.x === 'a' ? 'b' : 'a']];
      grannar.forEach(g => { if (Math.abs(g.x - m.x) < 18) m.x = g.x; if (Math.abs(g.y - m.y) < 18) m.y = g.y; });   // räta vinklar
      return ritaSal();
    }
    if (avst(p, drag.p) < 4 && !drag.igang) return; drag.igang = true;
    let dx = p.x - drag.p.x, dy = p.y - drag.p.y;
    const huvud = r.bankar.find(b => b.id === drag.k), st = drag.start[drag.k];
    if (huvud) {                               // magnet: kant mot kant med en annan bänk, annars i linje med en annan bänk
      const x = st.x + dx, y = st.y + dy, andra = r.bankar.filter(b => !sel.has(b.id));
      let traff = null;
      for (const id of sel) { const s0 = drag.start[id], b0 = r.bankar.find(b => b.id === id); if (!b0) continue;
        for (const b of andra) { if ((b.rot - b0.rot) % 180) continue;
          for (const [u, v] of [[BW, 0], [-BW, 0], [0, BH], [0, -BH]]) { if (v && b.rot === b0.rot) continue;
            const o = vrid(u, v, b.rot), q = { x: b.x + o.x, y: b.y + o.y }, l = avst(q, { x: s0.x + dx, y: s0.y + dy });
            if (l < 14 && (!traff || l < traff.l)) traff = { l, dx: q.x - s0.x, dy: q.y - s0.y }; } } }
      if (traff) { dx = traff.dx; dy = traff.dy; }
      else {
        const lx = andra.filter(b => Math.abs(b.x - x) < 9).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0], ly = andra.filter(b => Math.abs(b.y - y) < 9).sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y))[0];
        dx = (lx ? lx.x : Math.round(x / 5) * 5) - st.x; dy = (ly ? ly.y : Math.round(y / 5) * 5) - st.y;
        if (lx) linjer.push([lx.x, lx.y, lx.x, st.y + dy]); if (ly) linjer.push([ly.x, ly.y, st.x + dx, ly.y]);
      }
    } else { dx = Math.round(dx / 5) * 5; dy = Math.round(dy / 5) * 5; }
    [...r.bankar, ...r.saker].forEach(q => { const s0 = drag.start[q.id]; if (!s0) return; q.x = s0.x + dx; q.y = s0.y + dy; });
    const m = sel.size === 1 && r.saker.find(q => q.id === drag.k && MOBEL[q.typ]?.vagg);
    if (m) {                                   // skåp, hyllor och bänkar ställer sig med ryggen mot väggen
      const v = paVagg(r, m), d = matt2(m).h / 2 + 8; drag.rot ??= m.rot;
      if (avst(m, v) < d + 30) { m.x = v.x + v.n.x * d; m.y = v.y + v.n.y * d; m.rot = (Math.round(v.rot) + 360) % 360; } else m.rot = drag.rot;
    }
    drag.inner.forEach(({ w, a, b }) => { w.a = { x: a.x + dx, y: a.y + dy }; w.b = { x: b.x + dx, y: b.y + dy }; });
    ritaSal();
  }
  function upp(ev) {
    if (!drag) return; const d = drag, r = rum(); drag = null; linjer = [];
    if (d.typ === 'elev' || d.typ === 'slapp') {
      const p = punkt(ev), id = d.typ === 'elev' ? d.id : elevVald, undan = iHyllan(ev), mal = undan ? null : malbank(p);
      if (d.typ === 'elev' && !d.rord) { lyft(id); lyftP = p; return ritaLyft(); }   // ett klick lyfter eleven
      besked = ''; if (undan) laggUndan(id); else if (mal && mal !== bankId(id)) flyttaElev(id, mal);
      slapp(); return rita();
    }
    if (d.typ === 'ram') { const q = { x1: Math.min(ram.x, ram.x2), x2: Math.max(ram.x, ram.x2), y1: Math.min(ram.y, ram.y2), y2: Math.max(ram.y, ram.y2) }; r.bankar.forEach(b => { if (b.x > q.x1 && b.x < q.x2 && b.y > q.y1 && b.y < q.y2) sel.add(b.id); }); r.saker.forEach(b => { if (MOBEL[b.typ] && b.x > q.x1 && b.x < q.x2 && b.y > q.y1 && b.y < q.y2) sel.add(b.id); }); ram = null; return rita(); }
    if (d.rord && d.fore) historik.push(d.fore);
    r.saker.forEach(k => { if (!MOBEL[k.typ]) { const v = paVagg(r, k); k.x = v.x; k.y = v.y; } });
    rita();
  }
  function tangent(ev) {
    $('sal').parentNode.classList.remove('mus');
    if (!bygger()) { if (ev.key === 'Escape' && elevVald) { slapp(); app.rita(); } return; }   // Esc lämnar aldrig visningen, då kunde lärarens vy hamna på tavlan
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); return angra(); }
    if (!sel.size) return;
    const r = rum(), pil = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[ev.key];
    if (pil) { ev.preventDefault(); minns(); [...r.bankar, ...r.saker].forEach(k => { if (sel.has(k.id)) { k.x += pil[0]; k.y += pil[1]; } }); return rita(); }
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); gor('bort'); }
    else if (ev.key.toLowerCase() === 'r' && !ev.ctrlKey && !ev.metaKey) gor(ev.shiftKey ? 'v-' : 'v+');
    else if (ev.key === 'Escape') { sel.clear(); rita(); }
  }
  function angra() { const h = historik.pop(); if (!h) return; const nu = S(), g = JSON.parse(h); g.flik = nu.flik; g.visning = nu.visning; g.oppet = nu.oppet; app.satt(g); sel.clear(); besked = ''; app.rita(); }

  /* Vid prov: första gången görs en kopia av salen med enstaka bänkar, om de får plats. Den ordinarie salen och placeringen rörs inte. */
  const provnamn = r => r.namn + ', vid prov';
  function vaxlaProv() {
    const r = rum(); let p = S().rum.find(q => q.provAv === r.id); besked = '';
    if (r.provAv) S().rumId = r.provAv;
    else {
      if (!p) {
        minns(); p = { ...structuredClone(r), id: nyttId('r'), namn: provnamn(r), provAv: r.id }; S().rum.push(p);
        const n = r.bankar.length, max = ryms(r, 'enstaka'), rader = Math.ceil(n / max.kol), ny = structuredClone(p);
        if (!r.inner.length && n && rader <= max.rader) { mobleraOm(ny, { typ: 'enstaka', kol: max.kol, rader }); if (ny.bankar.every(b => inne(b, r.pts))) p.bankar = ny.bankar; }
        besked = 'Här gör du en egen placering vid prov. Den ordinarie finns kvar.';
      }
      S().rumId = p.id;
    }
    sel.clear(); slapp(); app.rita();
  }
  function nySal() { minns(); const r = { id: nyttId('r'), namn: 'Ny sal', inner: [], bankar: [], pts: [{ x: 0, y: 0 }, { x: 860, y: 0 }, { x: 860, y: 780 }, { x: 0, y: 780 }], saker: [{ id: nyttId('s'), typ: 'tavla', x: 430, y: 0, rot: 0 }] }; S().rum.push(r); S().rumId = r.id; S().flik = 'klassrum'; sel.clear(); app.rita(); }

  /* ---------- Helskärm ----------
     Går det inte, till exempel på en iPhone, visas salen i fönstret som vanligt. */
  let skarmlas = null;
  async function helskarm(pa) {
    try { if (pa) await document.documentElement.requestFullscreen(); else if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* inte tillåtet här */ }
    vaken();
  }
  async function vaken() {                     // skärmen släcks inte så länge klassen tittar
    const ska = S().visning && !document.hidden;
    try { if (ska && (!skarmlas || skarmlas.released)) { skarmlas = await navigator.wakeLock.request('screen'); if (!S().visning) await skarmlas.release(); } else if (!ska && skarmlas) { await skarmlas.release(); skarmlas = null; } } catch { skarmlas = null; }
  }

  function start(a) {
    app = a; const s = $('sal');
    s.addEventListener('pointerdown', ner); s.addEventListener('pointermove', flytta); s.addEventListener('pointerup', upp);
    const del = s.closest('.rumsdel');
    del.addEventListener('pointermove', ev => { if (elevVald && drag?.typ !== 'elev' && !bygger()) { lyftP = punkt(ev); overHyllan = iHyllan(ev); ritaLyft(); } });   // lappen följer pekaren
    del.addEventListener('pointerleave', () => { if (elevVald && !drag) { lyftP = null; overHyllan = false; ritaLyft(); } });
    $('hylla').addEventListener('pointerdown', ev => {
      const id = ev.target.closest('[data-u]')?.dataset.u, lyfts = elevVald; if (ev.button || (!id && !lyfts)) return; ev.preventDefault();
      if (lyfts && (bankId(lyfts) || !id || id === lyfts)) { besked = ''; laggUndan(lyfts); slapp(); return rita(); }
      slapp(); drag = { typ: 'elev', id, p: punkt(ev) }; s.setPointerCapture(ev.pointerId);   // dra eller klicka, precis som i salen
    });
    $('hylla').addEventListener('click', ev => { const b = ev.target.closest('[data-u]'); if (b && !ev.detail) lyft(b.dataset.u); });   // tangentbord
    $('lyftval').onclick = ev => {
      const v = ev.target.closest('[data-lv]')?.dataset.lv, id = elevVald; if (!v) return;
      if (v === 'regler') { slapp(); besked = ''; Regler.valj(id); S().flik = 'regler'; return app.rita(); }
      minns(); const last = las()[id]; if (last) delete las()[id]; else las()[id] = bankId(id);
      slapp(); besked = `${elev(id).namn} ${last ? 'är inte låst längre' : 'sitter kvar när du slumpar'}.`; rita();
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && elevVald) { slapp(); rita(); } });
    s.addEventListener('pointercancel', () => { drag = null; slapp(); ram = null; linjer = []; rita(); }); s.addEventListener('keydown', tangent);
    $('valrad').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { gor(b.dataset.g); s.focus({ preventScroll: true }); } };
    $('valrad').onchange = e => {
      const f = e.target.dataset.m, k = rum().saker.find(q => sel.has(q.id)); if (!f || !k) return; minns();
      if (f === 'text') k.text = e.target.value.trim(); else k[f] = Math.max(+e.target.min, Math.min(+e.target.max, +e.target.value || matt2(k)[f]));
      rita();
    };
    $('panel').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { lagg(b.dataset.l); s.focus({ preventScroll: true }); } });
    $('panel').addEventListener('toggle', e => { if (e.target.dataset.del) oppna[e.target.dataset.del] = e.target.open; }, true);
    window.addEventListener('resize', () => { passaHojd(); ritaHylla(); }); window.addEventListener('load', passaHojd);
    $('prov').onclick = vaxlaProv;
    $('rumval').onchange = e => { S().rumId = e.target.value; sel.clear(); slapp(); besked = ''; rita(); };
    document.querySelectorAll('[data-angra]').forEach(b => b.onclick = angra);
    $('slumpa').onclick = () => { slapp(); besked = slumpa(); rita(); };
    $('vand').onclick = () => { S().vand = !S().vand; rita(); };
    $('visa').onclick = () => { S().visning = !S().visning; if (S().visning) S().oppet = false; slapp(); rita(); helskarm(S().visning); };
    document.addEventListener('visibilitychange', vaken); document.addEventListener('fullscreenchange', () => rita());
    $('panel').addEventListener('change', e => { if (e.target.id === 'nyplats') { S().nyplats = e.target.checked; rita(); $('nyplats').focus(); } });
    $('panel').addEventListener('click', e => { if (e.target.closest('#ratta')) { slapp(); besked = ratta(); rita(); } if (e.target.closest('[data-oppet]')) { S().oppet = !S().oppet; rita(); } });
    $('panel').addEventListener('click', e => { const b = e.target.closest('[data-ok]'); if (!b) return; minns(); const i = +b.dataset.ok, g = godkanda(); S().ok[nyckel()] = g.includes(i) ? g.filter(x => x !== i) : [...g, i]; rita(); });
    $('panel').addEventListener('click', e => {
      const visa = e.target.closest('[data-visa]'), glom = e.target.closest('[data-glom]'); if (!visa && !glom) return; minns();
      if (glom) S().sparade[S().klass] = sparade().filter(q => q.id !== glom.dataset.glom);
      else { const q = sparade().find(x => x.id === visa.dataset.visa); S().rumId = q.rumId; S().plats[nyckel()] = { ...q.plats }; S().las[nyckel()] = { ...q.las }; S().ok[nyckel()] = []; besked = `Placeringen från ${q.datum} visas.`; }
      rita();
    });
    $('panel').addEventListener('click', e => {
      const som = e.target.closest('[data-som]')?.dataset.som;
      if (som === 'excel') placeraSom(forslag().grupper, 'efter förslaget från Excel'); else if (som) { const k = andraSalar()[som]; placeraSom(sittIhop(k.r, k.klass), k.text); }
      if (e.target.closest('[data-glomforslag]')) { minns(); delete S().forslag[S().klass]; besked = ''; rita(); }
      if (e.target.closest('#delaexcel')) delaExcel();
    });
    $('sparaplats').onclick = sparaPlacering; $('skrivut').onclick = () => { slapp(); besked = ''; Utskrift.oppna(); S().flik = 'utskrift'; app.rita(); };
    document.fonts?.load('500 16px Lexend').then(() => rita());
  }
  const passaRad = (namn, bredd) => { matt.font = '500 100px Lexend, sans-serif'; return bredd / (matt.measureText(namn).width / 100); };   // största storleken på en rad
  return { framat, passaNamn, passaRad, salnamn: () => rum().namn, harPlacering: () => Object.keys(sitter()).length > 0, standardsal, demosal, start, rita, minns, avsteg, avmarkera: () => { sel.clear(); slapp(); besked = ''; }, glomHistorik: () => { historik = []; drag = null; sel.clear(); } };
})();
