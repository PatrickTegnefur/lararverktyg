/* Klasstimern: sidan, det lilla fönstret och ljudet. Själva tiden räknas i klocka.js. */
const TIDER = [1, 2, 3, 5, 10, 15, 20, 30];
const FORSLAG = ['Eget', 'Par', 'Grupp', 'Alla', 'Paus'];
/* Samma arbetssätt har alltid samma färg. Egna namn får färg i tur och ordning. */
const FARGER = { eget: 'teal', ensam: 'teal', par: 'gul', alla: 'rosa', grupp: 'bla', paus: 'gra' };
const EXTRA = ['orange', 'lila'];
const HOGST_DELAR = 8, HOGST_PASS = 12, NYCKEL = 'lv-klasstimer';

/* Elementen hämtas en gång, så att de går att nå även när timern ligger i det lilla fönstret. */
const el = Object.fromEntries([...document.querySelectorAll('[id]')].map(e => [e.id, e]));
const klockslag = new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', minute: '2-digit' });

let val = { tpd: [{ namn: 'Tänk', min: 2 }, { namn: 'Par', min: 3 }, { namn: 'Dela', min: 5 }], vantaTpd: true, form: 'stapel', utseende: 'hel', medFagel: false, melodi: 'niva', musik: 'av', fort: '30', vanta: false, sparade: [], passnamn: '', lage: 'tid', min: 5, ljud: true, delar: [{ namn: 'Eget', min: 5 }, { namn: 'Par', min: 15 }, { namn: 'Alla', min: 20 }] };
try {
  const s = JSON.parse(localStorage.getItem(NYCKEL));
  if (s && Array.isArray(s.delar) && s.delar.length) val = { ...val, ...s, sparade: Array.isArray(s.sparade) ? s.sparade : [] };
} catch { /* trasigt eller spärrat minne: börja med förvalen */ }
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(val)); } catch { /* sidan fungerar ändå */ } };

/* Tänka-par-dela är en egen plan med tre fasta delar. Bara tiderna går att ändra, och den rör inte planen under Flera delar. */
const TPD = [{ namn: 'Tänk', farg: 'teal', gor: 'Tyst, på egen hand' }, { namn: 'Par', farg: 'gul', gor: 'Jämför era svar två och två' }, { namn: 'Dela', farg: 'rosa', gor: 'Berätta för klassen' }];
const tpd = () => val.lage === 'tpd', flera = () => val.lage !== 'tid';
const plan = () => tpd() ? val.tpd : val.delar;
const vantaval = () => tpd() ? 'vantaTpd' : 'vanta';
const delar = () => flera() ? plan() : [{ namn: '', min: val.min }];
const minuter = () => delar().map(d => d.min);
const fargen = i => tpd() ? TPD[i].farg : flera() ? FARGER[plan()[i].namn.trim().toLowerCase()] || EXTRA[i % EXTRA.length] : 'teal';
const namnet = i => plan()[i].namn.trim() || `Del ${i + 1}`;

let k = Klocka.ny(minuter()), liten = null;

/* ---------- Rita ---------- */
function text(e, t) { if (e.textContent !== t) e.textContent = t; }

function rita() {
  const nu = Date.now(), kvar = Klocka.kvar(k, nu), klar = Klocka.klar(k), gar = k.slut !== null;
  const sek = Math.ceil(kvar / 1000), tid = Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0');

  text(el.tid, tid);
  text(el.namn, klar ? 'Tiden är slut' : flera() ? namnet(k.i) : '');
  text(el.gor, tpd() && !klar ? TPD[k.i].gor : '');
  text(el.sedan, !flera() || klar ? '' : Klocka.sista(k) ? 'Sista delen' : `Sedan ${namnet(k.i + 1)}, ${skrivTid(k.langd[k.i + 1] / MINUT)} min`);
  text(el.start, klar ? 'Börja om' : Klocka.vantar(k) ? 'Nästa del' : gar ? 'Pausa' : k.borjat ? 'Fortsätt' : 'Starta');
  document.title = k.borjat ? `${tid} ${flera() && !klar ? namnet(k.i) : 'Klasstimer'}` : 'Klasstimer';

  const rutor = val.utseende === 'rutor', bitar = bitarna(k, kvar, rutor), farg = fargen;
  if (val.form === 'ring') ritaRing(el.ring, bitar, farg, rutor); else ritaStapel(el.stapel, bitar, farg);

  Object.assign(el.timer.dataset, { tpd: tpd() ? 'ja' : 'nej', flera: flera() ? 'ja' : 'nej', namn: el.namn.textContent ? 'ja' : 'nej', gar: gar ? 'ja' : 'nej' });
  el.tid.disabled = gar;                          // tiden går att skriva när klockan står still
  el.nasta.disabled = Klocka.sista(k);
  el.minus.disabled = kvar <= MINUT;
  el.om.disabled = !k.borjat;
  el.val.hidden = k.borjat;                       // under passet syns bara timern
  if (flera() && !k.borjat) {
    const summa = minuter().reduce((a, b) => a + b, 0);
    text(el.summa, `${skrivTid(summa)} min. Startar du nu är ni klara ${klockslag.format(nu + summa * MINUT)}.`);
  }
}

