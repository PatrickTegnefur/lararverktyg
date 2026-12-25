/* Miniräknarens sida: knappar, visning, historik, tavelläge och litet fönster.
   Själva räknandet finns i rakna.js. */
const $ = id => document.getElementById(id);
const raknare = $('raknare');                  // hela räknaren, flyttas till det lilla fönstret när det är öppet
const uttryckEl = $('uttryck'), svarEl = $('svar'), doljKnapp = $('dolj'), decimalKnapp = $('decimaler'), merKnapp = $('mer');   // hittas inte med $ när räknaren har flyttats
const MAX_SIFFROR = 20, MAX_HISTORIK = 50;

let uttryck = [];                              // det som skrivs in, se rakna.js
let svar = null;                               // värdet efter =, annars null
let felet = '';                                // felmeddelande efter =
let bytteTecken = false;                       // true direkt efter ±, så att fler siffror hamnar innanför parentesen
let liten = null;                              // det lilla fönstret, när det är öppet

/* ---------- Spara i webbläsaren ---------- */
const las = (lager, nyckel, annars) => { try { return JSON.parse(lager.getItem(nyckel)) ?? annars; } catch { return annars; } };
const skriv = (lager, nyckel, varde) => { try { lager.setItem(nyckel, JSON.stringify(varde)); } catch { /* privat läge */ } };

// Bara decimalerna sparas. Sidan ska alltid öppnas som en vanlig miniräknare, med knappar och utan något runt om.
const val = { decimaler: las(localStorage, 'lv-miniraknare', {}).decimaler === true, dolj: false, tavla: false };
const sparaVal = () => skriv(localStorage, 'lv-miniraknare', { decimaler: val.decimaler });

// Historiken finns kvar tills fliken stängs. BigInt kan inte sparas direkt, så talen görs om till text.
const packa = v => typeof v === 'object' ? { n: String(v.n), d: String(v.d), ungefar: v.ungefar } : v;
const packaUpp = v => typeof v === 'object' ? { n: BigInt(v.n), d: BigInt(v.d), ungefar: v.ungefar } : v;
let historik = las(sessionStorage, 'lv-miniraknare-historik', []).map(r => ({ uttryck: r.uttryck.map(packaUpp), svar: packaUpp(r.svar) }));
const sparaHistorik = () => skriv(sessionStorage, 'lv-miniraknare-historik', historik.map(r => ({ uttryck: r.uttryck.map(packa), svar: packa(r.svar) })));

/* ---------- Vad är det i listan? ---------- */
const arTal = t => typeof t === 'string' && /^\d/.test(t);
const arSvar = t => typeof t === 'object';
const arRaknesatt = t => t === '+' || t === '−' || t === '·' || t === '÷';
const arKlar = t => t !== undefined && (arTal(t) || arSvar(t) || t === ')' || t === '²');   // här kan ett räknesätt komma
const sist = () => uttryck[uttryck.length - 1];
const oppna = lista => lista.reduce((k, t) => k + (t === '(') - (t === ')'), 0);

/* ---------- Skriva in ---------- */
function borjaSkriva(fortsatt) {               // efter = börjar man om, eller fortsätter med svaret
  if (svar) uttryck = fortsatt ? [svar] : [];
  svar = null; felet = '';
}
const gangerOmDetBehovs = () => { if (arKlar(sist())) uttryck.push('·'); };    // 2( skrivs ut som 2 · (

function siffra(s) {
  borjaSkriva(false);
  if (bytteTecken) {
    const i = uttryck.length - 2;              // talet innanför (−3)
    if (arTal(uttryck[i])) uttryck[i] = laggTill(uttryck[i], s);
    return;
  }
  if (arTal(sist())) uttryck.push(laggTill(uttryck.pop(), s));
  else { gangerOmDetBehovs(); uttryck.push(s === ',' ? '0,' : s); }
}
function laggTill(tal, s) {
  if (s === ',') return tal.includes(',') ? tal : tal + ',';
  if (tal === '0') return s;
  return tal.replace(',', '').length < MAX_SIFFROR ? tal + s : tal;
}

