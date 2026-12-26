/* Klasstimern: sidan, det lilla fönstret och ljudet. Själva tiden räknas i klocka.js. */
const TIDER = [1, 2, 3, 5, 10, 15, 20, 30];
const FORSLAG = ['Eget', 'Par', 'Grupp', 'Alla', 'Paus'];
/* Samma arbetssätt har alltid samma färg. Egna namn får färg i tur och ordning. */
const FARGER = { eget: 'teal', ensam: 'teal', par: 'gul', alla: 'rosa', grupp: 'bla', paus: 'gra' };
const EXTRA = ['orange', 'lila'];
const HOGST_DELAR = 8, NYCKEL = 'lv-klasstimer';

/* Elementen hämtas en gång, så att de går att nå även när timern ligger i det lilla fönstret. */
const el = Object.fromEntries([...document.querySelectorAll('[id]')].map(e => [e.id, e]));
const klockslag = new Intl.DateTimeFormat('sv-SE', { hour: '2-digit', minute: '2-digit' });

let val = { form: 'stapel', lage: 'tid', min: 5, ljud: true, delar: [{ namn: 'Eget', min: 5 }, { namn: 'Par', min: 15 }, { namn: 'Alla', min: 20 }] };
try {
  const s = JSON.parse(localStorage.getItem(NYCKEL));
  if (s && Array.isArray(s.delar) && s.delar.length) val = { ...val, ...s };
} catch { /* trasigt eller spärrat minne: börja med förvalen */ }
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(val)); } catch { /* sidan fungerar ändå */ } };

const flera = () => val.lage === 'delar';
const delar = () => flera() ? val.delar : [{ namn: '', min: val.min }];
const minuter = () => delar().map(d => d.min);
const fargen = i => flera() ? FARGER[val.delar[i].namn.trim().toLowerCase()] || EXTRA[i % EXTRA.length] : 'teal';
const namnet = i => val.delar[i].namn.trim() || `Del ${i + 1}`;

let k = Klocka.ny(minuter()), liten = null;

/* ---------- Rita ---------- */
/* En bit av cirkeln. 0 är rakt upp och 1 är ett helt varv medurs. */
function bage(fran, till) {
  const p = (varv, r) => { const v = varv * 2 * Math.PI; return `${(100 + r * Math.sin(v)).toFixed(2)} ${(100 - r * Math.cos(v)).toFixed(2)}`; };
  till = Math.min(till, fran + .9999);            // ett helt varv går inte att rita som en enda båge
  const stor = till - fran > .5 ? 1 : 0;
  return `M${p(fran, 97)}A97 97 0 ${stor} 1 ${p(till, 97)}L${p(till, 80)}A80 80 0 ${stor} 0 ${p(fran, 80)}Z`;
}
/* Varje del tar lika stor plats av varvet som av tiden. Färgen är tiden som är kvar. */
function ritaRing(andelar) {
  const n = k.langd.length, glapp = n > 1 ? .008 : 0, summa = k.langd.reduce((a, b) => a + b, 0);
  if (el.ring.children.length !== n * 3) el.ring.innerHTML = k.langd.map(() => '<path class="spar"/><path/><path class="kant"/>').join('');
  let start = 0;
  k.langd.forEach((l, i) => {
    const slut = start + l / summa, a = start + glapp / 2, b = Math.max(a + .002, slut - glapp / 2), [spar, farg, kant] = [...el.ring.children].slice(i * 3);
    spar.setAttribute('d', bage(a, b)); kant.setAttribute('d', bage(a, b));
    farg.setAttribute('d', andelar[i] > 0 ? bage(b - (b - a) * andelar[i], b) : '');
    farg.style.fill = `var(--${fargen(i)})`;
    start = slut;
  });
}

function text(e, t) { if (e.textContent !== t) e.textContent = t; }

