/* Brain break: fyra korta aktiviteter som alla har ett tydligt slut.
   Varje aktivitet är ett block i AKTIVITETER med en start-funktion. Den ritar med tavla() och knappar().
   Sparas i webbläsaren (lv-paus): pausens längd, räkneduellens nivå,
   sorten i Vilken ska bort? och vilka påståenden och tavlor som är visade. Inga elevuppgifter. */
const $ = id => document.getElementById(id);
const NYCKEL = 'lv-paus', TIDER = [2, 3, 4];
let val = { min: 3, niva: 'tabell', sedda: [], sort: 'blandat', tavlor: [] };
try { val = { ...val, ...JSON.parse(localStorage.getItem(NYCKEL)) }; } catch { /* trasigt minne: börja med förvalen */ }
const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(val)); } catch { /* sidan fungerar ändå */ } };
const slump = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), en = lista => lista[slump(0, lista.length - 1)];

/* ---------- Det som aktiviteterna använder ---------- */
let vantar = [];                               // nedräkningar som pågår
const stoppa = () => { vantar.forEach(clearTimeout); vantar = []; };
const sedan = (ms, gor) => vantar.push(setTimeout(gor, ms));
const tavla = html => { $('tavla').innerHTML = html; };
function knappar(...lista) {                   // [text, funktion]. Den första är huvudknappen
  $('knappar').replaceChildren(...lista.map(([text, gor], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pt-knapp' + (i ? ' pt-knapp--sekundar' : ''); b.textContent = text; b.onclick = gor; return b;
  }));
  $('knappar').firstChild?.focus({ preventScroll: true });
}

/* ---------- Sten, sax, påse mot tavlan ---------- */
const HAND = {
  sten: { namn: 'Sten', slas: 'påse', slar: 'sax', bild: '<path class="y" d="M14 66l8-30 26-16 28 8 12 26-8 20-24 8H28z"/><path d="M34 40l12-6M66 46l6 12"/>' },
  sax: { namn: 'Sax', slas: 'sten', slar: 'påse', bild: '<path d="M38 60L74 12M62 60L26 12"/><circle class="y" cx="31" cy="71" r="13"/><circle class="y" cx="69" cy="71" r="13"/>' },
  pase: { namn: 'Påse', slas: 'sax', slar: 'sten', bild: '<path class="y" d="M22 26h56l6 62H16z"/><path d="M36 38V22a14 14 0 0 1 28 0v16"/>' }
};
function stenSaxPase() {
  let runda = 0;
  const start = () => {
    tavla('<h2>Sten, sax, påse mot tavlan</h2><p>Alla står upp. Visa din hand samtidigt som tavlan.</p><ul><li>Du vinner eller får samma som tavlan: stå kvar.</li><li>Du förlorar: sätt dig.</li></ul><p>Sist kvar vinner.</p>');
    knappar(['Kör', kor]);
  };
  const kor = () => {
    stoppa(); runda++; knappar();
    ['Sten', 'Sax', 'Påse'].forEach((ord, i) => sedan(i * 700, () => tavla(`<p class="jatte ord">${ord}</p>`)));
    sedan(2100, () => {
      const h = HAND[en(Object.keys(HAND))];
      tavla(`<p class="pt-muted">Runda ${runda}</p><div class="hand"><svg viewBox="0 0 100 100" aria-hidden="true">${h.bild}</svg><p class="jatte">${h.namn}</p></div>
        <div class="domar"><p class="kvar">${versal(h.slas)} eller ${h.namn.toLowerCase()}: stå kvar</p><p class="ut">${versal(h.slar)}: sätt dig</p></div>`);
      knappar(['Nästa runda', kor], ['Alla upp igen', () => { runda = 0; start(); }]);
    });
  };
  start();
}
const versal = t => t[0].toUpperCase() + t.slice(1);