function raknesatt(op) {
  borjaSkriva(true);
  if (arKlar(sist())) return void uttryck.push(op);
  if (op === '−' && sist() !== '−') return void uttryck.push(op);              // negativt tal: 5 · −3
  if (op === '−' && arKlar(uttryck[uttryck.length - 2])) return void uttryck.push(op);   // 5 − −3
  let i = uttryck.length;                      // annars byts räknesättet ut
  while (i && arRaknesatt(uttryck[i - 1])) i--;
  if (i && arKlar(uttryck[i - 1])) uttryck.splice(i, uttryck.length, op);
}

function kvadrat() { borjaSkriva(true); if (arKlar(sist())) uttryck.push('²'); }
function rot() { borjaSkriva(false); gangerOmDetBehovs(); uttryck.push('√'); }
function vanster() { borjaSkriva(false); gangerOmDetBehovs(); uttryck.push('('); }
function hoger() { borjaSkriva(true); if (oppna(uttryck) > 0 && arKlar(sist())) uttryck.push(')'); }

function bytTecken() {                         // 3 blir (−3) och tillbaka
  borjaSkriva(true);
  const n = uttryck.length;
  if (arSvar(sist())) uttryck.push(Rakna.minus(uttryck.pop()));
  else if (arTal(sist())) { uttryck.push('(', '−', uttryck.pop(), ')'); return true; }
  else if (uttryck[n - 1] === ')' && arTal(uttryck[n - 2]) && uttryck[n - 3] === '−' && uttryck[n - 4] === '(') uttryck.splice(n - 4, 4, uttryck[n - 2]);
  else if (!arKlar(sist())) uttryck.push('(', '−');
}

function radera() {                            // efter = kan man ändra i uttrycket igen
  if (svar) { svar = null; return; }
  felet = '';
  const t = uttryck.pop();
  if (arTal(t) && t.length > 1) uttryck.push(t.slice(0, -1));
}

function rensa() { uttryck = []; svar = null; felet = ''; }

function sistaSteget() {                            // = en gång till upprepar det sista: 2 + 3 = 5, = 8, = 11
  let djup = 0;
  for (let i = uttryck.length - 1; i > 0; i--) {
    if (uttryck[i] === ')') djup++;
    if (uttryck[i] === '(') djup--;
    if (!djup && arRaknesatt(uttryck[i]) && arKlar(uttryck[i - 1])) return uttryck.slice(i);
  }
  return null;
}

function likaMed() {
  if (svar) {
    const slut = sistaSteget(); if (!slut) return;
    uttryck = [svar, ...slut]; svar = null;
  }
  if (!uttryck.length) return;
  const hela = uttryck.map(t => arTal(t) ? t.replace(/,$/, '') : t);
  for (let k = oppna(hela); k > 0; k--) hela.push(')');                        // glömda parenteser stängs
  try {
    const v = Rakna.berakna(hela);
    uttryck = hela; svar = v; felet = '';
    if (hela.length === 1) return;             // bara ett tal är ingen uträkning
    historik.unshift({ uttryck: hela, svar: v }); historik.length = Math.min(historik.length, MAX_HISTORIK);
    sparaHistorik(); ritaHistorik();
  } catch (e) { felet = e.message; }
}

/* ---------- Visa ---------- */
const antalDecimaler = () => val.decimaler ? 15 : 7;

function svarSomText(v) {                      // ett svar man räknar vidare med: 0,3333333…
  const r = Rakna.visa(v, antalDecimaler(), true);
  return r.text + (r.avrundad && !r.text.includes('10') ? '…' : '');
}

/* Gör HTML av uttrycket. Rottecknet får ett streck över det som roten gäller. */
function uttryckHtml(lista) {
  let i = 0;
  function bit() {                             // ett tal, en parentes eller en rot, med eventuell upphöjd tvåa
    const t = lista[i++]; let ut;
    if (t === undefined) return '';
    if (arSvar(t)) {
      const s = svarSomText(t);
      ut = (i > 1 || lista[i] === '²') && /[−·]/.test(s) ? `(${s})` : s;
    } else if (t === '√') ut = `<span class="rot">√<span>${bit() || '&nbsp;'}</span></span>`;
    else if (t === '(') {
      ut = '(' + rad();
      if (lista[i] === ')') { i++; ut += ')'; } else ut += '<span class="saknas">)</span>';
    } else ut = Rakna.visaTal(t);
    while (lista[i] === '²') { i++; ut += '²'; }
    return ut;
  }
  function rad() {
    let ut = '', klar = false;
    while (i < lista.length && lista[i] !== ')') {
      if (arRaknesatt(lista[i])) { ut += klar ? ` ${lista[i]} ` : lista[i]; klar = false; i++; }
      else { ut += bit(); klar = true; }
    }
    return ut;
  }
  return rad();
}

