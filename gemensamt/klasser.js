/* Klasslistor som alla verktyg delar.

   Så används den:
     <script src="../gemensamt/demo.js"></script>
     <script src="../gemensamt/klasser.js"></script>
     Klasser.alla()              alla klasser: [{ id, namn, elever: [{ id, namn, kon }] }]. Grupper har även av, klassens id
     Klasser.aktiv()             klassen som är vald just nu (samma i alla verktyg)
     Klasser.vidAndring(rita)    kör funktionen rita när något ändras, även från en annan flik

   Allt sparas i webbläsaren (localStorage). Inget skickas till någon server.
   Varje ändring läser först det som är sparat. Därför kan två öppna flikar inte skriva över varandra. */
const Klasser = (() => {
  const NYCKEL = { klasser: 'lv-klasser', aktiv: 'lv-aktiv-klass', borta: 'lv-borta', kopia: 'lv-senaste-kopia' };
  const MINNE = Demo.minne;                    // localStorage, eller demolägets eget minne
  const PLACERING = 'lv-placering';            // salar, regler och placeringar, se placering/placering.js
  const KON = { '': 'Ej angivet', f: 'Flicka', p: 'Pojke', a: 'Annat' };
  const lyssnare = [];

  const las = (nyckel, annars) => { try { return JSON.parse(MINNE.getItem(nyckel)) ?? annars; } catch { return annars; } };
  const skriv = (nyckel, varde) => { MINNE.setItem(nyckel, JSON.stringify(varde)); meddela(); };
  const meddela = () => lyssnare.forEach(f => f());
  const nyttId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const sortera = elever => elever.sort((a, b) => a.namn.localeCompare(b.namn, 'sv'));
  const arId = v => typeof v === 'string' && /^[\w-]{1,60}$/.test(v);
  const idag = () => new Date().toLocaleDateString('sv-SE');

  /* En klass sparas som { id, namn, elever }. En grupp, till exempel en halvklass, sparas som { id, namn, av, idn }:
     av är klassens id och idn är elevernas id. Eleverna finns bara i klassen, så ett ändrat namn slår igenom överallt.
     Verktygen märker ingen skillnad: alla() ger grupper med egna elever, direkt efter sin klass. */
  const ra = () => las(NYCKEL.klasser, []);
  function alla() {
    const lista = ra();
    return lista.filter(k => !k.av).flatMap(k => [k, ...lista.filter(g => g.av === k.id).map(g => ({ id: g.id, namn: g.namn, av: k.id, elever: k.elever.filter(e => g.idn.includes(e.id)) }))]);
  }
  const aktiv = () => { const k = alla(), id = las(NYCKEL.aktiv, null); return k.find(x => x.id === id) || k[0] || null; };
  const valj = id => skriv(NYCKEL.aktiv, id);
  const klassAv = id => ra().find(k => k.id === id)?.av || id;     // gruppens klass, eller klassen själv

  /* Alla ändringar går genom den här funktionen */
  function andra(id, gor) {
    const lista = ra(), klass = lista.find(k => k.id === id);
    if (!klass) return;
    gor(klass, lista); if (klass.elever) sortera(klass.elever); skriv(NYCKEL.klasser, lista);
  }

  function ny(namn) {
    const klass = { id: nyttId(), namn, elever: [] };
    skriv(NYCKEL.klasser, [...ra(), klass]); valj(klass.id);
    return klass;
  }
  function nyGrupp(klassId, idn = []) {        // får namnet "7A grupp 1", "7A grupp 2" och så vidare
    const klass = ra().find(k => k.id === klassId), upptagna = alla().map(k => k.namn); let nr = 1;
    while (upptagna.includes(`${klass.namn} grupp ${nr}`)) nr++;
    const grupp = { id: nyttId(), namn: `${klass.namn} grupp ${nr}`, av: klassId, idn };
    skriv(NYCKEL.klasser, [...ra(), grupp]); return grupp;
  }
  function delaKlass(klassId) {                // två halvor i bokstavsordning
    const idn = ra().find(k => k.id === klassId).elever.map(e => e.id), mitt = Math.ceil(idn.length / 2);
    return [nyGrupp(klassId, idn.slice(0, mitt)), nyGrupp(klassId, idn.slice(mitt))];
  }
  const sattIGrupp = (id, elevId, med) => andra(id, g => { g.idn = g.idn.filter(x => x !== elevId); if (med) g.idn.push(elevId); });

  function taBort(id) {                        // tar även bort klassens grupper, regler och placeringar
    const bort = ra().filter(k => k.id === id || k.av === id).map(k => k.id), p = las(PLACERING, null);
    if (p) { for (const del of ['regler', 'varva', 'siffror', 'prov', 'marken', 'onskemal', 'sparade', 'plats', 'las', 'ok', 'forslag']) for (const n of Object.keys(p[del] || {})) if (bort.includes(n.split('|').at(-1))) delete p[del][n]; MINNE.setItem(PLACERING, JSON.stringify(p)); }
    const g = las('lv-grupper', null);         // indelningarna i Slumpa grupper
    if (g?.senaste) { bort.forEach(n => delete g.senaste[n]); MINNE.setItem('lv-grupper', JSON.stringify(g)); }
    skriv(NYCKEL.klasser, ra().filter(k => !bort.includes(k.id)));
  }
  const bytNamn = (id, namn) => andra(id, k => k.namn = namn);
  const andraElev = (id, elevId, nytt) => andra(klassAv(id), k => Object.assign(k.elever.find(e => e.id === elevId) || {}, nytt));
  const taBortElev = (id, elevId) => andra(id, (k, lista) => {
    if (k.av) k.idn = k.idn.filter(x => x !== elevId);
    else { k.elever = k.elever.filter(e => e.id !== elevId); lista.forEach(g => { if (g.av === id) g.idn = g.idn.filter(x => x !== elevId); }); }
  });

  /* Inskriven eller inklistrad text: en elev per rad, eller alla på samma rad med komma eller semikolon emellan.
     Från Excel känns en kolumn med flicka/pojke igen, och övriga kolumner blir namnet.
     I vanlig text får flicka eller pojke stå sist på raden. Nummer och punkter först på raden tas bort. */
  const KONORD = { f: 'f', flicka: 'f', k: 'f', kvinna: 'f', p: 'p', pojke: 'p', m: 'p', man: 'p', annat: 'a' };
  const konAv = ord => KONORD[String(ord || '').trim().toLowerCase()] || '';
  function tolka(text) {
    const ut = [];
    let rader = text.split(/\r?\n/).filter(r => r.trim());
    if (rader.length === 1 && !text.includes('\t') && (rader[0].match(/[,;]/g) || []).length > 1) rader = rader[0].split(/[,;]/);   // ett enda komma kan vara "Efternamn, Förnamn"
    rader.forEach((rad, i) => {
      const celler = rad.replace(/^\s*(\d+[.)]|[-•*–])\s+/, '').replace(/[\s,;(]+(flicka|pojke)\)?\s*$/i, '\t$1').split('\t').map(c => c.replace(/\s+/g, ' ').trim()).filter(Boolean);
      const k = celler.length > 1 ? celler.findIndex(konAv) : -1;
      const namn = celler.filter((_, j) => j !== k).join(' ');
      if (!namn || (i === 0 && /^(namn|elev|elever|förnamn|efternamn)( |$)/i.test(namn))) return;   // hoppa över rubrikraden
      ut.push({ namn, kon: k < 0 ? '' : konAv(celler[k]) });
    });
    return ut;
  }

  /* Klistrar man in samma lista igen läggs bara de nya till. Två elever med samma namn i listan blir två elever. */
  function laggTill(id, nya) {                 // nya: inklistrad text eller en lista [{ namn, kon }]
    if (typeof nya === 'string') nya = tolka(nya); let antal = 0, fanns = 0; const idn = [];
    andra(klassAv(id), k => {
      const kvar = [...k.elever];
      nya.forEach(n => {
        const i = kvar.findIndex(e => e.namn.toLowerCase() === n.namn.toLowerCase());
        if (i >= 0) { const e = kvar.splice(i, 1)[0]; if (n.kon) e.kon = n.kon; idn.push(e.id); fanns++; }
        else { const e = { id: nyttId(), namn: n.namn, kon: n.kon }; k.elever.push(e); idn.push(e.id); antal++; }
      });
    });
    if (klassAv(id) !== id) andra(id, g => g.idn = [...new Set([...g.idn, ...idn])]);
    return { antal, fanns, idn };            // idn: elevernas id i samma ordning som de kom
  }

  /* Klasser från en Excel-fil. Finns klassen redan läggs bara nya elever till, ingen tas bort. */
  function laggTillKlasser(klasser) {
    return klasser.map(k => {
      const fanns = alla().find(x => x.namn.toLowerCase() === k.namn.toLowerCase()), id = (fanns || ny(k.namn)).id;
      const svar = laggTill(id, k.elever), grupper = sittIhop(k.elever.map((e, i) => ({ ...e, id: svar.idn[i] })));
      if (grupper.length) { const p = las(PLACERING, {}); p.forslag = { ...p.forslag, [id]: { datum: idag(), grupper } }; MINNE.setItem(PLACERING, JSON.stringify(p)); }
      return { namn: k.namn, ny: !fanns, forslag: grupper.length > 0, ...svar };
    });
  }
  /* Vilka som sitter ihop, utan koppling till någon sal: [bordsgrupp: [bänkpar: [elevens id]]] */
  function sittIhop(elever) {
    const ordna = m => [...m].sort(([a], [b]) => a.localeCompare(b, 'sv', { numeric: true })).map(([, v]) => v), g = new Map();
    elever.filter(e => e.par || e.grupp).forEach(e => {
      const grupp = e.grupp || 'par ' + e.par, par = e.par || 'ensam ' + e.id;
      if (!g.has(grupp)) g.set(grupp, new Map()); const p = g.get(grupp);
      p.has(par) ? p.get(par).push(e.id) : p.set(par, [e.id]);
    });
    return ordna(g).map(ordna);
  }

  /* ---------- Närvaro i dag: här, borta eller sen. Töms av sig själv nästa dag, ingen historik sparas. ---------- */
  const narvaro = () => { const b = las(NYCKEL.borta, {}); return b.datum === idag() ? { elever: b.elever || [], sena: b.sena || {} } : { elever: [], sena: {} }; };
  const borta = () => new Set(narvaro().elever);
  const sena = () => narvaro().sena;           // elevens id: klockslag, till exempel "10:07"
  function sattNarvaro(elevIdn, lage) {        // lage: 'har', 'borta' eller 'sen'. elevIdn: ett id eller en lista med id.
    const n = narvaro(), b = new Set(n.elever);
    [elevIdn].flat().forEach(id => {
      b.delete(id); delete n.sena[id];
      if (lage === 'borta') b.add(id);
      if (lage === 'sen') n.sena[id] = new Date().toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
    });
    skriv(NYCKEL.borta, { datum: idag(), elever: [...b], sena: n.sena });
  }
  const sattBorta = (elevId, arBorta) => sattNarvaro(elevId, arBorta ? 'borta' : 'har');

  /* ---------- Säkerhetskopia ---------- */
  const kopia = () => ({ typ: 'lararverktyg-klasser', version: 2, skapad: new Date().toISOString(), klasser: ra(), placering: las(PLACERING, null) });
  const kopiaSparad = () => skriv(NYCKEL.kopia, idag());
  const senasteKopia = () => las(NYCKEL.kopia, null);
  function kopiaGammal() {                     // påminnelse när det gått tre veckor sedan senaste säkerhetskopian
    const s = senasteKopia(); if (Demo.pa || !alla().length || (s && Date.now() - new Date(s) < 21 * 864e5)) return '';
    return s ? `Senaste säkerhetskopian är från ${s}.` : 'Ingen säkerhetskopia är sparad än. Allt finns bara i den här webbläsaren.';
  }
  function granska(text) {                     // läser en fil och ger { klasser, placering }, eller null om filen inte är en kopia
    let d; try { d = JSON.parse(text); } catch { return null; }
    const textfalt = v => typeof v === 'string' && v.trim() !== '';
    const ok = d?.typ === 'lararverktyg-klasser' && Array.isArray(d.klasser)
      && d.klasser.every(k => arId(k?.id) && textfalt(k.namn) && (k.av ? arId(k.av) && Array.isArray(k.idn) && k.idn.every(arId) : Array.isArray(k.elever) && k.elever.every(e => arId(e?.id) && textfalt(e.namn))));
    if (!ok) return null;
    const klasser = d.klasser.filter(k => !k.av || d.klasser.some(x => x.id === k.av && !x.av)).map(k => k.av ? { id: k.id, namn: k.namn, av: k.av, idn: k.idn } : ({ id: k.id, namn: k.namn, elever: k.elever.map(e => ({ id: e.id, namn: e.namn, kon: e.kon in KON ? e.kon : '' })) }));
    return { klasser, placering: rensa(d.placering) };
  }
  function rensa(p) {                          // en skadad eller ändrad fil får inte förstöra placeringen
    if (!p || typeof p !== 'object') return null;
    const tal = (...v) => v.every(Number.isFinite), objekt = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, lista = v => Array.isArray(v) ? v : [];
    const rum = lista(p.rum).filter(r => arId(r?.id) && typeof r.namn === 'string' && lista(r.pts).length > 2 && r.pts.every(q => tal(q?.x, q?.y))
      && Array.isArray(r.bankar) && r.bankar.every(b => arId(b?.id) && tal(b.x, b.y, b.rot) && (b.par == null || arId(b.par)))
      && Array.isArray(r.saker) && r.saker.every(s => arId(s?.id) && arId(s.typ) && tal(s.x, s.y, s.rot, s.w ?? 0, s.h ?? 0))
      && Array.isArray(r.inner) && r.inner.every(w => arId(w?.id) && tal(w.a?.x, w.a?.y, w.b?.x, w.b?.y)));
    const varje = (o, f) => Object.fromEntries(Object.entries(objekt(o)).map(([n, v]) => [n, f(v)]));
    const idn = v => Object.fromEntries(Object.entries(objekt(v)).filter(([a, b]) => arId(a) && arId(b)));
    return {
      rum, plats: varje(p.plats, idn), las: varje(p.las, idn), varva: varje(p.varva, Boolean), siffror: varje(p.siffror, v => Object.fromEntries(Object.entries(objekt(v)).filter(([a, n]) => arId(a) && [1, 2, 3, 4, 5].includes(n)))),
      prov: varje(p.prov, v => ({ olika: v?.olika !== false, fram: lista(v?.fram).filter(Number.isInteger), bak: lista(v?.bak).filter(Number.isInteger) })), ok: varje(p.ok, v => lista(v).filter(Number.isFinite)),
      regler: varje(p.regler, v => lista(v).filter(r => tal(r?.id) && arId(r.a) && [2, 1, -1, -2].includes(r.niva)
        && (['bredvid', 'nara', 'grupp'].includes(r.vad) ? arId(r.b) : r.vad === 'rad' ? tal(r.fran, r.till) : ['fram', 'bak', 'kateder', 'fonster', 'dorr'].includes(r.vad)))),
      marken: varje(p.marken, v => lista(v).filter(m => tal(m?.id) && typeof m.namn === 'string' && typeof m.verkan === 'string').map(m => ({ id: m.id, namn: m.namn.slice(0, 20), verkan: m.verkan, alltid: !!m.alltid, elever: lista(m.elever).filter(arId) }))),
      onskemal: varje(p.onskemal, v => lista(v).filter(o => tal(o?.id) && arId(o.a) && (['bredvid', 'nara', 'grupp'].includes(o.vad) ? arId(o.b) : ['fram', 'bak', 'kateder', 'fonster', 'dorr'].includes(o.vad))).map(o => ({ id: o.id, a: o.a, vad: o.vad, ...(o.b ? { b: o.b } : {}), ok: !!o.ok }))),
      forslag: Object.fromEntries(Object.entries(objekt(p.forslag)).filter(([, v]) => /^\d{4}-\d\d-\d\d$/.test(v?.datum)).map(([k, v]) => [k, { datum: v.datum, grupper: lista(v.grupper).map(g => lista(g).map(par => lista(par).filter(arId))) }])),
      sparade: varje(p.sparade, v => lista(v).filter(q => arId(q?.id) && /^\d{4}-\d\d-\d\d$/.test(q.datum) && arId(q.rumId)).map(q => ({ ...q, plats: idn(q.plats), las: idn(q.las), par: lista(q.par).filter(x => typeof x === 'string') })))
    };
  }
  function lasIn(klasser, placering) {         // klasser i filen ersätter samma klass här, övriga klasser rörs inte
    const lista = ra();
    klasser.forEach(k => { const i = lista.findIndex(x => x.id === k.id); i >= 0 ? lista[i] = k : lista.push(k); });
    if (placering) {
      const nu = las(PLACERING, {}), ihop = { ...nu };
      for (const del of ['regler', 'varva', 'siffror', 'prov', 'marken', 'onskemal', 'sparade', 'plats', 'las', 'ok', 'forslag']) ihop[del] = { ...nu[del], ...placering[del] };
      ihop.rum = [...(nu.rum || []).filter(r => !placering.rum.some(x => x.id === r.id)), ...placering.rum];
      MINNE.setItem(PLACERING, JSON.stringify(ihop));
    }
    skriv(NYCKEL.klasser, lista);
  }

  /* Listor från Namnplockaren och Klassrumsplacering i PP Tools, som ännu inte har hämtats hit */
  function gamla() {
    if (Demo.pa) return [];
    const har = new Set(alla().map(k => k.id)), g = las('pt-klasslistor', []);
    return (Array.isArray(g) ? g : []).filter(k => k?.id && k.namn && Array.isArray(k.elever) && !har.has(k.id));
  }
  function hamtaGamla() {
    lasIn(gamla().map(k => {
      const sedda = new Set();                 // i den gamla versionen kunde två elever få samma id
      const elever = k.elever.filter(e => e?.namn).map(e => { const id = e.id && !sedda.has(e.id) ? e.id : nyttId(); sedda.add(id); return { id, namn: e.namn, kon: '' }; });
      return { id: k.id, namn: k.namn, elever: sortera(elever) };
    }));
  }

  function sparaFil(blob, namn) {              // filen skapas här i webbläsaren och hamnar bland hämtade filer
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = namn; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  const filnamn = (namn, typ) => `${namn.replace(/[^\p{L}\p{N}_-]+/gu, '-')}-${Demo.pa ? 'demo-' : ''}${idag()}.${typ}`;

  /* ---------- Ångra: spara ett läge och gå tillbaka till det ---------- */
  const lage = () => JSON.stringify([ra(), MINNE.getItem(PLACERING)]);
  function aterstall(l) {
    const [klasser, placering] = JSON.parse(l);
    placering === null ? MINNE.removeItem(PLACERING) : MINNE.setItem(PLACERING, placering);
    skriv(NYCKEL.klasser, klasser);
  }

  window.addEventListener('storage', e => { if (e.storageArea !== MINNE) return; if (!e.key || (e.key.startsWith('lv-') && e.key !== PLACERING)) meddela(); });
  return { KON, PLACERING, MINNE, alla, aktiv, valj, klassAv, ny, nyGrupp, delaKlass, sattIGrupp, taBort, bytNamn, andraElev, taBortElev, laggTill, laggTillKlasser, sparaFil, filnamn, konAv, borta, sena, sattBorta, sattNarvaro, kopia, kopiaSparad, senasteKopia, kopiaGammal, granska, lasIn, gamla, hamtaGamla, lage, aterstall, vidAndring: f => lyssnare.push(f), las, skriv };
})();