/* ---------- Sant eller falskt ---------- */
function santFalskt() {
  let nr = 0;
  const start = () => {
    tavla('<h2>Sant eller falskt</h2><p>Alla står upp. Visa med kroppen vad du tror.</p><ul><li>Sant: händerna på huvudet.</li><li>Falskt: armarna i kors.</li></ul><p>Den som har fel sätter sig. Sist kvar vinner.</p>');
    knappar(['Första påståendet', fraga]);
  };
  function dra() {                             // lika ofta sant som falskt, och inga upprepningar förrän alla har visats
    const sant = Math.random() < .5, ny = () => PASTAENDEN.filter(p => !val.sedda.includes(p[0]));
    if (!ny().length) val.sedda = [];
    const p = en(ny().filter(x => x[1] === sant).length ? ny().filter(x => x[1] === sant) : ny());
    val.sedda.push(p[0]); spara(); return p;
  }
  const fraga = () => {
    stoppa(); const p = dra(); nr++;
    const rita = under => tavla(`<p class="pt-muted">Påstående ${nr}</p><p class="stor">${p[0]}</p>${under}`);
    const svar = () => {
      stoppa();
      rita(`<p class="facit ${p[1] ? 'sant' : 'falskt'}"><b>${p[1] ? 'Sant' : 'Falskt'}</b> ${p[2]}</p>`);
      knappar(['Nästa påstående', fraga], ['Alla upp igen', start]);
    };
    rita('<p class="val2"><span>Sant: händerna på huvudet</span><span>Falskt: armarna i kors</span></p>');
    knappar(['Räkna ned och visa svaret', () => {
      knappar(['Visa svaret nu', svar]);
      [3, 2, 1].forEach((n, i) => sedan(i * 1000, () => rita(`<p class="jatte ord">${n}</p>`)));
      sedan(3000, svar);
    }]);
  };
  start();
}

/* ---------- Räkneduell ---------- */
const brak = (a, b) => `<span class="pt-brak"><span>${a}</span><span>${b}</span></span>`;
const minus = n => String(n).replace('-', '−'), parentes = n => n < 0 ? `(${minus(n)})` : n;
const NIVAER = {
  tabell: { namn: 'Tabellerna', ny() { const a = slump(3, 9), b = slump(3, 9); return Math.random() < .6 ? [`${a} · ${b}`, a * b] : [brak(a * b, a), b]; } },
  procent: { namn: 'Procent och bråk', ny() {
    if (Math.random() < .5) { const p = en([10, 20, 25, 50, 75]), hel = 4 * slump(2, 15) * (p % 25 ? 5 : 1); return [`${p} % av ${hel}`, hel * p / 100]; }
    const n = slump(3, 8), t = slump(1, n - 1), k = slump(2, 9); return [`${brak(t, n)} av ${n * k}`, t * k];
  } },
  negativa: { namn: 'Negativa tal', ny() {
    const a = slump(-9, 9) || 4, b = -slump(2, 9);
    return en([[`${minus(a)} + ${parentes(b)}`, a + b], [`${minus(a)} − ${parentes(b)}`, a - b], [`${minus(a)} · ${parentes(b)}`, a * b]]);
  } }
};
const LAG = [['Lag 1', 'teal'], ['Lag 2', 'rosa']], MAL = 5;
function rakneduell() {
  let poang = [0, 0], forra = '';
  const start = () => {
    poang = [0, 0];
    tavla(`<h2>Räkneduell</h2><p>Dela klassen i två lag på varsin rad. De två främst tävlar.</p><ul><li>Först att säga rätt svar ger laget en poäng.</li><li>Svarar man fel får den andra svara.</li><li>Båda går sist i sin rad.</li></ul><p>Först till ${MAL} poäng vinner.</p>
      <div class="pt-pillar" id="nivaer" role="group" aria-label="Uppgifter">${Object.entries(NIVAER).map(([v, n]) => `<button class="pt-pill" type="button" data-niva="${v}" aria-pressed="${v === val.niva}">${n.namn}</button>`).join('')}</div>`);
    $('nivaer').onclick = e => { const v = e.target.dataset.niva; if (v) { val.niva = v; spara(); $('nivaer').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.niva === v)); } };
    knappar(['Första uppgiften', () => nedrakning()]);
  };
  const stallning = () => `<div class="lag">${LAG.map(([n, f], i) => `<p style="--farg: var(--${f})"><span>${n}</span><b>${poang[i]}</b></p>`).join('')}</div>`;
  const nedrakning = () => {
    stoppa(); knappar();
    ['Klara', 'Färdiga'].forEach((o, i) => sedan(i * 700, () => tavla(`${stallning()}<p class="jatte ord">${o}</p>`)));
    sedan(1400, fraga);
  };
  const fraga = () => {
    let u; do u = NIVAER[val.niva].ny(); while (u[0] === forra); forra = u[0];
    const rita = med => tavla(`${stallning()}<p class="jatte">${u[0]}${med ? ` = ${minus(u[1])}` : ''}</p>`);
    rita(false);
    knappar(['Visa svaret', () => {
      rita(true);
      const ge = i => () => { poang[i]++; if (poang[i] >= MAL) vinst(i); else nedrakning(); };
      knappar(['Poäng till Lag 1', ge(0)], ['Poäng till Lag 2', ge(1)], ['Ingen poäng', nedrakning]);
    }]);
  };
  const vinst = i => { tavla(`${stallning()}<p class="jatte">${LAG[i][0]} vinner!</p>`); knappar(['Tillbaka till lektionen', avsluta], ['Spela igen', start]); };
  start();
}

