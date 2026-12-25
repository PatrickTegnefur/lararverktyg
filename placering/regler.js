/* Regler för placeringen.
   En regel är en mening:  Melvin | får inte | sitta bredvid | Oskar
                           Elias  | måste    | sitta på rad 3 till 5
   Bara regler som finns sparas, i en lista. Därför behövs ingen matris med 30 × 30 rutor.
   En regel mellan två elever gäller åt båda håll. */
const Regler = (() => {
  const $ = id => document.getElementById(id);
  const NIVA = { 2: 'Måste', 1: 'Helst', '-1': 'Helst inte', '-2': 'Får inte' };
  const ELEV = { bredvid: 'bredvid', nara: 'nära', grupp: 'i samma grupp som' };
  const PLATS = { fram: 'långt fram', bak: 'långt bak', rad: 'på rad', kateder: 'nära katedern', fonster: 'på fönstersidan', dorr: 'nära dörren' };
  const KON = Klasser.KON;
  const BREDVID = 108, NARA = 200;             // centimeter mellan bänkarnas mitt. Nära = bänkarna runt omkring
  let app, nr = 0, filter = 'alla';
  const ny = { a: '', niva: '-2', vad: 'bredvid', b: '', fran: 1, till: 2 };

  const S = () => app.S();
  const elev = id => app.elever().find(e => e.id === id);
  const lista = () => (S().regler[S().rot] ||= []);
  const egna = () => lista().filter(r => elev(r.a) && (!ELEV[r.vad] || elev(r.b)));

  /* Märkningar: en regel för alla elever med samma märkning. [vad, 1 = ska, -1 = ska inte, text] */
  const VERKAN = {
    nara: ['nara', -1, 'Sitter inte nära varandra'], bredvid: ['bredvid', -1, 'Sitter inte bredvid varandra'], grupp: ['grupp', -1, 'Inte i samma grupp'],
    fram: ['fram', 1, 'Sitter långt fram'], bak: ['bak', 1, 'Sitter långt bak'], kateder: ['kateder', 1, 'Sitter nära katedern'],
    ejfonster: ['fonster', -1, 'Inte på fönstersidan'], ejdorr: ['dorr', -1, 'Inte nära dörren'], ejbak: ['bak', -1, 'Inte långt bak']
  };
  const marken = () => (S().marken[S().rot] ||= []), onskemal = () => (S().onskemal[S().rot] ||= []);
  const giltigaOnskemal = () => onskemal().filter(o => elev(o.a) && (!ELEV[o.vad] || elev(o.b)));
  const nummer = text => { let h = 7; for (const c of text) h = (h * 131 + c.charCodeAt(0)) % 35184372088777; return -h; };   // samma text ger alltid samma nummer, så att godkända avsteg känns igen
  const vilka = r => ELEV[r.vad] ? [r.a, r.b].sort().join('|') : r.a, sak = r => r.vad + '|' + vilka(r);
  function urMarken() {                        // märkningarna utskrivna som vanliga regler
    return marken().filter(m => VERKAN[m.verkan]).flatMap(m => {
      const [vad, sida] = VERKAN[m.verkan], niva = sida * (m.alltid ? 2 : 1), med = m.elever.filter(elev), rad = (a, b) => ({ id: nummer([m.id, m.verkan, a, b].join('|')), a, niva, vad, ...(b ? { b } : {}), marke: m.id });
      return ELEV[vad] ? med.flatMap((a, i) => med.slice(i + 1).map(b => rad(a, b))) : med.map(a => rad(a));
    });
  }
  function motsager(r, q) {                    // går reglerna r och q inte att uppfylla samtidigt?
    if (!!ELEV[r.vad] !== !!ELEV[q.vad] || vilka(r) !== vilka(q)) return false;
    if (r.niva * q.niva < 0) { const [ja, nej] = r.niva > 0 ? [r, q] : [q, r]; return ja.vad === nej.vad || (ja.vad === 'bredvid' && nej.vad === 'nara'); }
    return r.niva > 0 && !ELEV[r.vad] && r.vad !== q.vad && ['fram', 'bak', 'rad'].includes(r.vad) && ['fram', 'bak', 'rad'].includes(q.vad);
  }
  const somRegel = o => ({ id: o.id, a: o.a, niva: 1, vad: o.vad, ...(o.b ? { b: o.b } : {}), onskan: true });
  /* Alla regler som gäller. Säger de emot varandra vinner lärarens egen regel, sedan märkningen och sist önskemålet. */
  function giltiga() {
    const ut = egna(), nya = r => !ut.some(q => sak(q) === sak(r) || motsager(q, r));
    urMarken().sort((a, b) => Math.abs(b.niva) - Math.abs(a.niva)).forEach(r => { if (nya(r)) ut.push(r); });
    giltigaOnskemal().filter(o => o.ok).map(somRegel).forEach(r => { if (nya(r)) ut.push(r); });
    return ut;
  }
  const krock = o => [...egna(), ...urMarken()].some(r => motsager(r, somRegel(o)));
  const provsal = () => !!S().rum.find(r => r.id === S().rumId)?.provAv;
  const galler = () => provsal() ? giltiga().filter(r => !r.onskan && !(ELEV[r.vad] && r.niva > 0)) : giltiga();     // vid prov räknas inga önskemål, och ingen behöver sitta ihop
  const forElev = id => giltiga().filter(r => r.a === id || (ELEV[r.vad] && r.b === id));
  function text(r, sedd = r.a) {
    const vad = ELEV[r.vad] ? `${ELEV[r.vad]} ${elev(sedd === r.a ? r.b : r.a).namn}` : r.vad === 'rad' ? (r.fran === r.till ? `på rad ${r.fran}` : `på rad ${r.fran} till ${r.till}`) : PLATS[r.vad];
    return `${NIVA[r.niva]} ${vad}`;
  }

  const kalla = r => r.onskan ? 'önskemål' : r.marke ? marken().find(m => m.id === r.marke)?.namn || '' : '';     // var regeln kommer ifrån

  /* ---------- Räkna ----------
     sal = { bankar: [{ id, x, y, par, rad, fonster, dorr, kateder }], rader, finns: { fonster, dorr, kateder } } */
  function platsOk(r, b, sal) {                // true, false, eller null om regeln inte går att pröva i den här salen
    if (r.vad in sal.finns && !sal.finns[r.vad]) return null;
    const traff = r.vad === 'fram' ? b.rad <= 2 : r.vad === 'bak' ? b.rad >= sal.rader - 1 : r.vad === 'rad' ? b.rad >= r.fran && b.rad <= r.till : b[r.vad];
    return r.niva > 0 ? traff : !traff;
  }
  function parOk(r, b, c) { const inom = r.vad === 'grupp' ? !!b.grupp && b.grupp === c.grupp : Math.hypot(b.x - c.x, b.y - c.y) < (r.vad === 'nara' ? NARA : BREDVID); return r.niva > 0 ? inom : !inom; }
  const pos = (sal, sitter) => Object.fromEntries(sal.bankar.filter(b => sitter[b.id]).map(b => [sitter[b.id].id, b]));
  function bryts(r, p, sal) { const b = p[r.a], c = p[r.b]; return ELEV[r.vad] ? !!(b && c && !parOk(r, b, c)) : !!b && platsOk(r, b, sal) === false; }
  const avsteg = (sal, sitter) => { const p = pos(sal, sitter); return galler().filter(r => bryts(r, p, sal)); };
  function likaPar(sal, sitter) {              // bänkpar med två flickor eller två pojkar
    const g = {}; sal.bankar.forEach(b => { if (b.par) (g[b.par] ||= []).push(sitter[b.id]?.kon); });
    return Object.values(g).filter(k => ['f', 'p'].some(x => k.filter(y => y === x).length > Math.max(1, k.length / 2))).length;
  }
  function provaBank(e, b, sal, sitter) {      // hur skulle eleven ha det på den här bänken, om alla andra sitter kvar?
    const p = pos(sal, sitter); Object.keys(p).forEach(i => { if (p[i] === b) delete p[i]; }); p[e.id] = b;
    const br = galler().filter(r => (r.a === e.id || r.b === e.id) && bryts(r, p, sal)); return br.some(r => Math.abs(r.niva) === 2) ? 2 : br.length ? 1 : 0;
  }

  /* ---------- Vid prov ----------
     Eleverna har en siffra från 1 till 5, och läraren bestämmer vad den betyder. Helst sitter olika siffror nära varandra.
     Lärarens val för klassen: { olika: true eller false, fram: [siffror], bak: [siffror] } */
  const siffror = () => (S().siffror[S().rot] ||= {}), provval = () => (S().prov[S().rot] ||= { olika: true, fram: [], bak: [] });
  const SKILLNAD = [12, 6, 2, 0, 0], PROVNARA = 160;        // kostnad när siffrorna skiljer 0, 1, 2 ... och hur nära (cm) bänkarna räknas som grannar
  function provmodell(sal, alla) {
    const B = sal.bankar, val = provval(), s = alla.map(e => siffror()[e.id] || 0), nara = [];
    const egen = alla.map(e => galler().some(r => r.a === e.id && !ELEV[r.vad] && (r.niva > 0 || ['fram', 'bak', 'rad'].includes(r.vad))));   // en egen regel om platsen går före
    B.forEach((a, i) => B.forEach((b, j) => { const l = Math.hypot(a.x - b.x, a.y - b.y); if (j > i && l < NARA) nara.push([i, j, l < PROVNARA ? 1 : .5]); }));
    return vem => {
      let k = 0;
      if (val.olika) for (const [x, y, w] of nara) { const a = s[vem[x]], b = s[vem[y]]; if (a && b) k += SKILLNAD[Math.abs(a - b)] * w; }
      if (val.fram.length || val.bak.length) vem.forEach((n, i) => { if (n < 0 || !s[n] || egen[n]) return; if (val.fram.includes(s[n])) k += 40 * (B[i].rad - 1); else if (val.bak.includes(s[n])) k += 40 * (sal.rader - B[i].rad); });
      return k;
    };
  }
  function likaSiffror(sal, sitter) {          // grannar som har samma siffra
    const B = sal.bankar.filter(b => siffror()[sitter[b.id]?.id]), s = b => siffror()[sitter[b.id].id]; let n = 0;
    if (provval().olika) B.forEach((a, i) => B.forEach((b, j) => { if (j > i && s(a) === s(b) && Math.hypot(a.x - b.x, a.y - b.y) < PROVNARA) n++; })); return n;
  }

  /* Vad en placering kostar. alla[n] är eleverna, vem[bänk] = n eller -1, var_[n] = bänk. */
  function modell(sal, alla, regler, nu, prov) {
    const B = sal.bankar, nr = new Map(alla.map((e, i) => [e.id, i]));
    const reg = regler.filter(r => nr.has(r.a) && (!ELEV[r.vad] || nr.has(r.b))).map(r => {
      const pris = Math.abs(r.niva) === 2 ? 200 : 20;
      return ELEV[r.vad] ? { a: nr.get(r.a), b: nr.get(r.b), pris, m: B.map(x => B.map(y => parOk(r, x, y))) } : { a: nr.get(r.a), pris, ok: B.map(x => platsOk(r, x, sal) !== false) };
    });
    const parvis = Object.values(B.reduce((g, b, i) => { if (b.par) (g[b.par] ||= []).push(i); return g; }, {})).flatMap(g => g.flatMap((x, i) => g.slice(i + 1).map(y => [x, y])));
    const forut = new Set(app.grannarForut()), varva = S().varva[S().rot];
    if (nu) parvis.forEach(([x, y]) => { const a = nu[B[x].id], b = nu[B[y].id]; if (a && b) forut.add(app.parNamn(a, b)); });   // alla får ny plats: helst också ny granne
    return {
      regler: var_ => { let k = 0; for (const r of reg) if (r.ok ? !r.ok[var_[r.a]] : !r.m[var_[r.a]][var_[r.b]]) k += r.pris; return k; },
      par: prov ? provmodell(sal, alla) : vem => {        // vid prov räknas siffrorna i stället för bänkkamrater
        let k = 0;
        for (const [x, y] of parvis) {
          const a = vem[x], b = vem[y];
          if ((a < 0) !== (b < 0)) { k += 5; continue; }                          // ingen ska bli ensam i sitt bänkpar
          if (a < 0) continue;
          if (varva && alla[a].kon === alla[b].kon && (alla[a].kon === 'f' || alla[a].kon === 'p')) k += 3;
          if (forut.size && forut.has(app.parNamn(alla[a].id, alla[b].id))) k += 8;   // de satt bredvid varandra i en sparad placering
        }
        return k;
      }
    };
  }

  /* Rätta med få flyttar: byt plats på två i taget och gå vidare med de 40 bästa förslagen, högst sex byten.
     Regler väger tyngst, sedan antalet elever som får flytta och sist bänkkamraterna. Låsta elever sitter kvar.
     godkanda = regler som läraren har godkänt att placeringen bryter mot. */
  function ratta(sal, plats, lasta, godkanda, prov) {
    const B = sal.bankar, alla = app.elever().filter(e => B.some(b => plats[b.id] === e.id)), m = modell(sal, alla, galler().filter(r => !godkanda.includes(r.id)), null, prov);
    const start = B.map(b => alla.findIndex(e => e.id === plats[b.id])), fria = B.map((_, i) => i).filter(i => start[i] < 0 || lasta[alla[start[i]].id] !== B[i].id);
    const prova = vem => { const var_ = []; let flytt = 0; vem.forEach((n, i) => { if (n >= 0) { var_[n] = i; if (start[i] !== n) flytt++; } }); const r = m.regler(var_); return { vem, r, flytt, k: r + flytt * 2 + m.par(vem) * .1 }; };
    let bast = prova(start), lage = [bast], stilla = 0; const sett = new Set([start.join()]);
    for (let steg = 0; steg < 6 && stilla < 2 && lage.length; steg++) {
      const nya = [];
      for (const l of lage) for (let i = 0; i < fria.length; i++) for (let j = i + 1; j < fria.length; j++) {
        const x = fria[i], y = fria[j]; if (l.vem[x] < 0 && l.vem[y] < 0) continue;
        const vem = [...l.vem]; [vem[x], vem[y]] = [vem[y], vem[x]]; const id = vem.join(); if (sett.has(id)) continue; sett.add(id); nya.push(prova(vem));
      }
      lage = nya.sort((a, b) => a.k - b.k).slice(0, 40);
      if (lage[0] && lage[0].k < bast.k - 1e-9) { bast = lage[0]; stilla = 0; } else stilla++;
      if (bast.r === 0 && bast.flytt <= steg + 2) break;                           // färre flyttar går inte
    }
    if (bast.r >= prova(start).r) return null;
    return { plats: Object.fromEntries(bast.vem.map((n, i) => [B[i].id, n]).filter(([, n]) => n >= 0).map(([b, n]) => [b, alla[n].id])), flyttade: alla.filter((_, n) => bast.vem.indexOf(n) !== start.indexOf(n)) };
  }

  /* Hitta en så bra placering som möjligt. Börja slumpmässigt och byt plats på två i taget.
     Varje avsteg kostar poäng: måste 200, helst 20, samma granne som förut 8, ensam i ett par 5, två lika i ett par 3, samma bänk som nu 100 (bara när alla ska få ny plats). I början godtas även sämre byten, mot slutet bara bättre. */
  function placera(sal, lasta, nyplats, nu, prov) {  // alla får en plats, även de som är borta i dag
    const blanda = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const har = app.elever(), fast = {}, B = sal.bankar;
    har.forEach(e => { const i = B.findIndex(b => b.id === lasta[e.id]); if (i >= 0) fast[i] = e; });
    const lediga = B.map((_, i) => i).filter(i => !fast[i]);
    let kvar = blanda(har.filter(e => !Object.values(fast).includes(e))).sort((a, b) => (forElev(b.id).length > 0) - (forElev(a.id).length > 0));
    const utan = Math.max(0, kvar.length - lediga.length); kvar = kvar.slice(0, lediga.length);
    const alla = [...Object.values(fast), ...kvar], m = modell(sal, alla, galler(), nyplats ? nu : null, prov);
    const plats0 = new Map(alla.map((e, i) => [e.id, i])), fram = new Set([...lediga].sort((a, b) => B[a].rad - B[b].rad).slice(0, kvar.length)), nf = alla.length - kvar.length;
    const forr = nyplats ? alla.map((e, i) => i < nf ? -1 : B.findIndex(b => nu[b.id] === e.id)) : [];      // bänken eleven har nu
    const kostnad = (vem, var_) => {
      let k = m.regler(var_) + m.par(vem);
      for (let i = nf; i < alla.length; i++) { if (!fram.has(var_[i])) k += 4; if (nyplats && var_[i] === forr[i]) k += 100; }   // tomma bänkar hamnar helst längst bak
      return k;
    };
    let bast = null, bastK = Infinity;
    for (let omg = 0; omg < 4 && bastK > 0; omg++) {
      const vem = B.map(() => -1), var_ = [];
      Object.entries(fast).forEach(([i, e]) => { const n = plats0.get(e.id); vem[i] = n; var_[n] = +i; });
      const s = [...blanda([...fram]), ...lediga.filter(i => !fram.has(i))]; kvar.forEach((e, j) => { const n = plats0.get(e.id); vem[s[j]] = n; var_[n] = s[j]; });
      let k = kostnad(vem, var_); const N = 12000;
      if (k < bastK) { bastK = k; bast = [...vem]; }
      if (lediga.length > 1) for (let i = 0; i < N && k > 0; i++) {
        const T = 80 * Math.pow(.005, i / N), x = lediga[Math.floor(Math.random() * lediga.length)], y = lediga[Math.floor(Math.random() * lediga.length)];
        if (x === y || (vem[x] < 0 && vem[y] < 0)) continue;
        const byt = () => { [vem[x], vem[y]] = [vem[y], vem[x]]; if (vem[x] >= 0) var_[vem[x]] = x; if (vem[y] >= 0) var_[vem[y]] = y; };
        byt(); const k2 = kostnad(vem, var_);
        if (k2 <= k || Math.random() < Math.exp((k - k2) / T)) { k = k2; if (k < bastK) { bastK = k; bast = [...vem]; } } else byt();
      }
    }
    const ut = {}; (bast || []).forEach((n, i) => { if (n >= 0) ut[B[i].id] = alla[n].id; });
    return { plats: ut, utan };
  }

  /* ---------- Visa ---------- */
  const val = (v, t, nu) => `<option value="${v}" ${String(v) === String(nu) ? 'selected' : ''}>${t}</option>`;
  function byggare() {                         // meningen man fyller i
    const esc = app.esc, namn = nu => `<option value="">Välj elev</option>` + app.elever().map(e => val(e.id, esc(e.namn), nu)).join('');
    const rad = n => `<select class="falt kort" data-r="${n}" aria-label="${n === 'fran' ? 'Från rad' : 'Till rad'}">${[1, 2, 3, 4, 5, 6].map(i => val(i, i, ny[n])).join('')}</select>`;
    const klar = ny.a && (!ELEV[ny.vad] || (ny.b && ny.b !== ny.a));
    return `<div class="mening"><select class="falt" data-r="a" aria-label="Elev">${namn(ny.a)}</select>
      <select class="falt" data-r="niva" aria-label="Hur viktigt">${[-2, -1, 1, 2].map(v => val(v, NIVA[v].toLowerCase(), ny.niva)).join('')}</select><span>sitta</span>
      <select class="falt" data-r="vad" aria-label="Var"><optgroup label="En annan elev">${Object.entries(ELEV).map(([v, t]) => val(v, t, ny.vad)).join('')}</optgroup><optgroup label="En plats i salen">${Object.entries(PLATS).map(([v, t]) => val(v, t, ny.vad)).join('')}</optgroup></select>
      ${ELEV[ny.vad] ? `<select class="falt" data-r="b" aria-label="Annan elev">${namn(ny.b)}</select>` : ny.vad === 'rad' ? `${rad('fran')}<span>till</span>${rad('till')}` : ''}
      <button class="pt-knapp" type="button" data-r-spara ${klar ? '' : 'disabled'}>Lägg till</button></div>`;
  }
  const brickor = id => forElev(id).filter(r => !r.marke && !r.onskan).map(r => `<button type="button" class="bricka ${r.niva > 0 ? 'ja' : 'nej'} ${Math.abs(r.niva) === 2 ? 'stark' : ''}" data-bort="${r.id}" aria-label="Ta bort regeln: ${app.esc(text(r, id))}">${app.esc(text(r, id))} <span aria-hidden="true">✕</span></button>`).join('');

  function koppla(el, efter) {
    el.addEventListener('change', e => { const f = e.target.dataset.r; if (!f) return; ny[f] = ['fran', 'till'].includes(f) ? +e.target.value : e.target.value; if (ny.till < ny.fran) ny[f === 'fran' ? 'till' : 'fran'] = ny[f]; efter(); el.querySelector(`[data-r="${f}"]`)?.focus(); });
    el.addEventListener('click', e => {
      const bort = e.target.closest('[data-bort]'), spara = e.target.closest('[data-r-spara]');
      if (bort) { app.minns(); S().regler[S().rot] = lista().filter(r => r.id !== +bort.dataset.bort); efter(); }
      if (spara) {
        const a = ny.a, r = { id: Date.now() * 100 + (++nr % 100), a, niva: +ny.niva, vad: ny.vad };
        if (ELEV[ny.vad]) r.b = ny.b; if (ny.vad === 'rad') { r.fran = ny.fran; r.till = ny.till; }
        const samma = q => q.vad === r.vad && (ELEV[r.vad] ? (q.a === r.a && q.b === r.b) || (q.a === r.b && q.b === r.a) : q.a === r.a);
        app.minns(); S().regler[S().rot] = [...lista().filter(q => !samma(q)), r]; ny.b = ''; efter();   // en ny regel om samma sak ersätter den gamla
      }
    });
  }

  function rita() {
    $('r-dolt').hidden = S().oppet; $('r-inne').hidden = !S().oppet;
    if (!S().oppet || S().flik !== 'regler') { ['r-ny', 'r-lista', 'r-prov', 'r-marken', 'r-onskemal'].forEach(id => $(id).innerHTML = ''); return; }     // reglerna finns inte ens på sidan förrän läraren öppnar dem
    const pv = provval(), knappar = (del, namn) => `<div class="sifferrad"><span id="r-${del}">${namn}</span><div role="group" aria-labelledby="r-${del}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="siffra" data-prov="${del}" data-n="${n}" aria-pressed="${pv[del].includes(n)}">${n}</button>`).join('')}</div></div>`;
    $('r-prov').innerHTML = `<label class="kryss"><input type="checkbox" id="r-olika" ${pv.olika ? 'checked' : ''}> Olika siffror nära varandra, samma siffra långt ifrån</label>${knappar('fram', 'Samla långt fram')}${knappar('bak', 'Samla långt bak')}`;
    const esc = app.esc, alla = app.elever(), med = alla.filter(e => forElev(e.id).length || marken().some(m => m.elever.includes(e.id))), utanKon = alla.filter(e => !e.kon);
    if (filter === 'kon' && !utanKon.length) filter = 'alla';
    const visa = filter === 'med' ? med : filter === 'kon' ? utanKon : alla;
    $('r-ny').innerHTML = byggare(); ritaMarken(); ritaOnskemal();
    $('r-filter').innerHTML = [['alla', `Alla ${alla.length}`], ['med', `Med regler ${med.length}`], ...(utanKon.length ? [['kon', `Utan flicka/pojke ${utanKon.length}`]] : [])].map(([v, t]) => `<button class="pt-pill" type="button" data-f="${v}" aria-pressed="${v === filter}">${t}</button>`).join('');
    $('r-varva').checked = !!S().varva[S().rot];
    $('r-lista').innerHTML = visa.map(e => `<li><button type="button" class="namnknapp" data-valj="${e.id}" title="Skriv en regel för ${esc(e.namn)}">${esc(e.namn)}</button><select class="falt" data-kon="${e.id}" aria-label="Flicka eller pojke, ${esc(e.namn)}">${Object.entries(KON).map(([v, t]) => val(v, t, e.kon || '')).join('')}</select><select class="falt" data-siffra="${e.id}" aria-label="Siffra vid prov, ${esc(e.namn)}">${val('', 'Siffra', siffror()[e.id] || '')}${[1, 2, 3, 4, 5].map(n => val(n, n, siffror()[e.id] || '')).join('')}</select><div class="brickor">${marken().map(m => `<button type="button" class="marke" data-marke="${m.id}" data-elev="${e.id}" aria-pressed="${m.elever.includes(e.id)}">${esc(m.namn)}</button>`).join('')}${brickor(e.id)}</div></li>`).join('') || '<li class="pt-muted">Ingen elev har någon regel än.</li>';
  }
  function ritaMarken() {
    const esc = app.esc;
    $('r-marken').innerHTML = marken().map(m => `<div class="markrad" data-id="${m.id}"><input class="falt" data-m="namn" value="${esc(m.namn)}" maxlength="20" aria-label="Märkningens namn">
      <select class="falt" data-m="verkan" aria-label="Vad ${esc(m.namn)} betyder">${Object.entries(VERKAN).map(([v, [, , t]]) => val(v, t, m.verkan)).join('')}</select>
      <select class="falt" data-m="alltid" aria-label="Hur viktigt">${val('', 'helst', m.alltid ? '1' : '')}${val('1', 'alltid', m.alltid ? '1' : '')}</select>
      <button type="button" class="bort" data-mbort aria-label="Ta bort märkningen ${esc(m.namn)}">✕</button></div>`).join('') + '<button class="pt-knapp pt-knapp--sekundar" type="button" data-mny>Ny märkning</button>';
  }
  const nyOnskan = { a: '', vad: 'bredvid', b: '' };
  function ritaOnskemal() {
    const esc = app.esc, namn = nu => '<option value="">Välj elev</option>' + app.elever().map(e => val(e.id, esc(e.namn), nu)).join(''), o = nyOnskan, klar = elev(o.a) && (!ELEV[o.vad] || (elev(o.b) && o.b !== o.a)), alla = giltigaOnskemal();
    $('r-onskemal').innerHTML = `<div class="mening"><select class="falt" data-o="a" aria-label="Elev">${namn(o.a)}</select><span>vill sitta</span>
      <select class="falt" data-o="vad" aria-label="Var"><optgroup label="En annan elev">${Object.entries(ELEV).map(([v, t]) => val(v, t, o.vad)).join('')}</optgroup><optgroup label="En plats i salen">${Object.entries(PLATS).filter(([v]) => v !== 'rad').map(([v, t]) => val(v, t, o.vad)).join('')}</optgroup></select>
      ${ELEV[o.vad] ? `<select class="falt" data-o="b" aria-label="Annan elev">${namn(o.b)}</select>` : ''}<button class="pt-knapp pt-knapp--sekundar" type="button" data-ony ${klar ? '' : 'disabled'}>Lägg till</button></div>
      <ul class="onskelista">${alla.map(q => {
        const bada = ELEV[q.vad] && alla.some(x => x.a === q.b && x.b === q.a), emot = krock(q);
        return `<li data-id="${q.id}"><span><b>${esc(elev(q.a).namn)}</b> ${ELEV[q.vad] ? ELEV[q.vad] + ' ' + esc(elev(q.b).namn) : PLATS[q.vad]}${bada ? '<small>Båda vill</small>' : ''}${emot ? '<small class="emot">Räknas inte, krockar med en regel</small>' : ''}</span><button type="button" class="pt-pill" data-ook aria-pressed="${q.ok}">${q.ok ? 'Godkänt' : 'Godkänn'}</button><button type="button" class="bort" data-obort aria-label="Ta bort önskemålet från ${esc(elev(q.a).namn)}">✕</button></li>`; }).join('')}</ul>`;
  }
  function kopplaMarken() {
    const nytt = () => Date.now() * 100 + (++nr % 100), iRad = e => +e.target.closest('[data-id]')?.dataset.id;
    $('r-marken').addEventListener('change', e => {
      const m = marken().find(x => x.id === iRad(e)), f = e.target.dataset.m; if (!m || !f) return; app.minns();
      if (f === 'namn') m.namn = e.target.value.trim() || m.namn; else if (f === 'alltid') m.alltid = !!e.target.value; else m[f] = e.target.value;
      app.rita(); $('r-marken').querySelector(`[data-id="${m.id}"] [data-m="${f}"]`)?.focus();
    });
    $('r-marken').addEventListener('click', e => {
      if (e.target.closest('[data-mny]')) { app.minns(); const finns = marken().some(m => m.namn === 'Pratsam'), m = { id: nytt(), namn: finns ? 'Ny märkning' : 'Pratsam', verkan: 'nara', alltid: false, elever: [] }; marken().push(m); app.rita(); $('r-marken').querySelector(`[data-id="${m.id}"] input`).select(); }
      if (e.target.closest('[data-mbort]')) { app.minns(); S().marken[S().rot] = marken().filter(m => m.id !== iRad(e)); app.rita(); }
    });
    $('r-lista').addEventListener('click', e => {
      const b = e.target.closest('[data-marke]'); if (!b) return; app.minns(); const m = marken().find(x => x.id === +b.dataset.marke), id = b.dataset.elev;
      m.elever = m.elever.includes(id) ? m.elever.filter(x => x !== id) : [...m.elever, id]; app.rita(); $('r-lista').querySelector(`[data-marke="${m.id}"][data-elev="${id}"]`)?.focus();
    });
    $('r-onskemal').addEventListener('change', e => { const f = e.target.dataset.o; if (!f) return; nyOnskan[f] = e.target.value; ritaOnskemal(); $('r-onskemal').querySelector(`[data-o="${f}"]`)?.focus(); });
    $('r-onskemal').addEventListener('click', e => {
      const o = nyOnskan, id = iRad(e), hittad = onskemal().find(x => x.id === id);
      if (e.target.closest('[data-ony]')) { const ny_ = { id: nytt(), a: o.a, vad: o.vad, ...(ELEV[o.vad] ? { b: o.b } : {}), ok: false }; app.minns(); S().onskemal[S().rot] = [...onskemal().filter(x => !(x.a === ny_.a && x.vad === ny_.vad && x.b === ny_.b)), ny_]; o.a = o.b = ''; app.rita(); $('r-onskemal').querySelector('[data-o="a"]').focus(); }
      if (hittad && e.target.closest('[data-ook]')) { app.minns(); hittad.ok = !hittad.ok; app.rita(); $('r-onskemal').querySelector(`[data-id="${id}"] [data-ook]`)?.focus(); }
      if (hittad && e.target.closest('[data-obort]')) { app.minns(); S().onskemal[S().rot] = onskemal().filter(x => x !== hittad); app.rita(); }
    });
  }
  function start(a) {
    app = a; koppla($('r-ny'), app.rita); koppla($('r-lista'), app.rita);
    kopplaMarken();
    $('r-oppna').onclick = () => { S().oppet = true; app.rita(); };
    $('r-dolj').onclick = () => { S().oppet = false; app.rita(); };
    $('r-lista').addEventListener('change', e => { const id = e.target.dataset.siffra; if (!elev(id)) return; app.minns(); if (e.target.value) siffror()[id] = +e.target.value; else delete siffror()[id]; app.rita(); $('r-lista').querySelector(`[data-siffra="${id}"]`)?.focus(); });
    $('r-prov').addEventListener('change', e => { if (e.target.id === 'r-olika') { app.minns(); provval().olika = e.target.checked; app.rita(); $('r-olika').focus(); } });
    $('r-prov').addEventListener('click', e => {
      const b = e.target.closest('[data-prov]'); if (!b) return; app.minns();
      const n = +b.dataset.n, del = b.dataset.prov, v = provval(), hade = v[del].includes(n); ['fram', 'bak'].forEach(d => v[d] = v[d].filter(x => x !== n)); if (!hade) v[del].push(n);   // en siffra kan bara samlas på ett ställe
      app.rita(); $('r-prov').querySelector(`[data-prov="${del}"][data-n="${n}"]`).focus();
    });
    $('r-filter').onclick = e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; rita(); } };
    $('r-varva').onchange = e => { app.minns(); S().varva[S().rot] = e.target.checked; app.rita(); };
    $('r-lista').addEventListener('change', e => { const id = e.target.dataset.kon; if (elev(id)) { Klasser.andraElev(S().klass, id, { kon: e.target.value }); $('r-lista').querySelector(`[data-kon="${id}"]`)?.focus(); } });
    $('r-lista').addEventListener('click', e => { const b = e.target.closest('[data-valj]'); if (b) { ny.a = b.dataset.valj; rita(); $('r-ny').scrollIntoView({ block: 'center' }); $('r-ny').querySelector('[data-r="niva"]').focus({ preventScroll: true }); } });
  }
  return { kalla, start, rita, valj: id => { ny.a = id; filter = 'alla'; }, text, forElev, avsteg, likaPar, provaBank, placera, ratta, likaSiffror, siffra: id => siffror()[id], harSiffror: () => app.elever().some(e => siffror()[e.id]), finns: () => giltiga().length > 0, arElev: r => !!ELEV[r.vad] };
})();
