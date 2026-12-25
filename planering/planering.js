/* Ritar planeringen och sparar den i webbläsaren. Själva beräkningen finns i schema.js. */
(() => {
  const NYCKEL = 'lv-planering', MINNE = Demo.minne;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const nyttId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const idag = () => new Date().toLocaleDateString('sv-SE');
  const TYP = { nytt: 'Nytt', ater: 'Plocka fram', laxa: 'Läxa' };

  let flik = 'vecka', vecka = null, ak = null, elevvy = false, fore = null;
  const oppna = new Set();                     // mål som är utfällda i Målen

  /* ---------- Läsa och spara ---------- */
  function las() { try { return granska(JSON.parse(MINNE.getItem(NYCKEL))); } catch { return null; } }
  const spara = () => MINNE.setItem(NYCKEL, JSON.stringify(data));

  /* En fil kan vara gammal eller ändrad för hand. Bara det som har rätt form släpps in. */
  function granska(d) {
    if (d?.typ !== 'lararverktyg-planering' || !Array.isArray(d.mal) || !Array.isArray(d.planer) || !d.planer.length) return null;
    const t = (v, max = 400) => String(v ?? '').slice(0, max), tal = (v, a, b, annars) => Number.isFinite(+v) && v !== null && v !== '' ? Math.min(b, Math.max(a, +v)) : annars;
    const arVecka = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v)) && Schema.mandag(v) === v, arId = v => typeof v === 'string' && /^[\w-]{1,80}$/.test(v);
    const objekt = (o, ok, gor) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([n, v]) => ok(n, v)).map(([n, v]) => [n, gor(v)]));
    const mal = d.mal.filter(m => arId(m?.id)).map(m => ({ id: m.id, ak: ['7', '8', '9'].includes(String(m.ak)) ? String(m.ak) : '7', omrade: t(m.omrade, 80) || 'Övrigt', namn: t(m.namn, 200) || 'Mål utan namn', takt: [.6, 1, 1.5].includes(m.takt) ? m.takt : 1,
      bygger: (Array.isArray(m.bygger) ? m.bygger : []).filter(arId), steg: (Array.isArray(m.steg) ? m.steg : []).filter(s => arId(s?.id)).map(s => ({ id: s.id, text: t(s.text), ex: t(s.ex, 1000) })) }));
    const planer = d.planer.filter(p => arId(p?.id) && arVecka(p.fran) && arVecka(p.till)).map(p => ({
      id: p.id, namn: t(p.namn, 60) || 'Plan', ak: ['7', '8', '9'].includes(String(p.ak)) ? String(p.ak) : '7', fran: p.fran, till: p.till, raknad: !!p.raknad, halvklass: p.halvklass !== false,
      helklass: Math.round(tal(p.helklass, 1, 5, 3)), start: Math.round(tal(p.start, 1, 4, 2)), laxa: Math.round(tal(p.laxa, 0, 6, 3)),
      mellanrum: [0, 1, 2, 3].map(i => Math.round(tal(p.mellanrum?.[i], 1, 30, [1, 2, 4, 8][i]))),
      lov: objekt(p.lov, arVecka, () => 'Lov'), lektion: objekt(p.lektion, (n, v) => arVecka(n.split('|')[0]) && v, v => ({ typ: ['prov', 'installd'].includes(v.typ) ? v.typ : '', not: t(v.not) })),
      niva: objekt(p.niva, (n, v) => arId(n) && arId(v?.steg) && arVecka(v.vecka), v => ({ steg: v.steg, vecka: v.vecka })), halvval: objekt(p.halvval, (n, v) => arVecka(n) && arId(v), v => v),
      hoppa: (Array.isArray(p.hoppa) ? p.hoppa : []).filter(h => arId(h?.mal) && arVecka(h.vecka)).map(h => ({ mal: h.mal, vecka: h.vecka })),
      poster: (Array.isArray(p.poster) ? p.poster : []).filter(x => arId(x?.id) && TYP[x.typ] && arId(x.mal) && arVecka(x.vecka)).map(x => ({ id: x.id, typ: x.typ, mal: x.mal, steg: arId(x.steg) ? x.steg : '', vecka: x.vecka,
        lekt: x.typ === 'laxa' ? 'l' : Math.round(tal(x.lekt, 0, 4, 0)), fast: !!x.fast, skal: t(x.skal), nr: Math.round(tal(x.nr, 0, 1e4, 0)), ...(arVecka(x.fran) ? { fran: x.fran } : {}) }))
    }));
    return planer.length ? { typ: d.typ, version: 1, mal, planer, vald: planer.some(p => p.id === d.vald) ? d.vald : planer[0].id } : null;
  }

  const oforstaelig = MINNE.getItem(NYCKEL);   // finns något sparat som inte går att läsa ska det inte skrivas över i tysthet
  let data = las();
  if (!data) {
    if (oforstaelig) MINNE.setItem(NYCKEL + '-trasig', oforstaelig);
    data = Start.data(); data.planer = data.planer.map(p => Schema.rakna(data.mal, p, idag())); spara();
  }

  const plan = () => data.planer.find(p => p.id === data.vald) || data.planer[0];
  const mal = id => data.mal.find(m => m.id === id);
  const bytPlan = ny => data.planer = data.planer.map(p => p.id === ny.id ? ny : p);

  /* Alla ändringar går genom den här: läs det senaste, ändra, räkna om, spara. Går att ångra. */
  function gor(andring, text) {
    const nu = las(); if (nu) { const vald = data.vald; data = nu; if (nu.planer.some(p => p.id === vald)) data.vald = vald; }
    fore = JSON.stringify(data); andring(plan());
    data.planer = data.planer.map(p => Schema.rakna(data.mal, p, idag()));
    spara(); $('besked').textContent = text; $('angra').hidden = false; rita();
  }
  const sag = text => { $('besked').textContent = text; $('angra').hidden = true; };
  $('angra').onclick = () => { data = JSON.parse(fore); spara(); sag('Ångrat.'); rita(); };
  window.addEventListener('storage', e => { if (e.storageArea === MINNE && e.key === NYCKEL) { const nu = las(); if (nu) { const vald = data.vald; data = nu; if (nu.planer.some(p => p.id === vald)) data.vald = vald; sag('Planeringen ändrades i en annan flik.'); rita(); } } });

  /* ---------- Text ---------- */
  /* Exempel: 3/4 blir ett uppställt bråk. x/3 och (12 - 4)/2 får stå på en rad. */
  const matte = s => esc(s).replace(/(^|[\s(])(\d{1,3})\/(\d{1,3})(?![\d/])/g, '$1<span class="pt-brak"><span>$2</span><span>$3</span></span>');
  function exempel(steg, nr = 0) { const e = (steg?.ex || '').split(';').map(x => x.trim()).filter(Boolean); return e.length ? matte(e[nr % e.length]) : ''; }
  const stegtext = (m, id) => { const i = m.steg.findIndex(s => s.id === id); return i < 0 ? '' : `Steg ${i + 1} av ${m.steg.length}: ${esc(m.steg[i].text)}`; };
  const val = (lista, valt) => lista.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(valt) ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const dag = v => new Date(v + 'T12:00:00').toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });
  const lektnamn = l => l === 'l' ? 'Läxa' : `Lektion ${l + 1}`;
  function malval(valt, tom) {                 // alla mål, grupperade efter årskurs och område
    const g = new Map(); [...data.mal].sort((a, b) => (b.ak === plan().ak) - (a.ak === plan().ak) || a.ak - b.ak).forEach(m => { const n = `Åk ${m.ak}: ${m.omrade}`; g.has(n) ? g.get(n).push(m) : g.set(n, [m]); });
    return (tom ? `<option value="">${tom}</option>` : '') + [...g].map(([n, l]) => `<optgroup label="${esc(n)}">${val(l.map(m => [m.id, m.namn]), valt)}</optgroup>`).join('');
  }

  /* ---------- Veckan ---------- */
  function kort(p) {
    const m = mal(p.mal); if (!m) return '';
    const s = m.steg.find(x => x.id === p.steg);
    return `<button class="post ${p.typ} ak${m.ak}" type="button" data-post="${esc(p.id)}"><b>${esc(m.namn)}</b>${exempel(s, p.nr) ? `<span class="ex">${exempel(s, p.nr)}</span>` : ''}<small>${stegtext(m, p.steg)}</small>${p.skal && p.typ !== 'nytt' ? `<small>${esc(p.skal)}</small>` : ''}</button>`;
  }
  function ritaVecka() {
    const p = plan(), veckor = Schema.allaVeckor(p), denna = Schema.mandag(idag());
    if (!veckor.includes(vecka)) vecka = veckor.includes(denna) ? denna : denna < veckor[0] ? veckor[0] : veckor.at(-1);
    const i = veckor.indexOf(vecka), har = (typ, l) => p.poster.filter(x => x.vecka === vecka && x.typ === typ && x.lekt === l).map(kort).join('');
    const till = (typ, l, text) => `<button class="pt-knapp pt-knapp--diskret pt-knapp--liten" type="button" data-till="${typ}" data-lekt="${l}">${text}</button>`;
    let ut = `<div class="veckorad"><button class="pt-ikonknapp" type="button" data-steg="-1" aria-label="Föregående vecka" ${i ? '' : 'disabled'}>◀</button><h2>Vecka ${Schema.nummer(vecka)}</h2>
      <button class="pt-ikonknapp" type="button" data-steg="1" aria-label="Nästa vecka" ${i < veckor.length - 1 ? '' : 'disabled'}>▶</button><p class="pt-muted">${dag(vecka)} till ${dag(new Date(+new Date(vecka) + 4 * 864e5).toISOString().slice(0, 10))}</p>
      <button class="pt-knapp pt-knapp--sekundar pt-knapp--liten" type="button" id="skriv">Skriv ut veckan</button></div>`;
    if (p.lov[vecka]) return ut + '<section class="pt-kort"><h3>Lov</h3><p>Inget plockas fram den här veckan. Lov ändras under Inställningar.</p></section>';
    ut += '<div class="lektioner">';
    for (let l = 0; l < p.helklass; l++) {
      const d = p.lektion[`${vecka}|${l}`] || {}, nytt = har('nytt', l);
      ut += `<section class="pt-kort lektion"><div class="lekthuvud"><h3>Lektion ${l + 1}</h3><select class="falt" data-typ="${l}" aria-label="Typ av lektion ${l + 1}">${val([['', 'Vanlig'], ['prov', 'Prov'], ['installd', 'Ställs in']], d.typ || '')}</select></div>`;
      if (!d.typ) ut += `<h4>Plocka fram i början</h4>${har('ater', l) || '<p class="pt-muted">Inget planerat.</p>'}${till('ater', l, 'Lägg till')}`;
      if (!d.typ || nytt) ut += `<h4>Nytt</h4>${d.typ ? '<p>Lektionen har blivit något annat. Klicka på momentet för att flytta det.</p>' : ''}${nytt || '<p class="pt-muted">Inget nytt moment.</p>'}${d.typ ? '' : till('nytt', l, 'Lägg till')}`;
      ut += `<input class="falt not" data-not="${l}" value="${esc(d.not)}" maxlength="400" placeholder="Anteckning, sidor i boken" aria-label="Anteckning lektion ${l + 1}"></section>`;
    }
    ut += '</div><div class="lektioner">';
    if (p.halvklass) {
      const h = Schema.halvklass(data.mal, p, vecka, Schema.oversikt(data.mal, p)), niva = (n, s) => s ? `<div class="niva2"><b>${n}</b>${exempel(s) ? `<span class="ex">${exempel(s)}</span> ` : ''}<small class="pt-muted">${esc(s.text)}</small></div>` : '';
      ut += `<section class="pt-kort lektion"><h3>Halvklass</h3><label class="pt-etikett" for="halvval">Mål för båda grupperna</label><select class="falt" id="halvval">${malval(h?.mal.id, h ? '' : 'Välj mål')}</select><div style="margin-top:12px">${h ? niva('Grundläggande', h.grund) + niva('Fördjupad', h.fordjupad) : ''}</div></section>`;
    }
    return ut + `<section class="pt-kort lektion"><h3>Läxa</h3><h4>Mål som har vilat längst</h4>${har('laxa', 'l') || '<p class="pt-muted">Inget planerat.</p>'}${till('laxa', 'l', 'Lägg till')}</section></div>`;
  }

  /* ---------- Läsåret ---------- */
  function ritaLasar() {
    const p = plan(), veckor = Schema.allaVeckor(p), denna = Schema.mandag(idag()), over = Schema.oversikt(data.mal, p), nu = over[Schema.skolveckor(p).filter(v => v <= denna).at(-1)];
    const med = data.mal.filter(m => p.niva[m.id] || p.poster.some(x => x.mal === m.id)), klass = v => p.lov[v] ? 'lov' : v === denna ? 'nu' : '';
    const omraden = [...new Set(med.map(m => `Åk ${m.ak}: ${m.omrade}`))].sort((a, b) => b.startsWith(`Åk ${p.ak}`) - a.startsWith(`Åk ${p.ak}`));
    const cell = (m, v) => {
      const x = p.poster.filter(q => q.mal === m.id && q.vecka === v).sort((a, b) => ['nytt', 'ater', 'laxa'].indexOf(a.typ) - ['nytt', 'ater', 'laxa'].indexOf(b.typ)), q = x.at(-1)?.typ === 'nytt' ? x.at(-1) : x[0];
      if (!q) return `<button type="button" data-ny="${esc(m.id)}" data-v="${v}" aria-label="Lägg till ${esc(m.namn)} vecka ${Schema.nummer(v)}"></button>`;
      const fel = q.typ === 'nytt' && (p.lov[v] || Schema.lektionstyp(p, v, q.lekt)), nr = q.typ === 'laxa' ? '' : Schema.stegNr(m, q.steg) + 1;
      return `<button type="button" data-post="${esc(q.id)}" title="${esc(`${TYP[q.typ]}, vecka ${Schema.nummer(v)}, ${lektnamn(q.lekt).toLowerCase()}`)}" aria-label="${esc(`${m.namn}, vecka ${Schema.nummer(v)}: ${TYP[q.typ]} ${nr && 'steg ' + nr}`)}"><span class="m ${q.typ} ${fel ? 'fel' : ''}">${nr || ''}</span></button>`;
    };
    const vilar = m => { const l = nu?.[m.id]; return !l ? '' : l.sedd < 0 ? 'ej än' : l.nu - l.sedd ? `${l.nu - l.sedd} v.` : 'nu'; };
    return `<section class="pt-kort"><h2>${esc(p.namn)}</h2>
      <div class="forklaring"><span><i class="m nytt" style="font-style:normal">1</i> Nytt, med steg</span><span><i class="m ater" style="font-style:normal">1</i> Plockas fram, med steg</span><span><i class="m laxa"></i> Läxa</span></div>
      ${med.length ? `<div class="rulla"><table class="karta"><thead><tr><th scope="col">Mål</th>${veckor.map(v => `<th scope="col" class="${klass(v)}"><button type="button" data-vecka="${v}" aria-label="Visa vecka ${Schema.nummer(v)}">${Schema.nummer(v)}</button></th>`).join('')}${nu ? '<th scope="col">Vilat</th>' : ''}</tr></thead><tbody>
      ${omraden.map(o => `<tr class="omr"><th scope="rowgroup">${esc(o)}</th>${veckor.map(v => `<td class="${klass(v)}"></td>`).join('')}${nu ? '<td></td>' : ''}</tr>` + med.filter(m => `Åk ${m.ak}: ${m.omrade}` === o).map(m => `<tr><th scope="row">${esc(m.namn)}</th>${veckor.map(v => `<td class="${klass(v)}">${cell(m, v)}</td>`).join('')}${nu ? `<td class="vilar">${vilar(m)}</td>` : ''}</tr>`).join('')).join('')}
      </tbody></table></div>` : '<p>Inga mål är utlagda än. Välj ett mål nedan, eller markera under Målen vad klassen redan kan.</p>'}
      <button class="pt-knapp pt-knapp--sekundar" type="button" data-till="nytt" data-lekt="0" style="margin-top:12px">Lägg ut ett nytt moment</button></section>`;
  }

  /* ---------- Målen ---------- */
  function ritaMal() {
    const p = plan(); ak ??= p.ak;
    const lista = data.mal.filter(m => m.ak === ak), omraden = [...new Set(lista.map(m => m.omrade))];
    let ut = `<div class="malrad"><div class="pt-pillar" role="group" aria-label="Årskurs">${['7', '8', '9'].map(a => `<button class="pt-pill" type="button" data-ak="${a}" aria-pressed="${a === ak}" style="--farg:var(--ak${a})"><span class="pt-prick"></span>Åk ${a}</button>`).join('')}</div>
      <button class="pt-pill" type="button" id="elevvy" aria-pressed="${elevvy}">Så här ser eleven målen</button><button class="pt-knapp" type="button" id="nyttmal">Nytt mål</button></div>`;
    if (!lista.length) return ut + '<section class="pt-kort"><p>Inga mål i den här årskursen än.</p></section>';
    if (elevvy) return ut + `<section class="pt-kort">${omraden.map(o => `<h2>${esc(o)}</h2><ul class="elevlista">${lista.filter(m => m.omrade === o).map(m => `<li>${esc(m.namn)}</li>`).join('')}</ul>`).join('')}</section>`;
    ut += `<datalist id="omraden">${[...new Set(data.mal.map(m => m.omrade))].map(o => `<option value="${esc(o)}">`).join('')}</datalist><div class="pt-stapel">`;
    return ut + omraden.map(o => `<section class="pt-kort"><h2>${esc(o)}</h2>${lista.filter(m => m.omrade === o).map(m => malrad(m, p)).join('')}</section>`).join('') + '</div>';
  }
  function malrad(m, p) {
    const n = p.niva[m.id], etik = (t, inne, k = '') => `<label class="${k}"><span class="pt-etikett">${t}</span>${inne}</label>`;
    return `<details class="mal" data-mal="${esc(m.id)}" ${oppna.has(m.id) ? 'open' : ''}><summary><b>${esc(m.namn)}</b><small>${m.steg.length === 1 ? '1 delmål' : m.steg.length + ' delmål'}</small></summary><div class="malform"><div class="falten">
      ${etik('Målet, så som eleven ser det', `<input class="falt" data-f="namn" value="${esc(m.namn)}" maxlength="200">`, 'bred')}
      ${etik('Område', `<input class="falt" data-f="omrade" value="${esc(m.omrade)}" list="omraden" maxlength="80">`)}
      ${etik('Årskurs', `<select class="falt" data-f="ak">${val([['7', 'Åk 7'], ['8', 'Åk 8'], ['9', 'Åk 9']], m.ak)}</select>`)}
      ${etik('Återkommer', `<select class="falt" data-f="takt">${val([['0.6', 'Oftare'], ['1', 'Normalt'], ['1.5', 'Mer sällan']], m.takt)}</select>`)}
      ${etik(`Nivå i ${esc(p.namn)}`, `<select class="falt" data-f="niva">${val([['', 'Följer planen'], ...m.steg.map((s, i) => [s.id, `Klassen kan steg ${i + 1}`])], n?.steg || '')}</select>`)}</div>
      <h3>Delmål, från enklast till svårast</h3><p class="pt-muted">Bara du ser dem. Skriv semikolon mellan exemplen, så turas de om.</p>
      <ol class="trappa">${m.steg.map((s, i) => `<li data-steg="${esc(s.id)}"><span>${i + 1}</span><input class="falt" data-s="text" value="${esc(s.text)}" aria-label="Delmål ${i + 1}" placeholder="Delmål" maxlength="400"><input class="falt" data-s="ex" value="${esc(s.ex)}" aria-label="Exempel till delmål ${i + 1}" placeholder="Exempel" maxlength="1000">
        <span><button class="ikon" type="button" data-flytta="-1" aria-label="Flytta upp" ${i ? '' : 'disabled'}>▲</button><button class="ikon" type="button" data-flytta="1" aria-label="Flytta ned" ${i < m.steg.length - 1 ? '' : 'disabled'}>▼</button><button class="ikon" type="button" data-bort aria-label="Ta bort delmål ${i + 1}">✕</button></span></li>`).join('')}</ol>
      <button class="pt-knapp pt-knapp--sekundar pt-knapp--liten" type="button" data-nyttsteg>Lägg till delmål</button>
      <h3 style="margin-top:24px">Bygger på</h3><p class="pt-muted">De här målen plockas fram veckan innan det här är nytt.</p>
      <div class="brickor">${m.bygger.map(mal).filter(Boolean).map(b => `<button class="pt-pill" type="button" data-bygger="${esc(b.id)}" aria-label="Ta bort ${esc(b.namn)}">${esc(b.namn)} ✕</button>`).join('')}<select class="falt" data-f="bygger" aria-label="Lägg till mål som det bygger på">${malval('', 'Lägg till mål')}</select></div>
      <button class="pt-knapp pt-knapp--diskret pt-knapp--liten" type="button" data-tabortmal style="margin-top:24px">Ta bort målet</button></div></details>`;
  }

  /* ---------- Inställningar ---------- */
  function ritaPlan() {
    const p = plan(), etik = (t, inne) => `<label><span class="pt-etikett">${t}</span>${inne}</label>`, tal = (f, v, a, b) => `<input class="falt" type="number" data-p="${f}" value="${v}" min="${a}" max="${b}" inputmode="numeric">`;
    return `<div class="pt-delad"><section class="pt-kort"><h2>Planen</h2><div class="falten">${etik('Namn', `<input class="falt" data-p="namn" value="${esc(p.namn)}" maxlength="60">`)}${etik('Årskurs', `<select class="falt" data-p="ak">${val([['7', 'Åk 7'], ['8', 'Åk 8'], ['9', 'Åk 9']], p.ak)}</select>`)}
      ${etik('Första veckan', `<input class="falt" type="date" data-p="fran" value="${p.fran}">`)}${etik('Sista veckan', `<input class="falt" type="date" data-p="till" value="${p.till}">`)}
      ${etik('Helklasslektioner i veckan', tal('helklass', p.helklass, 1, 5))}${etik('Halvklasslektion', `<select class="falt" data-p="halvklass">${val([['ja', 'Ja'], ['nej', 'Nej']], p.halvklass ? 'ja' : 'nej')}</select>`)}
      ${etik('Mål att plocka fram per lektion', tal('start', p.start, 1, 4))}${etik('Mål i läxan', tal('laxa', p.laxa, 0, 6))}</div>
      <h3>Lov</h3><p class="pt-muted">Klicka på veckorna då det är lov.</p><div class="pt-pillar lovval">${Schema.allaVeckor(p).map(v => `<button class="pt-pill" type="button" data-lov="${v}" aria-pressed="${!!p.lov[v]}" title="${dag(v)}">v. ${Schema.nummer(v)}</button>`).join('')}</div></section>
      <div class="pt-stapel"><section class="pt-kort"><h2>Avstånd mellan återkomsterna</h2><p>Antal skolveckor som ett mål vilar innan det plockas fram igen. Efter den fjärde fortsätter samma avstånd.</p><div class="falten">${p.mellanrum.map((v, i) => etik(['Första', 'Andra', 'Tredje', 'Fjärde'][i], tal('m' + i, v, 1, 30))).join('')}</div></section>
      <section class="pt-kort"><h2>Spara som fil</h2><p>Planeringen finns bara i den här webbläsaren. Filen innehåller alla mål och planer men inga elevuppgifter, så den går bra att dela med kollegor.</p>
      <div class="pt-rad"><button class="pt-knapp pt-knapp--sekundar" type="button" id="sparafil">Spara till fil</button><button class="pt-knapp pt-knapp--sekundar" type="button" id="oppnafil">Läs in från fil</button></div>
      ${data.planer.length > 1 ? '<button class="pt-knapp pt-knapp--diskret" type="button" id="tabortplan" style="margin-top:16px">Ta bort planen</button>' : ''}</section></div></div>`;
  }

  function rita() {
    const fokus = document.activeElement?.closest?.('#vy') && [...$('vy').querySelectorAll('input,select,button,summary')].indexOf(document.activeElement);
    const rull = document.querySelector('.rulla')?.scrollLeft;
    $('planer').innerHTML = data.planer.map(p => `<button class="pt-pill" type="button" data-id="${esc(p.id)}" aria-pressed="${p === plan()}" style="--farg:var(--ak${p.ak})"><span class="pt-prick"></span>${esc(p.namn)}</button>`).join('');
    document.querySelectorAll('[data-flik]').forEach(b => b.setAttribute('aria-pressed', b.dataset.flik === flik));
    $('vy').innerHTML = { vecka: ritaVecka, lasar: ritaLasar, mal: ritaMal, plan: ritaPlan }[flik]();
    if (rull && document.querySelector('.rulla')) document.querySelector('.rulla').scrollLeft = rull;
    if (typeof fokus === 'number' && fokus >= 0) $('vy').querySelectorAll('input,select,button,summary')[fokus]?.focus({ preventScroll: true });
  }

  /* ---------- Rutan där en post läggs till eller ändras ---------- */
  function visaRuta(q, ny) {
    const p = plan(), veckor = Schema.skolveckor(p), nasta = m => {      // föreslå nästa steg som inte har varit nytt
      const gjorda = p.poster.filter(x => x.mal === m.id && x.typ === 'nytt').map(x => Schema.stegNr(m, x.steg)), n = Math.max(-1, ...gjorda, p.niva[m.id] ? Schema.stegNr(m, p.niva[m.id].steg) : -1);
      return m.steg[Math.min(m.steg.length - 1, q.typ === 'nytt' ? n + 1 : Math.max(0, n))]?.id;
    };
    const m0 = mal(q.mal) || data.mal.find(m => m.ak === p.ak) || data.mal[0]; if (!m0) return sag('Lägg till ett mål under Målen först.');
    const stegval = (m, valt) => m.steg.length ? val(m.steg.map((s, i) => [s.id, `${i + 1}. ${s.text}`]), valt) : '<option value="">Inga delmål</option>';
    const lektval = typ => typ === 'laxa' ? val([['l', 'Läxa']], 'l') : val([...Array(p.helklass).keys()].map(i => [i, lektnamn(i)]), q.lekt === 'l' ? 0 : q.lekt);
    const rad = (t, id, inne) => `<label><span class="pt-etikett">${t}</span><select class="falt" id="${id}">${inne}</select></label>`;
    $('rutform').innerHTML = `<h2 id="rutrubrik">${ny ? 'Lägg till' : esc(m0.namn)}</h2>${rad('Typ', 'r-typ', val(Object.entries(TYP), q.typ))}${ny ? rad('Mål', 'r-mal', malval(m0.id)) : ''}${rad('Steg', 'r-steg', stegval(m0, ny ? nasta(m0) : q.steg))}
      ${rad('Vecka', 'r-vecka', val((veckor.includes(q.vecka) ? veckor : [q.vecka, ...veckor]).map(v => [v, `Vecka ${Schema.nummer(v)}, ${dag(v)}`]), q.vecka))}${rad('Lektion', 'r-lekt', lektval(q.typ))}
      <div class="pt-knapprad"><button class="pt-knapp" value="spara">${ny ? 'Lägg till' : 'Spara'}</button>${ny ? '' : '<button class="pt-knapp pt-knapp--sekundar" value="bort">Ta bort</button>'}<button class="pt-knapp pt-knapp--diskret" value="">Avbryt</button></div>`;
    $('r-typ').onchange = e => { q = { ...q, typ: e.target.value }; $('r-lekt').innerHTML = lektval(q.typ); if (ny) $('r-steg').innerHTML = stegval(mal($('r-mal').value), nasta(mal($('r-mal').value))); };
    if (ny) $('r-mal').onchange = e => $('r-steg').innerHTML = stegval(mal(e.target.value), nasta(mal(e.target.value)));
    const ruta = $('ruta'); ruta.returnValue = '';
    ruta.onclose = () => {
      const svar = ruta.returnValue; if (!svar) return;
      const malId = ny ? $('r-mal').value : q.mal, typ = $('r-typ').value, v = $('r-vecka').value, lekt = typ === 'laxa' ? 'l' : +$('r-lekt').value, steg = $('r-steg').value, namn = mal(malId)?.namn;
      if (svar === 'bort') return gor(p => { p.poster = p.poster.filter(x => x.id !== q.id); if (q.typ !== 'nytt') p.hoppa.push({ mal: q.mal, vecka: q.vecka }); }, `${namn} är borttaget från vecka ${Schema.nummer(q.vecka)}.`);
      gor(p => {
        if (!ny) p.poster = p.poster.filter(x => x.id !== q.id);
        p.hoppa = p.hoppa.filter(h => !(h.mal === malId && h.vecka === v));
        const senare = !ny && typ !== 'nytt' && v > q.vecka ? { fran: q.vecka } : {};       // annars läggs målet ut igen på den gamla veckan
        if (!ny && typ !== 'nytt' && v < q.vecka && q.typ !== 'nytt') p.hoppa.push({ mal: malId, vecka: q.vecka });
        p.poster.push({ id: nyttId(), typ, mal: malId, steg, vecka: v, lekt, fast: true, skal: typ === 'nytt' ? '' : 'Lagt av dig', nr: q.nr || 0, ...senare });
      }, ny ? `${namn} ligger nu i vecka ${Schema.nummer(v)}. Återkomsterna är omräknade.` : 'Ändringen är sparad och återkomsterna är omräknade.');
    };
    ruta.showModal();
  }

  /* ---------- Klick och ändringar ---------- */
  $('flikar').onclick = e => { const f = e.target.dataset.flik; if (f) { flik = f; sag(''); rita(); } };
  $('planer').onclick = e => { const b = e.target.closest('button'); if (b) { data.vald = b.dataset.id; spara(); vecka = ak = null; sag(''); rita(); } };
  $('nyplan').onclick = () => {
    const m = Schema.mandag(idag()); vecka = ak = null; flik = 'plan';
    gor(() => { const p = Start.nyPlan('Ny plan', plan().ak, m, Schema.plus(m, 20)); data.planer.push(p); data.vald = p.id; }, 'Ny plan skapad. Ange namn, veckor och lov. Markera sedan under Målen vad klassen redan kan.');
  };
  const framat = p => { const n = Schema.plus(Schema.mandag(idag()), p.raknad ? 1 : 0); return n < p.fran ? p.fran : n; };   // första veckan som får ändras

  $('vy').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, malId = b.closest('[data-mal]')?.dataset.mal;
    if (d.post) return visaRuta(plan().poster.find(x => x.id === d.post), false);
    if (d.till) return visaRuta({ typ: d.till, vecka: flik === 'vecka' ? vecka : framat(plan()), lekt: d.lekt === 'l' ? 'l' : +d.lekt }, true);
    if (d.ny) return visaRuta({ typ: 'nytt', mal: d.ny, vecka: d.v, lekt: 0 }, true);
    if (d.vecka) { vecka = d.vecka; flik = 'vecka'; return rita(); }
    if (d.ak) { ak = d.ak; return rita(); }
    if (d.steg) { const v = Schema.allaVeckor(plan()); vecka = v[v.indexOf(vecka) + +d.steg] || vecka; return rita(); }
    if (d.lov) {
      const nytt = plan().poster.filter(x => x.vecka === d.lov && x.typ === 'nytt').length, pa = !plan().lov[d.lov];
      return gor(p => { if (pa) p.lov[d.lov] = 'Lov'; else delete p.lov[d.lov]; }, `Vecka ${Schema.nummer(d.lov)} är ${pa ? 'lov' : 'skolvecka'}. Återkomsterna är omräknade.${pa && nytt ? ' Nya moment ligger kvar på lovet och är rödmarkerade i Läsåret. Klicka på dem för att flytta dem.' : ''}`);
    }
    if (b.id === 'skriv') return window.print();
    if (b.id === 'elevvy') { elevvy = !elevvy; return rita(); }
    if (b.id === 'nyttmal') {
      const id = nyttId(); oppna.add(id); elevvy = false;
      gor(() => data.mal.push({ id, ak, omrade: data.mal.filter(m => m.ak === ak).at(-1)?.omrade || 'Nytt område', namn: 'Nytt mål', takt: 1, bygger: [], steg: [{ id: nyttId(), text: '', ex: '' }] }), 'Nytt mål skapat. Skriv namn och delmål, och lägg sedan ut det i Läsåret.');
      const f = document.querySelector(`[data-mal="${id}"] [data-f="namn"]`); f.focus(); f.select(); return;
    }
    if (d.nyttsteg !== undefined) { gor(() => mal(malId).steg.push({ id: nyttId(), text: '', ex: '' }), 'Delmål tillagt.'); document.querySelector(`[data-mal="${malId}"] .trappa li:last-child input`).focus(); return; }
    const stegId = b.closest('li')?.dataset.steg;
    if (d.flytta) return gor(() => { const s = mal(malId).steg, i = s.findIndex(x => x.id === stegId); s.splice(i + +d.flytta, 0, s.splice(i, 1)[0]); }, 'Ordningen är ändrad.');
    if (d.bort !== undefined) return gor(() => {      // det som pekade på delmålet får närmaste enklare steg
      const m = mal(malId), i = m.steg.findIndex(x => x.id === stegId), i2 = (m.steg[i - 1] || m.steg[i + 1])?.id || '';
      m.steg.splice(i, 1);
      data.planer.forEach(p => { p.poster.forEach(x => { if (x.steg === stegId) x.steg = i2; }); if (p.niva[malId]?.steg === stegId) { if (i2) p.niva[malId].steg = i2; else delete p.niva[malId]; } });
    }, 'Delmålet är borttaget.');
    if (d.bygger) return gor(() => { const m = mal(malId); m.bygger = m.bygger.filter(x => x !== d.bygger); }, 'Kopplingen är borttagen.');
    if (d.tabortmal !== undefined) { const namn = mal(malId).namn; return gor(() => { data.mal = data.mal.filter(m => m.id !== malId); data.mal.forEach(m => m.bygger = m.bygger.filter(x => x !== malId)); data.planer.forEach(p => { p.poster = p.poster.filter(x => x.mal !== malId); delete p.niva[malId]; }); }, `${namn} är borttaget ur alla planer.`); }
    if (b.id === 'tabortplan') { const p = plan(); vecka = null; return gor(() => { data.planer = data.planer.filter(x => x.id !== p.id); data.vald = data.planer[0].id; }, `${p.namn} är borttagen. Målen finns kvar.`); }
    if (b.id === 'sparafil') {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = `planering-${idag()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return sag('Filen hamnar bland dina hämtade filer.');
    }
    if (b.id === 'oppnafil') $('fil').click();
  };
  $('fil').onchange = async e => {
    const fil = e.target.files[0]; e.target.value = ''; if (!fil) return;
    let ny; try { ny = granska(JSON.parse(await fil.text())); } catch { ny = null; }
    if (!ny) return sag('Den filen är inte en planering härifrån. Inget har ändrats.');
    vecka = ak = null; gor(() => data = ny, `Inläst: ${ny.mal.length} mål och ${ny.planer.map(p => p.namn).join(', ')}. Det som fanns här innan är ersatt.`);
  };
  $('vy').addEventListener('toggle', e => { const id = e.target.dataset?.mal; if (id) e.target.open ? oppna.add(id) : oppna.delete(id); }, true);

  $('vy').onchange = e => {
    const f = e.target, d = f.dataset, v = f.value.trim(), malId = f.closest('[data-mal]')?.dataset.mal;
    const lektion = (p, l) => p.lektion[`${vecka}|${l}`] ??= { typ: '', not: '' };
    if (d.typ !== undefined) return gor(p => {
      lektion(p, d.typ).typ = v;               // det som skulle ha plockats fram läggs ut igen kommande vecka
      if (v) p.poster = p.poster.filter(x => !(x.vecka === vecka && x.lekt === +d.typ && x.typ === 'ater'));
    }, v ? 'Lektionen är ändrad. Det som skulle ha plockats fram läggs ut på nytt.' : 'Lektionen är vanlig igen.');
    if (d.not !== undefined) return gor(p => lektion(p, d.not).not = v, 'Anteckningen är sparad.');
    if (f.id === 'halvval') return v && gor(p => p.halvval[vecka] = v, 'Halvklassens mål är ändrat.');
    if (d.s) return gor(() => mal(malId).steg.find(s => s.id === f.closest('li').dataset.steg)[d.s] = v, 'Delmålet är sparat.');
    if (d.f === 'niva') return gor(p => { if (v) p.niva[malId] = { steg: v, vecka: framat(p) }; else delete p.niva[malId]; }, v ? 'Nivån är sparad. Kommande återkomster utgår från den.' : 'Nivån följer planen.');
    if (d.f === 'bygger') return v && v !== malId && gor(() => { const m = mal(malId); if (!m.bygger.includes(v)) m.bygger.push(v); }, 'Kopplingen är sparad.');
    if (d.f) { if (!v) return rita(); if (d.f === 'ak') ak = v; return gor(() => mal(malId)[d.f] = d.f === 'takt' ? +v : v, 'Målet är sparat.'); }
    if (d.p) {
      const tal = Math.round(+v), inom = f.type !== 'number' || (v && tal >= +f.min && tal <= +f.max);
      if (!v || !inom) { rita(); return sag(f.type === 'number' ? `Skriv ett tal mellan ${f.min} och ${f.max}.` : 'Fältet kan inte vara tomt.'); }
      if (f.type === 'date') {
        const m = Schema.mandag(v), p = plan(), fran = d.p === 'fran' ? m : p.fran, till = d.p === 'till' ? m : p.till;
        if (till < fran || till > Schema.plus(fran, 59)) { rita(); return sag('Sista veckan måste komma efter den första, och planen kan vara högst 60 veckor.'); }
        return gor(p => { if (d.p === 'fran') Object.values(p.niva).forEach(n => { if (n.vecka === p.fran || n.vecka < m) n.vecka = m; }); p[d.p] = m; }, 'Veckorna är ändrade.');
      }
      return gor(p => { if (/^m\d$/.test(d.p)) p.mellanrum[+d.p[1]] = tal; else p[d.p] = d.p === 'halvklass' ? v === 'ja' : f.type === 'number' ? tal : v; }, 'Inställningen är sparad.');
    }
  };

  rita();
})();