function rita() {
  const nu = Date.now(), kvar = Klocka.kvar(k, nu), klar = Klocka.klar(k), gar = k.slut !== null;
  const sek = Math.ceil(kvar / 1000), tid = Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0');

  text(el.tid, tid);
  text(el.namn, klar ? 'Tiden är slut' : flera() ? namnet(k.i) : '');
  text(el.sedan, !flera() || klar ? '' : Klocka.sista(k) ? 'Sista delen' : `Sedan ${namnet(k.i + 1)}, ${skrivTid(k.langd[k.i + 1] / MINUT)} min`);
  text(el.start, klar ? 'Börja om' : gar ? 'Pausa' : k.borjat ? 'Fortsätt' : 'Starta');
  document.title = k.borjat ? `${tid} ${flera() && !klar ? namnet(k.i) : 'Klasstimer'}` : 'Klasstimer';

  if (el.stapel.children.length !== k.langd.length) el.stapel.innerHTML = k.langd.map(() => '<div><i></i></div>').join('');
  const andelar = k.langd.map((l, i) => i < k.i ? 0 : i > k.i ? 1 : kvar / l);
  if (val.form === 'ring') ritaRing(andelar);
  [...el.stapel.children].forEach((d, i) => {
    d.style.flexGrow = k.langd[i];
    d.firstChild.style.width = andelar[i] * 100 + '%';
    d.firstChild.style.background = `var(--${fargen(i)})`;
  });

  Object.assign(el.timer.dataset, { flera: flera() ? 'ja' : 'nej', namn: el.namn.textContent ? 'ja' : 'nej', gar: gar ? 'ja' : 'nej' });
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
  el.tider.hidden = flera(); el.planen.hidden = !flera();
  el.tider.innerHTML = TIDER.map(m => `<button class="pt-pill" type="button" data-min="${m}" aria-pressed="${m === val.min}">${m} min</button>`).join('');
  el.nya.innerHTML = FORSLAG.map(n => `<button class="pt-pill" type="button" data-namn="${n}" ${val.delar.length >= HOGST_DELAR ? 'disabled' : ''}>+ ${n}</button>`).join('');
  el.delar.innerHTML = val.delar.map((d, i) => `<li>
      <span class="farg" style="background: var(--${fargen(i)})"></span>
      <input class="falt" data-i="${i}" maxlength="24" aria-label="Namn på del ${i + 1}" autocomplete="off">
      <button class="rund" type="button" data-i="${i}" data-gor="-1" aria-label="En minut mindre">−</button>
      <input class="falt min" data-tid="${i}" value="${skrivTid(d.min)}" maxlength="6" autocomplete="off" aria-label="Minuter för del ${i + 1}"><span>min</span>
      <button class="rund" type="button" data-i="${i}" data-gor="1" aria-label="En minut till">+</button>
      <button class="rund bort" type="button" data-i="${i}" data-gor="bort" aria-label="Ta bort del ${i + 1}" ${val.delar.length === 1 ? 'disabled' : ''}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </li>`).join('');
  el.delar.querySelectorAll('input[data-i]').forEach((f, i) => { f.value = val.delar[i].namn; });
}

/* Planen har ändrats: spara den och ställ klockan på början. */
function nyPlan() { spara(); k = Klocka.ny(minuter()); ritaVal(); rita(); }

/* ---------- Knapparna på timern ---------- */
function startaPausa() {
  forberedLjud();
  if (Klocka.klar(k)) return borjaOm();
  if (k.slut === null) Klocka.start(k, Date.now()); else Klocka.paus(k, Date.now());
  rita();
}
function borjaOm() { k = Klocka.ny(minuter()); rita(); }
function nasta() { Klocka.nasta(k, Date.now()); rita(); }
const stega = (min, m) => min + m > 0 && min + m <= HOGST_MIN ? min + m : min;
function andra(m) {
  if (k.borjat) { Klocka.andra(k, m, Date.now()); return rita(); }
  const d = flera() ? val.delar[0] : val;          // före start ändras själva planen
  d.min = stega(d.min, m);
  nyPlan();
}

el.start.onclick = startaPausa; el.om.onclick = borjaOm; el.nasta.onclick = nasta;
el.minus.onclick = () => andra(-1); el.plus.onclick = () => andra(1);

