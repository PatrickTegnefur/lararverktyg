/* Namnplockaren. Omgången (vilka som redan har dragits) sparas per klass,
   så att den fortsätter där den slutade nästa lektion. */
const $ = id => document.getElementById(id);
const OMGANG = 'lv-omgang';
const FARGER = ['#66C7C2', '#FDD785', '#EC6095', '#5B9BE6', '#F4A261', '#A684E0'];
let dragen = null;                             // eleven som visas just nu
let drar = false;                              // true medan burken skakar
let liten = null;                              // det lilla fönstret, när det är öppet

const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const omgangar = () => Klasser.las(OMGANG, {});
const dragna = klass => new Set(omgangar()[klass.id] || []);
const sparaDragna = (klass, set) => Klasser.skriv(OMGANG, { ...omgangar(), [klass.id]: [...set] });
const harIdag = klass => { const b = Klasser.borta(); return klass.elever.filter(e => !b.has(e.id)); };

function kvar(klass) {                         // de som kan dras nu
  const d = dragna(klass), har = harIdag(klass);
  return $('igen').checked ? har : har.filter(e => !d.has(e.id));
}

function dra() {
  const klass = Klasser.aktiv(); if (drar || !klass) return;
  let lista = kvar(klass);
  if (!lista.length) { if (harIdag(klass).length) borjaOm(); return; }
  const elev = lista[Math.floor(Math.random() * lista.length)];
  drar = true; dragen = null; rita();
  $('burk').classList.add('skakar');
  // Det lilla fönstret har en egen klocka. Sidans klocka går långsamt när fliken ligger i bakgrunden.
  (liten || window).setTimeout(() => {
    $('burk').classList.remove('skakar');
    drar = false;
    if (Klasser.aktiv()?.id !== klass.id) return rita();      // klassen byttes under tiden
    dragen = elev;
    if ($('igen').checked) rita(); else sparaDragna(klass, dragna(klass).add(elev.id));
  }, 400);
}

function borjaOm() { dragen = null; const k = Klasser.aktiv(); if (k) sparaDragna(k, new Set()); }

function arBorta() {                           // eleven som drogs var inte här: ta bort ur omgången och låt hen dras en annan dag
  const k = Klasser.aktiv(), e = dragen; if (!e) return;
  dragen = null; const d = dragna(k); d.delete(e.id); sparaDragna(k, d); Klasser.sattBorta(e.id, true);
}

/* ---------- Visa ---------- */
function lage() {                              // samma text på sidan och i det lilla fönstret
  const k = Klasser.aktiv();
  if (!k || !k.elever.length) return { text: k ? `${k.namn} har inga elever än` : 'Ingen klass än', tyst: true, knapp: 'Dra ett namn', av: true, info: '' };
  const har = harIdag(k), n = kvar(k).length, slut = har.length > 0 && !n;
  return {
    text: dragen ? dragen.namn : drar ? '…' : !har.length ? 'Alla är borta' : slut ? 'Alla har dragits' : 'Vem blir det?',
    tyst: !dragen, knapp: slut ? 'Börja om' : 'Dra ett namn', av: drar || !har.length,
    info: $('igen').checked ? `${k.namn}, ${har.length} elever` : `${k.namn}, ${n} av ${har.length} kvar`
  };
}

function skrivNamn(el, l, storst) {            // så stor text som får plats
  el.textContent = l.text; el.classList.toggle('tyst', l.tyst);
  let st = l.tyst ? storst * .5 : storst; el.style.fontSize = st + 'px';
  while (st > 14 && (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight + 1 && el.closest('.liten'))) el.style.fontSize = --st + 'px';
}

function ritaBurk(klass) {
  const lista = klass ? kvar(klass) : [], n = lista.length;
  const pinnar = lista.map((e, i) => {         // sprids jämnt i burken, varannan lite högre
    const x = n > 1 ? -62 + 124 * i / (n - 1) : 0, topp = 40 + (i * 13 % 34);
    return `<rect class="pinne" x="${125 + x * .8}" y="${topp}" width="11" height="${205 - topp}" rx="5.5" fill="${FARGER[i % FARGER.length]}" transform="rotate(${(x * .16).toFixed(1)} ${130 + x * .8} 205)"/>`;
  });
  $('burk').innerHTML = `<svg viewBox="0 0 260 230">${pinnar.join('')}<path class="glas" d="M58 92V190Q58 218 86 218H174Q202 218 202 190V92Z"/><rect class="kant" x="50" y="82" width="160" height="14" rx="7"/></svg>`;
}