function svarHtml(v) { const r = Rakna.visa(v, antalDecimaler()); return `${r.avrundad ? '≈' : '='} ${r.text}`; }

function passa(el, minst) {                    // minskar texten tills den får plats
  let st = 1; el.style.fontSize = '';
  const bas = parseFloat(getComputedStyle(el).fontSize);
  while (st > minst && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) { st -= .05; el.style.fontSize = bas * st + 'px'; }
}

function rita() {
  uttryckEl.innerHTML = uttryckHtml(uttryck) || '<span class="saknas">0</span>';
  svarEl.textContent = felet || (svar ? svarHtml(svar) : '');
  svarEl.classList.toggle('fel', !!felet);
  passa(uttryckEl, .5); uttryckEl.scrollTop = uttryckEl.scrollHeight;
  passa(svarEl, .3);
}

function ritaHistorik() {
  $('historik').innerHTML = historik.map((r, i) => `<li><button type="button" data-uttryck="${i}" title="Hämta uttrycket">${uttryckHtml(r.uttryck)}</button><button type="button" data-svar="${i}" title="Räkna vidare med svaret">${svarHtml(r.svar)}</button></li>`).join('');
  $('tom').hidden = historik.length > 0; $('historiktext').hidden = $('toem').hidden = !historik.length;
}

/* ---------- Knappar och tangenter ---------- */
const GOR = {
  ',': () => siffra(','), '+': () => raknesatt('+'), '−': () => raknesatt('−'), '·': () => raknesatt('·'), '÷': () => raknesatt('÷'),
  '(': vanster, ')': hoger, '²': kvadrat, '√': rot, '±': bytTecken, '=': likaMed, radera, rensa
};
for (let k = 0; k <= 9; k++) GOR[k] = () => siffra(String(k));

function gor(namn) {
  const inne = bytteTecken && /^[\d,]$/.test(namn);
  if (!inne) bytteTecken = false;
  if (GOR[namn]() === true) bytteTecken = true;
  rita();
}

const TANGENTER = {
  '.': ',', '-': '−', '*': '·', '×': '·', '/': '÷', 'Enter': '=', 'Backspace': 'radera', 'Escape': 'rensa', 'Delete': 'rensa',
  '^': '²', k: '²', r: '√', n: '±', c: 'rensa'
};
const VISNING = { d: () => decimalKnapp.click(), h: () => doljKnapp.click(), l: oppnaLiten, t: tavla, m: () => visaMer($('sidan').hidden) };

function tangent(e) {
  if (e.ctrlKey || e.altKey && !e.getModifierState('AltGraph') || e.metaKey) return;
  const knapp = e.target.closest?.('button, a, summary, input');
  if (knapp && (e.key === ' ' || e.key === 'Enter')) return;                   // knappen man har tabbat till ska fungera som vanligt
  const namn = e.key.length === 1 ? e.key.toLowerCase() : e.key, vad = TANGENTER[namn] ?? namn;
  if (Object.hasOwn(VISNING, namn)) { if (!e.repeat) VISNING[namn](); }
  else if (Object.hasOwn(GOR, vad)) gor(vad);
  else return;
  e.preventDefault();
}
document.addEventListener('keydown', tangent);

// En knapp man klickat på släpper fokus, så att Enter efteråt betyder = och inte trycker på knappen igen
const slappFokus = e => { if (e.detail) e.target.closest?.('button, input, summary')?.blur(); };
document.addEventListener('click', slappFokus);

raknare.addEventListener('click', e => { const b = e.target.closest('[data-gor]'); if (b) gor(b.dataset.gor); });

$('historik').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  bytteTecken = false;
  if (b.dataset.uttryck) { uttryck = [...historik[b.dataset.uttryck].uttryck]; svar = null; felet = ''; }
  else { borjaSkriva(false); gangerOmDetBehovs(); uttryck.push(historik[b.dataset.svar].svar); }
  rita();
};
$('toem').onclick = () => { historik = []; sparaHistorik(); ritaHistorik(); };