/* ---------- Välja tid och bygga delar ---------- */
el.lagen.onclick = e => { const b = e.target.closest('button'); if (b) { val.lage = b.dataset.lage; nyPlan(); } };
el.tider.onclick = e => { const b = e.target.closest('button'); if (b) { val.min = +b.dataset.min; nyPlan(); el.tider.querySelector('[aria-pressed="true"]').focus(); } };
el.nya.onclick = e => { const b = e.target.closest('button'); if (b) { val.delar.push({ namn: b.dataset.namn, min: 5 }); nyPlan(); el.nya.querySelector(`[data-namn="${b.dataset.namn}"]`).focus(); } };
el.delar.onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i, gor = b.dataset.gor;
  if (gor === 'bort') val.delar.splice(i, 1);
  else val.delar[i].min = stega(val.delar[i].min, +gor);
  nyPlan();
  el.delar.querySelector(`[data-i="${Math.min(i, val.delar.length - 1)}"][data-gor="${gor}"]`).focus();
};
el.delar.oninput = e => {
  if (e.target.dataset.tid) return;
  const i = +e.target.dataset.i;
  val.delar[i].namn = e.target.value; spara(); rita();
  el.delar.querySelectorAll('.farg')[i].style.background = `var(--${fargen(i)})`;
};

el.delar.onchange = e => {
  const i = e.target.dataset.tid; if (!i) return;
  val.delar[i].min = tolkaTid(e.target.value) ?? val.delar[i].min;   // går det inte att tolka kommer den gamla tiden tillbaka
  e.target.value = skrivTid(val.delar[i].min);
  spara(); k = Klocka.ny(minuter()); rita();
};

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
  (flera() ? val.delar[0] : val).min = min;
  nyPlan();
}
el.skriv.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); skrivKlart(e.key === 'Enter'); el.start.focus(); } };
el.skriv.onblur = () => skrivKlart(true);

/* ---------- Stapel eller cirkel ---------- */
const FONSTER = { stapel: [380, 250], ring: [320, 370] };
function ritaForm() {
  el.timer.dataset.form = el.form.dataset.form = val.form;
  el.form.title = val.form === 'ring' ? 'Visa som stapel' : 'Visa som cirkel';
  el.form.setAttribute('aria-label', el.form.title);
}
function bytForm() { val.form = val.form === 'ring' ? 'stapel' : 'ring'; spara(); ritaForm(); rita(); }
el.form.onclick = bytForm;

/* ---------- Ljud ---------- */
let ljud = null;
function forberedLjud() { try { ljud ||= new AudioContext(); ljud.resume(); } catch { /* inget ljud på den här datorn */ } }
function ton(hz, efter) {
  const t = ljud.currentTime + efter, o = ljud.createOscillator(), g = ljud.createGain();
  o.frequency.value = hz; o.connect(g); g.connect(ljud.destination);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .9);
  o.start(t); o.stop(t + 1);
}
/* Två toner när en ny del börjar, tre stigande toner två gånger när allt är slut. */
function spela(vad) {
  if (!val.ljud || !ljud) return;
  if (vad === 'byte') [[523, 0], [659, .3]].forEach(t => ton(...t));
  else [0, 1.6].forEach(d => [392, 523, 659].forEach((hz, i) => ton(hz, d + i * .35)));
}
function ritaLjud() { el.ljud.setAttribute('aria-pressed', val.ljud); el.ljud.title = val.ljud ? 'Ljudet är på' : 'Ljudet är av'; }
el.ljud.onclick = () => { val.ljud = !val.ljud; spara(); ritaLjud(); if (val.ljud) { forberedLjud(); spela('byte'); } };

/* ---------- Takten ---------- */
function takt() {
  const hande = Klocka.takt(k, Date.now());
  if (hande) {
    spela(hande);
    el.timer.classList.remove('puls'); void el.timer.offsetWidth; el.timer.classList.add('puls');
  }
  if (hande || k.slut !== null || flera()) rita();
}
try {
  const w = new Worker('takt.js?v=29');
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

/* ---------- Tangenter: mellanslag startar och pausar, N nästa del, R börja om, C cirkel eller stapel ---------- */
function tangent(e) {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input')) return;
  if (e.key === ' ' && !e.target.closest?.('button, a')) { e.preventDefault(); startaPausa(); }
  if (e.key.toLowerCase() === 'n') nasta();
  if (e.key.toLowerCase() === 'r') borjaOm();
  if (e.key.toLowerCase() === 'c') bytForm();
}
document.addEventListener('keydown', tangent);

ritaVal(); ritaLjud(); ritaForm(); rita();