function ritaVal() {
  el.lagen.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lage === val.lage));
  el.tider.hidden = flera(); el.planen.hidden = !flera(); el.planen.dataset.tpd = tpd() ? 'ja' : 'nej';
  el.tider.innerHTML = TIDER.map(m => `<button class="pt-pill" type="button" data-min="${m}" aria-pressed="${m === val.min}">${m} min</button>`).join('');
  el.nya.innerHTML = FORSLAG.map(n => `<button class="pt-pill" type="button" data-namn="${n}" ${plan().length >= HOGST_DELAR ? 'disabled' : ''}>+ ${n}</button>`).join('');
  el.delar.innerHTML = plan().map((d, i) => `<li>
      <span class="farg" style="background: var(--${fargen(i)})"></span>
      <input class="falt" data-i="${i}" maxlength="24" ${tpd() ? 'readonly' : ''} aria-label="Namn på del ${i + 1}" autocomplete="off">
      <button class="rund" type="button" data-i="${i}" data-gor="-1" aria-label="En minut mindre">−</button>
      <input class="falt min" data-tid="${i}" value="${skrivTid(d.min)}" maxlength="6" autocomplete="off" aria-label="Minuter för del ${i + 1}"><span>min</span>
      <button class="rund" type="button" data-i="${i}" data-gor="1" aria-label="En minut till">+</button>
      <button class="rund tyst upp" type="button" data-i="${i}" data-gor="upp" aria-label="Flytta upp del ${i + 1}" ${i ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6"/></svg></button>
      <button class="rund tyst ned" type="button" data-i="${i}" data-gor="ned" aria-label="Flytta ned del ${i + 1}" ${i < plan().length - 1 ? '' : 'disabled'}><svg viewBox="0 0 24 24"><path d="M6 10l6 6 6-6"/></svg></button>
      <button class="rund tyst bort" type="button" data-i="${i}" data-gor="bort" aria-label="Ta bort del ${i + 1}" ${plan().length === 1 ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </li>`).join('');
  el.vantan.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.vanta === 'ja') === val[vantaval()]));
  ritaPass();
  el.delar.querySelectorAll('input[data-i]').forEach((f, i) => { f.value = plan()[i].namn; });
}

/* ---------- Sparade pass ----------
   Ett pass är ett namn och en kopia av delarna. Stämmer planen med ett sparat pass går det att ta bort,
   annars går det att spara. Ett namn som redan finns skrivs över. */
const likadana = p => JSON.stringify(p.delar) === JSON.stringify(val.delar);
function ritaPass() {
  const valt = val.sparade.find(p => p.namn === val.passnamn && likadana(p)) || val.sparade.find(likadana);
  el.pass.replaceChildren(...val.sparade.map((p, i) => {
    const b = document.createElement('button');
    b.className = 'pt-pill'; b.type = 'button'; b.dataset.pass = i; b.textContent = p.namn; b.setAttribute('aria-pressed', p === valt);
    return b;
  }));
  el.pass.hidden = !val.sparade.length;
  el.sparapass.textContent = valt ? 'Ta bort passet' : 'Spara passet';
  el.sparapass.dataset.valt = valt ? val.sparade.indexOf(valt) : '';
  el.sparapass.disabled = !valt && val.sparade.length >= HOGST_PASS && !val.sparade.some(p => p.namn === val.passnamn);
  el.passform.hidden = true; el.sparapass.hidden = false;
}

/* Planen har ändrats: spara den och ställ klockan på början. */
function nyPlan() { spara(); k = Klocka.ny(minuter()); ritaVal(); rita(); }

