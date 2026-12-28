/* Slumpa grupper: sidan. Själva indelningen räknas ut i dela.js.

   Sparas i webbläsaren under lv-grupper, bara med elevernas id och aldrig med namn:
     val      inställningarna, gemensamma för alla klasser
     senaste  { klassens id: [{ datum, grupper: [[id]] }] }, en indelning per dag och högst tre dagar
   Siffrorna 1 till 5 hör till Placering (lv-placering.siffror) och delas med provplaceringen. */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NYCKEL = 'lv-grupper', DAGAR = 3;
const FARGER = ['teal', 'gul', 'rosa', 'bla', 'orange', 'gron', 'lila', 'gra'];
let vald = null;                               // eleven man har tryckt på för att flytta
let nyss = false;                              // true när grupperna just har slumpats, då studsar de fram
let visning = false, skarmlas = null;

const idag = () => new Date().toLocaleDateString('sv-SE');
const minne = () => ({ senaste: {}, ...Klasser.las(NYCKEL, {}) });
const val = () => ({ satt: 'per', n: 4, niva: 'blandat', regler: true, nya: true, ...minne().val });
const andraVal = nytt => Klasser.skriv(NYCKEL, { ...minne(), val: { ...val(), ...nytt } });
const placering = () => Klasser.las(Klasser.PLACERING, {});
const har = klass => { const b = Klasser.borta(); return klass.elever.filter(e => !b.has(e.id)); };

/* ---------- Siffrorna ---------- */
const siffror = klass => placering().siffror?.[Klasser.klassAv(klass.id)] || {};
function sattSiffra(klass, elevId, n) {        // läser först det som är sparat, så att inget annat i Placering försvinner
  const p = placering(), rot = Klasser.klassAv(klass.id), s = { ...p.siffror?.[rot] };
  if (n) s[elevId] = n; else delete s[elevId];
  Klasser.skriv(Klasser.PLACERING, { ...p, siffror: { ...p.siffror, [rot]: s } });
}

/* ---------- Reglerna från Placering ----------
   Här räknas bara regler mellan två elever. Var någon ska sitta i salen spelar ingen roll för en grupp. */
const MELLAN = ['bredvid', 'nara', 'grupp'], PRIS = { 2: -500, 1: -40, '-1': 40, '-2': 500 };
function reglerna(klass) {
  const p = placering(), rot = Klasser.klassAv(klass.id), ut = {};
  (p.marken?.[rot] || []).filter(m => MELLAN.includes(m.verkan)).forEach(m =>
    m.elever.forEach((a, i) => m.elever.slice(i + 1).forEach(b => { ut[Dela.parNamn(a, b)] = PRIS[m.alltid ? -2 : -1]; })));
  (p.regler?.[rot] || []).filter(r => MELLAN.includes(r.vad)).forEach(r => { ut[Dela.parNamn(r.a, r.b)] = PRIS[r.niva]; });   // lärarens egen regel går före märkningen
  return ut;
}

/* ---------- Indelningen ---------- */
const senaste = klass => minne().senaste[klass.id] || [];
function sparaIndelning(klass, grupper) {      // dagens indelning ersätter en tidigare från samma dag
  const m = minne(), forut = senaste(klass).filter(s => s.datum !== idag());
  m.senaste[klass.id] = [{ datum: idag(), grupper }, ...forut].slice(0, DAGAR);
  Klasser.skriv(NYCKEL, m);
}
function indelning(klass) {                    // dagens grupper. Den som är borta tas bort, och den som kommer sent hamnar i den minsta gruppen
  const s = senaste(klass)[0]; if (!s || s.datum !== idag()) return [];
  const kvar = new Set(har(klass).map(e => e.id)), g = s.grupper.map(x => x.filter(id => kvar.has(id))).filter(x => x.length);
  if (!g.length) return [];
  const med = new Set(g.flat());
  kvar.forEach(id => { if (!med.has(id)) g.reduce((a, b) => b.length < a.length ? b : a).push(id); });
  return g;
}

function slumpa() {
  const klass = Klasser.aktiv(); if (!klass) return;
  const v = val(), elever = har(klass).map(e => e.id), forut = new Set();
  if (v.nya) senaste(klass).filter(s => s.datum !== idag()).forEach(s => s.grupper.forEach(g => g.forEach((a, i) => g.slice(i + 1).forEach(b => forut.add(Dela.parNamn(a, b))))));
  const g = Dela.slumpa(elever, { storlekar: Dela.storlekar(elever.length, v), niva: v.niva, siffra: siffror(klass), par: v.regler ? reglerna(klass) : {}, forut });
  vald = null; nyss = true; sparaIndelning(klass, g);
}