/* ---------- Vilken ska bort? Tavlorna finns i tavlor.js ---------- */
const SORTER = { blandat: 'Blandat', matte: 'Matte', annat: 'Annat' };
function vilkenBort() {
  const start = () => {
    tavla(`<h2>Vilken ska bort?</h2><p>Ni får se fyra saker. Vilken av dem ska bort, och varför?</p><ul><li>Välj en själv.</li><li>Berätta för en kompis hur du tänker.</li><li>Ställ er i hörnet för er bokstav, om ni vill röra på er.</li></ul><p>Alla fyra kan vara rätt. Det är motiveringen som räknas.</p>
      <div class="pt-pillar" id="sorter" role="group" aria-label="Sorts tavlor">${Object.entries(SORTER).map(([v, n]) => `<button class="pt-pill" type="button" data-sort="${v}" aria-pressed="${v === val.sort}">${n}</button>`).join('')}</div>`);
    $('sorter').onclick = e => { const v = e.target.dataset.sort; if (v) { val.sort = v; spara(); $('sorter').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.sort === v)); } };
    knappar(['Första tavlan', visa]);
  };
  function dra() {                             // inga upprepningar förrän alla tavlor av sorten har visats
    const alla = TAVLOR.filter(t => val.sort === 'blandat' || t.amne === val.sort), sist = val.tavlor.at(-1);
    let kvar = alla.filter(t => !val.tavlor.includes(t.id));
    if (!kvar.length) { val.tavlor = val.tavlor.filter(id => !alla.some(t => t.id === id)); kvar = alla.filter(t => t.id !== sist); }
    const t = en(kvar); val.tavlor.push(t.id); spara(); return t;
  }
  const visa = () => {
    const saker = [...dra().saker];
    for (let i = 3; i > 0; i--) { const j = slump(0, i); [saker[i], saker[j]] = [saker[j], saker[i]]; }
    tavla(`<h2 class="vfraga">Vilken ska bort, och varför?</h2><div class="vruta">${saker.map(([namn, bild, skal], i) =>
      `<button type="button" class="vsak" aria-expanded="false" aria-label="${'ABCD'[i]}: ${namn}"><b class="vbokstav" aria-hidden="true">${'ABCD'[i]}</b><span class="vinnehall">${bild}</span><span class="vskal" hidden>${skal}</span></button>`).join('')}</div>`);
    const kort = [...document.querySelectorAll('.vsak')];
    const oppna = (k, ja) => { k.setAttribute('aria-expanded', ja); k.querySelector('.vskal').hidden = !ja; };
    const rita = () => {
      const alla = kort.every(k => k.getAttribute('aria-expanded') === 'true');
      knappar(['Nästa tavla', visa], [alla ? 'Dölj skälen' : 'Visa ett skäl för varje', () => { kort.forEach(k => oppna(k, !alla)); rita(); }]);
    };
    kort.forEach(k => { k.onclick = () => { oppna(k, k.getAttribute('aria-expanded') !== 'true'); rita(); k.focus({ preventScroll: true }); }; });
    rita();
  };
  start();
}