/* ---------- Knapparna på timern ---------- */
function startaPausa() {
  forberedLjud();
  if (Klocka.klar(k)) return borjaOm();
  if (Klocka.vantar(k)) return nasta();
  if (k.slut === null) Klocka.start(k, Date.now()); else Klocka.paus(k, Date.now());
  spelaMusik(); rita();
}
function borjaOm() { k = Klocka.ny(minuter()); rita(); }
function nasta() {
  const vantade = Klocka.vantar(k);
  Klocka.nasta(k, Date.now());
  if (vantade) Klocka.start(k, Date.now());        // delen som väntade börjar direkt
  rita();
}
const stega = (min, m) => min + m > 0 && min + m <= HOGST_MIN ? min + m : min;
function andra(m) {
  if (k.borjat) { Klocka.andra(k, m, Date.now()); return rita(); }
  const d = flera() ? plan()[0] : val;          // före start ändras själva planen
  d.min = stega(d.min, m);
  nyPlan();
}

el.start.onclick = startaPausa; el.om.onclick = borjaOm; el.nasta.onclick = nasta;
el.minus.onclick = () => andra(-1); el.plus.onclick = () => andra(1);

/* ---------- Välja tid och bygga delar ---------- */
el.lagen.onclick = e => { const b = e.target.closest('button'); if (b) { val.lage = b.dataset.lage; nyPlan(); } };
el.tider.onclick = e => { const b = e.target.closest('button'); if (b) { val.min = +b.dataset.min; nyPlan(); el.tider.querySelector('[aria-pressed="true"]').focus(); } };
el.nya.onclick = e => { const b = e.target.closest('button'); if (b) { plan().push({ namn: b.dataset.namn, min: 5 }); nyPlan(); el.nya.querySelector(`[data-namn="${b.dataset.namn}"]`).focus(); } };
el.delar.onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i, gor = b.dataset.gor;
  if (gor === 'upp' || gor === 'ned') {
    const j = gor === 'upp' ? i - 1 : i + 1;
    [plan()[i], plan()[j]] = [plan()[j], plan()[i]];
    nyPlan();
    const [forst, sedan] = [gor, gor === 'upp' ? 'ned' : 'upp'].map(g => el.delar.querySelector(`[data-i="${j}"][data-gor="${g}"]`));
    return (forst.disabled ? sedan : forst).focus();
  }
  if (gor === 'bort') plan().splice(i, 1);
  else plan()[i].min = stega(plan()[i].min, +gor);
  nyPlan();
  el.delar.querySelector(`[data-i="${Math.min(i, plan().length - 1)}"][data-gor="${gor}"]`).focus();
};
el.delar.oninput = e => {
  if (e.target.dataset.tid) return;
  const i = +e.target.dataset.i;
  plan()[i].namn = e.target.value; spara(); rita(); ritaPass();
  el.delar.querySelectorAll('.farg')[i].style.background = `var(--${fargen(i)})`;
};

el.delar.onchange = e => {
  const i = e.target.dataset.tid; if (!i) return;
  plan()[i].min = tolkaTid(e.target.value) ?? plan()[i].min;   // går det inte att tolka kommer den gamla tiden tillbaka
  e.target.value = skrivTid(plan()[i].min);
  spara(); k = Klocka.ny(minuter()); rita(); ritaPass();
};
el.vantan.onclick = e => { const b = e.target.closest('button'); if (b) { val[vantaval()] = b.dataset.vanta === 'ja'; spara(); ritaVal(); } };
el.pass.onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const p = val.sparade[b.dataset.pass];
  val.delar = structuredClone(p.delar); val.passnamn = p.namn; nyPlan();
  el.pass.children[b.dataset.pass].focus();
};
el.sparapass.onclick = () => {
  const valt = el.sparapass.dataset.valt;
  if (valt !== '') { val.passnamn = val.sparade[valt].namn; val.sparade.splice(valt, 1); spara(); ritaPass(); return el.sparapass.focus(); }
  el.passfalt.value = val.passnamn || `${plan().map((d, i) => namnet(i)).join(', ').slice(0, 30)} ${skrivTid(minuter().reduce((a, b) => a + b, 0))} min`;
  el.passform.hidden = false; el.sparapass.hidden = true; el.passfalt.focus(); el.passfalt.select();
};
el.passform.onsubmit = e => {
  e.preventDefault();
  const namn = el.passfalt.value.trim(); if (!namn) return el.passfalt.focus();
  const nytt = { namn, delar: structuredClone(val.delar) }, i = val.sparade.findIndex(p => p.namn === namn);
  if (i >= 0) val.sparade[i] = nytt; else val.sparade.push(nytt);
  val.passnamn = namn; spara(); ritaPass(); el.sparapass.focus();
};
el.passfalt.onkeydown = e => { if (e.key === 'Escape') { ritaPass(); el.sparapass.focus(); } };