/* ---------- Visning: decimaler, dölj knappar, tavelläge ---------- */
function visaVal() {
  decimalKnapp.checked = val.decimaler;
  raknare.classList.toggle('utan-knappar', val.dolj);
  doljKnapp.setAttribute('aria-expanded', !val.dolj);
  doljKnapp.setAttribute('aria-label', val.dolj ? 'Visa knapparna' : 'Dölj knapparna'); doljKnapp.title = doljKnapp.getAttribute('aria-label');
  document.body.classList.toggle('tavla', val.tavla);
  $('tavla').textContent = val.tavla ? 'Avsluta tavelläge' : 'Tavelläge';
}
function andraVal(namn, varde) { val[namn] = varde; sparaVal(); visaVal(); rita(); }

decimalKnapp.onchange = e => { andraVal('decimaler', e.target.checked); ritaHistorik(); };
doljKnapp.onclick = () => {
  // Håll platsen lika hög, så att fönstret och knappen står kvar när knappsatsen fälls ihop
  $('plats').style.minHeight = val.dolj || liten ? '' : raknare.offsetHeight + 'px';
  andraVal('dolj', !val.dolj);
  if (liten) try { liten.resizeTo(liten.outerWidth, val.dolj ? 230 : 540); } catch { /* alla webbläsare tillåter inte det */ }
  rita();
};

function visaMer(visa) {                       // historik och inställningar är dolda tills man ber om dem
  $('sidan').hidden = !visa;
  document.body.classList.toggle('mer', visa);
  merKnapp.setAttribute('aria-expanded', visa);
  rita();
}
merKnapp.onclick = () => visaMer($('sidan').hidden);

function tavla() {                             // stor räknare som fyller skärmen
  if (liten) liten.close();
  const pa = !val.tavla;
  andraVal('tavla', pa);
  $('plats').style.minHeight = '';
  visaMer(false);
  if (pa) document.documentElement.requestFullscreen?.().catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen();
}
$('tavla').onclick = tavla;
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && val.tavla) andraVal('tavla', false); });

/* ---------- Det lilla fönstret ----------
   Fungerar som i namnplockaren. Hela räknaren flyttas dit och tillbaka, så uttrycket följer med. */
const KAN_LIGGA_OVERST = 'documentPictureInPicture' in window;
if (!KAN_LIGGA_OVERST) $('popuptext').textContent = 'Den här webbläsaren kan inte hålla fönstret överst. Använd Edge, Chrome eller Firefox på en dator.';

async function oppnaLiten() {
  if (liten) return liten.close();
  const matt = { width: 300, height: val.dolj ? 200 : 500 };
  let w = null;
  try { w = KAN_LIGGA_OVERST ? await documentPictureInPicture.requestWindow(matt) : window.open('', 'miniraknare', `width=${matt.width},height=${matt.height}`); } catch { /* visas nedan */ }
  if (!w) { $('popuptext').textContent = 'Webbläsaren stoppade fönstret. Tillåt popupfönster för sidan och försök igen.'; return; }
  if (val.tavla) tavla();
  visaMer(false);
  liten = w;
  const d = w.document;
  d.documentElement.lang = 'sv'; d.title = 'Miniräknare';
  d.head.innerHTML = [...document.querySelectorAll('link[rel="stylesheet"]')].map(s => `<link rel="stylesheet" href="${s.href}">`).join('');
  d.body.className = 'pt liten';
  d.body.replaceChildren(raknare);
  foljTema();
  $('borta').hidden = false; $('popup').textContent = 'Stäng litet fönster';
  d.addEventListener('keydown', tangent); d.addEventListener('click', slappFokus);
  w.addEventListener('resize', rita);
  d.querySelectorAll('link').forEach(s => s.addEventListener('load', rita)); d.fonts?.addEventListener('loadingdone', rita);
  w.addEventListener('pagehide', () => {
    liten = null; $('plats').append(raknare);
    $('borta').hidden = true; $('popup').textContent = 'Öppna litet fönster'; rita();
  });
  rita();
}
$('popup').onclick = $('tillbaka').onclick = oppnaLiten;

function foljTema() {                          // det lilla fönstret har samma tema som sidan
  const h = document.documentElement.dataset;
  if (liten) Object.assign(liten.document.documentElement.dataset, { profil: h.profil, stil: h.stil, theme: h.theme });
}
new MutationObserver(() => { foljTema(); rita(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-storlek'] });

window.addEventListener('resize', () => { $('plats').style.minHeight = ''; rita(); });
document.fonts?.ready.then(rita);
visaVal(); ritaHistorik(); rita();