function tryckElev(id) {                       // första trycket väljer, det andra byter plats
  const klass = Klasser.aktiv(), g = indelning(klass), a = g.find(x => x.includes(vald)), b = g.find(x => x.includes(id));
  if (!vald || a === b) { vald = vald === id ? null : id; rita(); }
  else {
    const i = a.indexOf(vald), j = b.indexOf(id); [a[i], b[j]] = [b[j], a[i]];
    vald = null; sparaIndelning(klass, g);
  }
  $('grupper').querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus();
}
function tryckGrupp(nr) {                      // flyttar den valda eleven hit
  const klass = Klasser.aktiv(), g = indelning(klass), a = g.find(x => x.includes(vald)), id = vald; if (!a) return;
  a.splice(a.indexOf(id), 1); g[nr].push(id); vald = null;
  sparaIndelning(klass, g.filter(x => x.length));
  $('grupper').querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus();
}

/* ---------- Visa ---------- */
const antal = (n, ett, flera) => `${n} ${n === 1 ? ett : flera}`;
function blir(n, s) {                          // "26 elever blir 5 grupper om 4 och 2 grupper om 3"
  if (!s.length) return '';
  const olika = [...new Set(s)].map(x => `${antal(s.filter(y => y === x).length, 'grupp', 'grupper')} om ${x}`);
  return `${antal(n, 'elev', 'elever')} blir ${olika.join(' och ')}.`;
}

function rita() {
  const klass = Klasser.aktiv(), v = val(), elever = klass ? har(klass) : [], g = klass ? indelning(klass) : [], borta = Klasser.borta();
  if (vald && !g.flat().includes(vald)) vald = null;
  $('klasser').innerHTML = Klasser.alla().map(k => `<button class="pt-pill" type="button" data-id="${esc(k.id)}" aria-pressed="${k.id === klass.id}">${esc(k.namn)}</button>`).join('');

  $('satt').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.satt === v.satt));
  $('niva').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.niva === v.niva));
  $('n').textContent = v.n; $('farre').disabled = v.n <= 2; $('fler').disabled = v.n >= 15;
  $('blir').textContent = blir(elever.length, Dela.storlekar(elever.length, v));
  $('regler').checked = v.regler; $('nya').checked = v.nya;
  const s = klass ? siffror(klass) : {}, med = elever.filter(e => s[e.id]).length;
  $('harsiffra').textContent = !elever.length || v.niva === 'slump' ? '' : !med ? 'Ingen elev har en siffra än. Tills dess blir grupperna slumpade.' : med < elever.length ? `${med} av ${elever.length} elever har en siffra. De andra fördelas slumpvis.` : 'Alla elever har en siffra.';
  $('oppna').disabled = !klass?.elever.length;
  $('narvaro').textContent = klass ? `${elever.length} av ${klass.elever.length}` : '';
  $('elever').innerHTML = (klass?.elever || []).map(e => `<button type="button" data-id="${esc(e.id)}" aria-pressed="${!borta.has(e.id)}">${esc(e.namn)}</button>`).join('');

  const namn = Object.fromEntries((klass?.elever || []).map(e => [e.id, e.namn])), valda = g.findIndex(x => x.includes(vald));
  $('slumpa').textContent = g.length ? 'Slumpa om' : 'Slumpa grupper'; $('slumpa').disabled = elever.length < 2;
  $('visa').hidden = !g.length; $('visa').textContent = visning ? 'Tillbaka' : 'Visa för klassen';
  $('tips').textContent = !klass ? 'Lägg först in en klass under Ändra klasslistor.' : elever.length < 2 ? 'Det behövs minst två elever som är här.' : !g.length ? 'Inga grupper är gjorda i dag.' : vald ? `Tryck på den som ${namn[vald]} ska byta med, eller på en grupps rubrik för att flytta dit.` : 'Vill du ändra något? Tryck på en elev.';
  $('grupper').classList.toggle('valjer', !!vald); $('grupper').classList.toggle('ny', nyss); nyss = false;
  $('grupper').innerHTML = g.map((x, i) => `<section class="grupp" style="--i: ${i}; --farg: var(--${FARGER[i % FARGER.length]})">
      <h2><button class="rubrik" type="button" data-grupp="${i}" ${vald && i !== valda ? '' : 'disabled'}>Grupp ${i + 1}</button></h2>
      <ul>${x.map(id => `<li><button type="button" data-id="${esc(id)}" aria-pressed="${id === vald}" ${visning ? 'tabindex="-1"' : ''}>${esc(namn[id])}</button></li>`).join('')}</ul></section>`).join('');
  passa(g.length);
  if ($('ruta').open) ritaSiffror(klass);
}