/* ---------- Skriva tiden direkt i timern (Enter sparar, Esc ångrar) ---------- */
el.tid.onclick = () => {
  el.skriv.value = el.tid.textContent.replace(/:00$/, '');
  el.tid.hidden = true; el.skriv.hidden = false; el.skriv.focus(); el.skriv.select();
};
function skrivKlart(anvand) {
  if (el.skriv.hidden) return;
  const oandrad = el.skriv.value === el.tid.textContent.replace(/:00$/, ''), min = tolkaTid(el.skriv.value);
  el.skriv.hidden = true; el.tid.hidden = false;
  if (!anvand || oandrad || !min) return;
  if (k.borjat) { Klocka.stall(k, min); return rita(); }
  (flera() ? plan()[0] : val).min = min;
  nyPlan();
}
el.skriv.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); skrivKlart(e.key === 'Enter'); el.start.focus(); } };
el.skriv.onblur = () => skrivKlart(true);

/* ---------- Stapel eller cirkel ---------- */
const FONSTER = { stapel: [380, 250], ring: [320, 370] };
function ritaForm() {
  el.timer.dataset.fagel = val.medFagel ? 'ja' : 'nej'; el.timer.dataset.utseende = val.utseende;
  el.timer.dataset.form = val.form;
}
function bytForm() { val.form = val.form === 'ring' ? 'stapel' : 'ring'; spara(); ritaForm(); rita(); }

/* ---------- Ljud ---------- */
let ljud = null;
function forberedLjud() { try { ljud ||= new AudioContext(); ljud.resume(); } catch { /* inget ljud på den här datorn */ } }
let spelas = null;
function spela(vad, melodi = val.melodi) {
  if (!val.ljud || !ljud) return;
  Musik.damp();
  if (spelas) spelas.gain.setTargetAtTime(0, ljud.currentTime, .03);
  spelas = spelaMelodi(ljud, melodi, vad);
}
/* Musiken går bara när tiden går. Mot slutet av varje del skyndar den på, val.fort säger hur många sekunder före.
   En del som är kortare än så spelas i vanligt tempo. */
function spelaMusik() {
  const gar = k.slut !== null;
  if (!ljud || !val.ljud || val.musik === 'av' || !(gar || provar)) return Musik.stopp();
  const brattom = gar && k.langd[k.i] > val.fort * 1000 && Klocka.kvar(k, Date.now()) <= val.fort * 1000;
  Musik.fyll(ljud, val.musik, brattom ? 1.25 : 1);
}
function ritaLjud() { el.ljud.setAttribute('aria-pressed', val.ljud); el.ljud.title = val.ljud ? 'Ljudet är på' : 'Ljudet är av'; }
function bytLjud() {
  val.ljud = !val.ljud; spara(); ritaLjud();
  if (val.ljud) { forberedLjud(); spela('byte'); } else if (spelas) spelas.gain.setTargetAtTime(0, ljud.currentTime, .03);
  spelaMusik();
}
el.ljud.onclick = bytLjud;

/* ---------- Takten ---------- */
function takt() {
  const hande = Klocka.takt(k, Date.now(), val[vantaval()]);
  spelaMusik();
  if (hande) {
    spela(hande);
    el.timer.classList.remove('puls'); void el.timer.offsetWidth; el.timer.classList.add('puls');
  }
  if (hande || k.slut !== null || flera()) rita();
}
try {
  const w = new Worker('takt.js?v=31');
  w.onmessage = takt;
  w.onerror = () => setInterval(takt, 200);
} catch { setInterval(takt, 200); }

/* ---------- Det lilla fönstret ----------
   Chrome, Edge och Firefox på dator kan visa ett fönster som alltid ligger överst (Document Picture-in-Picture).
   I andra webbläsare öppnas ett vanligt litet fönster, som kan hamna bakom andra program. */
const KAN_LIGGA_OVERST = 'documentPictureInPicture' in window;