function rita() {
  const alla = Klasser.alla(), k = Klasser.aktiv(), l = lage(), b = Klasser.borta();
  $('klasser').innerHTML = alla.map(x => `<button class="pt-pill" type="button" data-id="${esc(x.id)}" aria-pressed="${x.id === k.id}">${esc(x.namn)}</button>`).join('');
  ritaBurk(k); skrivNamn($('namnet'), l, 64);
  $('dra').textContent = l.knapp; $('dra').disabled = l.av; $('arborta').disabled = !dragen; $('omgang').textContent = l.info;
  $('elever').innerHTML = (k?.elever || []).map(e => `<button type="button" data-id="${esc(e.id)}" aria-pressed="${!b.has(e.id)}">${esc(e.namn)}</button>`).join('');
  if (liten) ritaLiten(l);
}

/* ---------- Det lilla fönstret ----------
   Chrome, Edge och Firefox på dator kan visa ett fönster som alltid ligger överst (Document Picture-in-Picture).
   I andra webbläsare öppnas ett vanligt litet fönster, som kan hamna bakom andra program. */
const KAN_LIGGA_OVERST = 'documentPictureInPicture' in window;

async function oppnaLiten() {
  if (liten) return liten.close();
  const w = KAN_LIGGA_OVERST ? await documentPictureInPicture.requestWindow({ width: 320, height: 190 }) : window.open('', 'namnplockare', 'width=320,height=190');
  if (!w) { $('popuptext').textContent = 'Webbläsaren stoppade fönstret. Tillåt popupfönster för sidan och försök igen.'; return; }
  const d = w.document, h = document.documentElement;
  d.documentElement.lang = 'sv'; d.title = 'Namnplockare';
  Object.assign(d.documentElement.dataset, { profil: h.dataset.profil, stil: h.dataset.stil, theme: h.dataset.theme });
  d.head.innerHTML = [...document.querySelectorAll('link[rel="stylesheet"]')].map(s => `<link rel="stylesheet" href="${s.href}">`).join('');
  d.body.className = 'pt liten';
  d.body.innerHTML = `<p class="namnet" id="namnet" role="status"></p>
    <div class="rad"><button class="pt-knapp" type="button" id="dra"></button><button class="pt-knapp pt-knapp--sekundar" type="button" id="arborta">Borta</button></div>
    <p class="info" id="info"></p>`;
  d.getElementById('dra').onclick = dra; d.getElementById('arborta').onclick = arBorta;
  liten = w;
  const om = () => liten && ritaLiten(lage());
  w.addEventListener('resize', om);
  d.addEventListener('keydown', tangent);
  w.addEventListener('pagehide', () => { liten = null; if (drar) { drar = false; $('burk').classList.remove('skakar'); rita(); } $('popup').textContent = 'Öppna litet fönster'; });
  d.querySelectorAll('link').forEach(s => s.addEventListener('load', om)); d.fonts?.addEventListener('loadingdone', om);
  $('popup').textContent = 'Stäng litet fönster';
  om(); d.getElementById('dra').focus();
}

function ritaLiten(l) {
  const d = liten.document, id = x => d.getElementById(x);
  id('dra').textContent = l.knapp; id('dra').disabled = l.av; id('arborta').disabled = !dragen; id('info').textContent = l.info;
  skrivNamn(id('namnet'), l, Math.min(120, liten.innerHeight * .4));
}

/* ---------- Snabbtangenter ----------
   Bokstäverna fungerar när namnplockaren är aktiv. F13 till F15 finns inte på vanliga tangentbord och
   krockar därför inte med något. Dem skickar AutoHotkey-skriptet (namnplockare.ahk) när PowerPoint är framme. */
const TANGENTER = { d: dra, b: arBorta, o: borjaOm, l: () => $('popup').click(), F13: dra, F14: arBorta, F15: borjaOm };

function tangent(e) {
  const namn = e.key.length === 1 ? e.key.toLowerCase() : e.key, gor = TANGENTER[namn];
  if (!gor || e.repeat || (namn.length === 1 && (e.ctrlKey || e.altKey || e.metaKey))) return;
  e.preventDefault(); gor();
}

/* ---------- Händelser ---------- */
document.addEventListener('keydown', tangent);
$('klasser').onclick = e => { const b = e.target.closest('button'); if (b) { dragen = null; Klasser.valj(b.dataset.id); } };
$('elever').onclick = e => { const b = e.target.closest('button'); if (b) Klasser.sattBorta(b.dataset.id, b.getAttribute('aria-pressed') === 'true'); };
$('dra').onclick = dra; $('arborta').onclick = arBorta; $('omstart').onclick = borjaOm; $('igen').onchange = rita;
$('popup').onclick = oppnaLiten;
if (!KAN_LIGGA_OVERST) $('popuptext').textContent = 'Den här webbläsaren kan inte hålla fönstret överst. Använd Edge, Chrome eller Firefox på en dator.';
window.addEventListener('resize', rita);
document.fonts?.ready.then(rita);
Klasser.vidAndring(rita);
rita();