/* Så stora namn som får plats på tavlan: prova varje antal kolumner och behåll det som ger störst text */
function passa(n) {
  const r = $('grupper'); r.style.removeProperty('--st'); r.style.removeProperty('--kol');
  if (!visning || !n) return;
  const ryms = () => r.scrollHeight <= r.clientHeight && r.scrollWidth <= r.clientWidth && [...r.querySelectorAll('button')].every(b => b.scrollWidth <= b.clientWidth && b.clientHeight < parseFloat(getComputedStyle(b).fontSize) * 2.2);
  let bast = [0, 1];
  for (let kol = 1; kol <= Math.min(n, 6); kol++) {
    r.style.setProperty('--kol', kol);
    let lag = 10, hog = 90;
    while (hog - lag > 1) { const st = Math.floor((lag + hog) / 2); r.style.setProperty('--st', st + 'px'); if (ryms()) lag = st; else hog = st; }
    if (lag > bast[0]) bast = [lag, kol];
  }
  r.style.setProperty('--st', bast[0] + 'px'); r.style.setProperty('--kol', bast[1]);
}

async function visa(pa) {                      // Esc lämnar helskärmen men inte visningen, så att lärarens vy inte hamnar på tavlan av misstag
  visning = pa; vald = null; document.documentElement.classList.toggle('visning', pa); rita();
  try { if (pa) await document.documentElement.requestFullscreen(); else if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* går bra även utan helskärm */ }
  vaken();
}
async function vaken() {                       // skärmen släcks inte medan klassen tittar
  try { if (visning && !document.hidden) skarmlas ||= await navigator.wakeLock.request('screen'); else { await skarmlas?.release(); skarmlas = null; } } catch { skarmlas = null; }
}

/* ---------- Rutan med siffror ----------
   Siffrorna finns inte på sidan förrän rutan öppnas, och tas bort när den stängs. */
function ritaSiffror(klass) {
  const s = siffror(klass), f = document.activeElement?.closest('#siffror button')?.dataset;
  $('siffror').innerHTML = klass.elever.map(e => `<li><span>${esc(e.namn)}</span><div role="group" aria-label="${esc(e.namn)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-id="${esc(e.id)}" data-n="${n}" aria-pressed="${s[e.id] === n}">${n}</button>`).join('')}</div></li>`).join('');
  if (f) fokus(f.id, f.n);
}
const fokus = (id, n) => $('siffror').querySelector(`[data-id="${CSS.escape(id)}"][data-n="${n}"]`)?.focus();
$('oppna').onclick = () => { $('ruta').showModal(); ritaSiffror(Klasser.aktiv()); $('siffror').querySelector('button')?.focus(); };
$('klar').onclick = () => $('ruta').close();
$('ruta').onclose = () => { $('siffror').innerHTML = ''; };
$('siffror').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  sattSiffra(Klasser.aktiv(), b.dataset.id, b.getAttribute('aria-pressed') === 'true' ? 0 : +b.dataset.n);
};
$('siffror').onkeydown = e => {
  const b = e.target.closest('button'); if (!b || !/^[0-5]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
  const elever = Klasser.aktiv().elever, nasta = elever[elever.findIndex(x => x.id === b.dataset.id) + 1];
  sattSiffra(Klasser.aktiv(), b.dataset.id, +e.key);
  if (nasta) fokus(nasta.id, b.dataset.n);
};

/* ---------- Händelser ---------- */
$('klasser').onclick = e => { const b = e.target.closest('button'); if (b) { vald = null; Klasser.valj(b.dataset.id); } };
$('satt').onclick = e => { const b = e.target.closest('button'); if (b) andraVal({ satt: b.dataset.satt }); };
$('niva').onclick = e => { const b = e.target.closest('button'); if (b) andraVal({ niva: b.dataset.niva }); };
$('farre').onclick = () => andraVal({ n: val().n - 1 }); $('fler').onclick = () => andraVal({ n: val().n + 1 });
$('regler').onchange = e => andraVal({ regler: e.target.checked }); $('nya').onchange = e => andraVal({ nya: e.target.checked });
$('elever').onclick = e => { const b = e.target.closest('button'); if (b) Klasser.sattBorta(b.dataset.id, b.getAttribute('aria-pressed') === 'true'); };
$('slumpa').onclick = slumpa; $('visa').onclick = () => visa(!visning);
$('grupper').onclick = e => { const b = e.target.closest('button'); if (!b || visning) return; if (b.dataset.id) tryckElev(b.dataset.id); else tryckGrupp(+b.dataset.grupp); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && vald && !$('ruta').open) { vald = null; rita(); } });
document.addEventListener('visibilitychange', vaken);
window.addEventListener('resize', () => passa($('grupper').children.length));
window.addEventListener('storage', e => { if (e.storageArea === Klasser.MINNE && e.key === Klasser.PLACERING) rita(); });   // siffror eller regler ändrade i en annan flik
document.fonts?.ready.then(rita);
Klasser.vidAndring(rita);
rita();