async function oppnaLiten() {
  if (liten) return liten.close();
  text(el.besked, '');
  let w = null;
  const [width, height] = FONSTER[val.form];
  try {
    w = KAN_LIGGA_OVERST ? await documentPictureInPicture.requestWindow({ width, height }) : window.open('', 'klasstimer', `width=${width},height=${height}`);
  } catch { /* beskedet nedan */ }
  if (!w) return text(el.besked, 'Webbläsaren stoppade fönstret. Tillåt popupfönster för sidan och försök igen.');
  const d = w.document;
  d.documentElement.lang = 'sv'; d.title = 'Klasstimer';
  Object.assign(d.documentElement.dataset, document.documentElement.dataset);
  d.head.innerHTML += [...document.querySelectorAll('link[rel="stylesheet"]')].map(s => `<link rel="stylesheet" href="${s.href}">`).join('');
  d.body.className = 'pt liten';
  d.body.replaceChildren(el.timer);
  liten = w;
  d.addEventListener('keydown', tangent);
  w.addEventListener('pagehide', () => { liten = null; el.plats.prepend(el.timer); el.borta.hidden = true; text(el.popup, 'Litet fönster'); rita(); });
  el.borta.hidden = false; text(el.popup, 'Stäng litet fönster');
  el.start.focus();
}
el.popup.onclick = oppnaLiten;
window.addEventListener('pagehide', () => liten?.close());

el.helskarm.onclick = () => {
  if (liten) liten.close();
  el.timer.requestFullscreen?.().catch(() => text(el.besked, 'Helskärm går inte att öppna här.'));
};

/* ---------- Tangenter: mellanslag startar och pausar, N nästa del, R börja om, C cirkel eller stapel, M ljud av och på ---------- */
function tangent(e) {
  if (e.repeat || el.stilruta.open || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input')) return;
  if (e.key === ' ' && !e.target.closest?.('button, a')) { e.preventDefault(); startaPausa(); }
  if (e.key.toLowerCase() === 'n') nasta();
  if (e.key.toLowerCase() === 'r') borjaOm();
  if (e.key.toLowerCase() === 'c') bytForm();
  if (e.key.toLowerCase() === 'm') bytLjud();
}
document.addEventListener('keydown', tangent);

/* ---------- Rutan Utseende och ljud ---------- */
let provar = false;                                // musiken spelas som prov medan rutan är öppen
function ritaStil() {
  const pillar = (vad, lista, valt) => lista.map(([id, namn]) => `<button class="pt-pill" type="button" data-vad="${vad}" data-id="${id}" aria-pressed="${id === valt}">${namn}</button>`).join('');
  el.stilval.innerHTML = `
    <h3>Form</h3><div class="pt-pillar">${pillar('form', [['stapel', 'Stapel'], ['ring', 'Cirkel']], val.form)}</div>
    <h3>Segment</h3><div class="pt-pillar">${pillar('utseende', [['hel', 'Hela'], ['rutor', 'En ruta per minut']], val.utseende)}
      <button class="pt-pill" type="button" data-vad="medFagel" aria-pressed="${val.medFagel}">Fågeln flyger med</button></div>
    <h3>Signal när en del är slut</h3><div class="pt-pillar">${pillar('melodi', Object.entries(LJUD).map(([id, l]) => [id, l.namn]), val.melodi)}</div>
    <h3>Musik medan tiden går</h3><div class="pt-pillar">${pillar('musik', Object.entries(Musik.LATAR), val.musik)}</div>
    ${val.musik === 'av' ? '' : `<h3>Snabbare tempo mot slutet</h3><div class="pt-pillar">${pillar('fort', [['0', 'Aldrig'], ['10', 'Sista 10 s'], ['30', 'Sista 30 s'], ['60', 'Sista minuten']], val.fort)}</div>`}`;
}
el.stil.onclick = () => { ritaStil(); el.stilruta.showModal(); };
el.stilklar.onclick = () => el.stilruta.close();
el.stilruta.onclick = e => { if (e.target === el.stilruta) el.stilruta.close(); };
el.stilruta.onclose = () => { provar = false; spelaMusik(); };
el.stilval.onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const { vad, id } = b.dataset;
  if (vad === 'medFagel') val.medFagel = !val.medFagel; else val[vad] = id;
  if (vad === 'melodi' || vad === 'musik') { val.ljud = true; ritaLjud(); forberedLjud(); provar = vad === 'musik'; spelaMusik(); }
  if (vad === 'melodi') spela('slut');
  spara(); ritaForm(); rita(); ritaStil();
  el.stilval.querySelector(id ? `[data-vad="${vad}"][data-id="${id}"]` : '[data-vad="medFagel"]').focus();
};

if (new URLSearchParams(location.search).has('tpd')) { val.lage = 'tpd'; k = Klocka.ny(minuter()); }   // länken som slutar på ?tpd
ritaVal(); ritaLjud(); ritaForm(); rita();