/* ---------- Välja aktivitet, tid och slut ---------- */
const AKTIVITETER = [
  { namn: 'Sten, sax, påse', kort: 'Hela klassen mot tavlan. Sist kvar vinner.', farg: 'ak7', bild: HAND.sax.bild, start: stenSaxPase },
  { namn: 'Sant eller falskt', kort: 'Visa med kroppen vad du tror. Fel svar, sätt dig.', farg: 'ak8', bild: '<path class="y" d="M10 18h80v50H52L34 84V68H10z"/><path d="M28 44l10 10 16-20M64 36l14 14M78 36L64 50"/>', start: santFalskt },
  { namn: 'Räkneduell', kort: 'Två lag. Först till fem poäng vinner.', farg: 'ak9', bild: '<rect class="y" x="8" y="26" width="38" height="48" rx="6"/><rect class="y" x="54" y="26" width="38" height="48" rx="6"/><path d="M27 40v20M17 50h20M65 42l16 16M81 42L65 58"/>', start: rakneduell },
  { namn: 'Vilken ska bort?', kort: 'Fyra saker. Välj en och motivera varför.', farg: 'bla', lank: 'vilken-ska-bort', bild: '<rect class="y" x="8" y="8" width="37" height="37" rx="6"/><rect class="y" x="55" y="8" width="37" height="37" rx="6"/><rect class="y" x="8" y="55" width="37" height="37" rx="6"/><rect x="55" y="55" width="37" height="37" rx="6" stroke-dasharray="7 8"/><path d="M66 66l15 15M81 66L66 81"/>', start: vilkenBort }
];
let slut = 0, klocka = null;
function starta(a) {
  $('val').hidden = true; $('scen').hidden = $('tid').hidden = $('avsluta').hidden = false;
  slut = Date.now() + val.min * 60000; clearInterval(klocka); klocka = setInterval(tick, 250); tick(); a.start();
}
function tick() {                              // när tiden är slut avbryts inget, men alla ser att det är sista omgången
  const kvar = Math.max(0, slut - Date.now()), s = Math.ceil(kvar / 1000);
  $('stapel').style.width = kvar / (val.min * 600) + '%';
  const text = kvar ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Sista omgången';
  if ($('kvar').textContent !== text) $('kvar').textContent = text;
  if (!kvar) clearInterval(klocka);
}
function avsluta() {
  stoppa(); clearInterval(klocka); tavla(''); knappar();
  $('scen').hidden = $('tid').hidden = $('avsluta').hidden = true; $('val').hidden = false;
}
$('kort').innerHTML = AKTIVITETER.map((a, i) => `<button type="button" data-i="${i}" style="--farg: var(--${a.farg === 'bla' ? 'pausbla' : a.farg + '-soft'})"><svg viewBox="0 0 100 100" aria-hidden="true">${a.bild}</svg><b>${a.namn}</b><span>${a.kort}</span></button>`).join('');
$('kort').onclick = e => { const b = e.target.closest('button'); if (b) starta(AKTIVITETER[b.dataset.i]); };
$('slumpa').onclick = () => starta(en(AKTIVITETER));
const ritaTider = () => { $('tider').innerHTML = TIDER.map(m => `<button class="pt-pill" type="button" data-min="${m}" aria-pressed="${m === val.min}">${m} min</button>`).join(''); };
$('tider').onclick = e => { const m = +e.target.dataset.min; if (m) { val.min = m; spara(); ritaTider(); $('tider').querySelector('[aria-pressed="true"]').focus(); } };
$('avsluta').onclick = avsluta;
if (!document.documentElement.requestFullscreen) $('helskarm').hidden = true;
$('helskarm').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
ritaTider();
const direkt = AKTIVITETER.find(a => a.lank && '#' + a.lank === location.hash);   // paus/#vilken-ska-bort går direkt till aktiviteten
if (direkt) starta(direkt);
