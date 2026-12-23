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
  const lista = () => (S().regler[S().klass] ||= []);
  const giltiga = () => lista().filter(r => elev(r.a) && (!ELEV[r.vad] || elev(r.b)));
  const forElev = id => giltiga().filter(r => r.a === id || (ELEV[r.vad] && r.b === id));
  function text(r, sedd = r.a) {
    const vad = ELEV[r.vad] ? `${ELEV[r.vad]} ${elev(sedd === r.a ? r.b : r.a).namn}` : r.vad === 'rad' ? (r.fran === r.till ? `på rad ${r.fran}` : `på rad ${r.fran} till ${r.till}`) : PLATS[r.vad];
    return `${NIVA[r.niva]} ${vad}`;
  }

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
  const avsteg = (sal, sitter) => { const p = pos(sal, sitter); return giltiga().filter(r => bryts(r, p, sal)); };
  function likaPar(sal, sitter) {              // bänkpar med två flickor eller två pojkar
    const g = {}; sal.bankar.forEach(b => { if (b.par) (g[b.par] ||= []).push(sitter[b.id]?.kon); });
    return Object.values(g).filter(k => ['f', 'p'].some(x => k.filter(y => y === x).length > Math.max(1, k.length / 2))).length;
  }
  function provaBank(e, b, sal, sitter) {      // hur skulle eleven ha det på den här bänken, om alla andra sitter kvar?
    const p = pos(sal, sitter); Object.keys(p).forEach(i => { if (p[i] === b) delete p[i]; }); p[e.id] = b;
    const br = forElev(e.id).filter(r => bryts(r, p, sal)); return br.some(r => Math.abs(r.niva) === 2) ? 2 : br.length ? 1 : 0;
  }

  /* Hitta en så bra placering som möjligt. Börja slumpmässigt och byt plats på två i taget.
     Varje avsteg kostar poäng: måste 200, helst 20, samma granne som förut 8, ensam i ett par 5, två lika i ett par 3. I början godtas även sämre byten, mot slutet bara bättre. */
  function placera(sal, lasta) {               // alla får en plats, även de som är borta i dag
    const blanda = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const har = app.elever(), fast = {}, B = sal.bankar;
    har.forEach(e => { const i = B.findIndex(b => b.id === lasta[e.id]); if (i >= 0) fast[i] = e; });
    const lediga = B.map((_, i) => i).filter(i => !fast[i]);
    let kvar = blanda(har.filter(e => !Object.values(fast).includes(e))).sort((a, b) => (forElev(b.id).length > 0) - (forElev(a.id).length > 0));
    const utan = Math.max(0, kvar.length - lediga.length); kvar = kvar.slice(0, lediga.length);
    const alla = [...Object.values(fast), ...kvar], plats0 = new Map(alla.map((e, i) => [e.id, i]));
    const reg = giltiga().filter(r => plats0.has(r.a) && (!ELEV[r.vad] || plats0.has(r.b))).map(r => {
      const pris = Math.abs(r.niva) === 2 ? 200 : 20;
      return ELEV[r.vad] ? { a: plats0.get(r.a), b: plats0.get(r.b), pris, m: B.map(x => B.map(y => parOk(r, x, y))) } : { a: plats0.get(r.a), pris, ok: B.map(x => platsOk(r, x, sal) !== false) };
    });
    const parvis = Object.values(B.reduce((g, b, i) => { if (b.par) (g[b.par] ||= []).push(i); return g; }, {})).flatMap(g => g.flatMap((x, i) => g.slice(i + 1).map(y => [x, y])));
    const forut = app.grannarForut(), ihop = (a, b) => forut.has(app.parNamn(alla[a].id, alla[b].id));
    const varva = S().varva[S().klass], fram = new Set([...lediga].sort((a, b) => B[a].rad - B[b].rad).slice(0, kvar.length)), nf = alla.length - kvar.length;
    const kostnad = (vem, var_) => {
      let k = 0;
      for (const r of reg) if (r.ok ? !r.ok[var_[r.a]] : !r.m[var_[r.a]][var_[r.b]]) k += r.pris;
      if (varva) for (const [x, y] of parvis) { const a = vem[x], b = vem[y]; if (a >= 0 && b >= 0 && alla[a].kon === alla[b].kon && (alla[a].kon === 'f' || alla[a].kon === 'p')) k += 3; }
      for (const [x, y] of parvis) {
        if ((vem[x] < 0) !== (vem[y] < 0)) k += 5;                                // ingen ska bli ensam i sitt bänkpar
        else if (forut.size && vem[x] >= 0 && ihop(vem[x], vem[y])) k += 8;       // de satt bredvid varandra i en sparad placering
      }
      for (let i = nf; i < alla.length; i++) if (!fram.has(var_[i])) k += 4;       // tomma bänkar hamnar helst längst bak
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
  function byggare(fast) {                     // meningen man fyller i. fast = elevens id när eleven redan är vald
    const esc = app.esc, namn = nu => `<option value="">Välj elev</option>` + app.elever().filter(e => e.id !== fast).map(e => val(e.id, esc(e.namn), nu)).join('');
    const rad = n => `<select class="falt kort" data-r="${n}" aria-label="${n === 'fran' ? 'Från rad' : 'Till rad'}">${[1, 2, 3, 4, 5, 6].map(i => val(i, i, ny[n])).join('')}</select>`;
    const klar = (fast || ny.a) && (!ELEV[ny.vad] || (ny.b && ny.b !== (fast || ny.a)));
    return `<div class="mening">${fast ? '' : `<select class="falt" data-r="a" aria-label="Elev">${namn(ny.a)}</select>`}
      <select class="falt" data-r="niva" aria-label="Hur viktigt">${[-2, -1, 1, 2].map(v => val(v, fast ? NIVA[v] : NIVA[v].toLowerCase(), ny.niva)).join('')}</select><span>sitta</span>
      <select class="falt" data-r="vad" aria-label="Var"><optgroup label="En annan elev">${Object.entries(ELEV).map(([v, t]) => val(v, t, ny.vad)).join('')}</optgroup><optgroup label="En plats i salen">${Object.entries(PLATS).map(([v, t]) => val(v, t, ny.vad)).join('')}</optgroup></select>
      ${ELEV[ny.vad] ? `<select class="falt" data-r="b" aria-label="Annan elev">${namn(ny.b)}</select>` : ny.vad === 'rad' ? `${rad('fran')}<span>till</span>${rad('till')}` : ''}
      <button class="pt-knapp" type="button" data-r-spara ${klar ? '' : 'disabled'}>Lägg till</button></div>`;
  }
  const brickor = id => forElev(id).map(r => `<button type="button" class="bricka ${r.niva > 0 ? 'ja' : 'nej'} ${Math.abs(r.niva) === 2 ? 'stark' : ''}" data-bort="${r.id}" aria-label="Ta bort regeln: ${app.esc(text(r, id))}">${app.esc(text(r, id))} <span aria-hidden="true">✕</span></button>`).join('');

  function koppla(el, fast, efter) {           // samma händelser i fliken Regler och i elevens panel
    el.addEventListener('change', e => { const f = e.target.dataset.r; if (!f) return; ny[f] = ['fran', 'till'].includes(f) ? +e.target.value : e.target.value; if (ny.till < ny.fran) ny[f === 'fran' ? 'till' : 'fran'] = ny[f]; efter(); el.querySelector(`[data-r="${f}"]`)?.focus(); });
    el.addEventListener('click', e => {
      const bort = e.target.closest('[data-bort]'), spara = e.target.closest('[data-r-spara]');
      if (bort) { app.minns(); S().regler[S().klass] = lista().filter(r => r.id !== +bort.dataset.bort); efter(); }
      if (spara) {
        const a = fast() || ny.a, r = { id: Date.now() * 100 + (++nr % 100), a, niva: +ny.niva, vad: ny.vad };
        if (ELEV[ny.vad]) r.b = ny.b; if (ny.vad === 'rad') { r.fran = ny.fran; r.till = ny.till; }
        const samma = q => q.vad === r.vad && (ELEV[r.vad] ? (q.a === r.a && q.b === r.b) || (q.a === r.b && q.b === r.a) : q.a === r.a);
        app.minns(); S().regler[S().klass] = [...lista().filter(q => !samma(q)), r]; ny.b = ''; efter();   // en ny regel om samma sak ersätter den gamla
      }
    });
  }

  function rita() {
    if (S().flik !== 'regler') return;
    const esc = app.esc, alla = app.elever(), med = alla.filter(e => forElev(e.id).length), utanKon = alla.filter(e => !e.kon);
    if (filter === 'kon' && !utanKon.length) filter = 'alla';
    const visa = filter === 'med' ? med : filter === 'kon' ? utanKon : alla;
    $('r-ny').innerHTML = byggare(null);
    $('r-filter').innerHTML = [['alla', `Alla ${alla.length}`], ['med', `Med regler ${med.length}`], ...(utanKon.length ? [['kon', `Utan flicka/pojke ${utanKon.length}`]] : [])].map(([v, t]) => `<button class="pt-pill" type="button" data-f="${v}" aria-pressed="${v === filter}">${t}</button>`).join('');
    $('r-varva').checked = !!S().varva[S().klass];
    $('r-lista').innerHTML = visa.map(e => `<li><button type="button" class="namnknapp" data-valj="${e.id}" title="Skriv en regel för ${esc(e.namn)}">${esc(e.namn)}</button><select class="falt" data-kon="${e.id}" aria-label="Flicka eller pojke, ${esc(e.namn)}">${Object.entries(KON).map(([v, t]) => val(v, t, e.kon || '')).join('')}</select><div class="brickor">${brickor(e.id)}</div></li>`).join('') || '<li class="pt-muted">Ingen elev har någon regel än.</li>';
  }
  function start(a) {
    app = a; koppla($('r-ny'), () => null, app.rita); koppla($('r-lista'), () => null, app.rita);
    $('r-filter').onclick = e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; rita(); } };
    $('r-varva').onchange = e => { app.minns(); S().varva[S().klass] = e.target.checked; app.rita(); };
    $('r-lista').addEventListener('change', e => { const id = e.target.dataset.kon; if (elev(id)) { Klasser.andraElev(S().klass, id, { kon: e.target.value }); $('r-lista').querySelector(`[data-kon="${id}"]`)?.focus(); } });
    $('r-lista').addEventListener('click', e => { const b = e.target.closest('[data-valj]'); if (b) { ny.a = b.dataset.valj; rita(); $('r-ny').scrollIntoView({ block: 'center' }); $('r-ny').querySelector('[data-r="niva"]').focus({ preventScroll: true }); } });
  }
  return { start, rita, byggare, brickor, koppla, text, forElev, avsteg, likaPar, provaBank, placera, arElev: r => !!ELEV[r.vad] };
})();
