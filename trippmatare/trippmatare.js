/* Sidan för trippmätaren: ritar hjulen, rör dem och tar emot knapptryck. Räknandet ligger i tal.js.
   varde är alltid det rätta talet. Hjulen följer efter, så att snabba tryck aldrig tappas bort. */
(() => {
  const $ = id => document.getElementById(id);
  const { HJUL, ANTAL, ENTAL, MAX } = Tal;
  const NYCKEL = 'lv-trippmatare';
  const STILLA = matchMedia('(prefers-reduced-motion: reduce)');
  const VAL = [
    ['namn', 'Namn'], ['varde', 'Värde'], ['potens', 'Tiopotens'], ['ord', 'Tal i ord'],
    ['utvecklad', 'Utvecklad form'], ['fore', 'Talet före'], ['vaxling', 'Växlingar'], ['sakta', 'Långsamt']
  ];

  const val = { namn: true, varde: false, potens: false, ord: false, utvecklad: false, fore: false, vaxling: true, sakta: false, hel: 4, dec: 3 };
  try {                                          // bara giltiga sparade val används
    const sparat = JSON.parse(localStorage.getItem(NYCKEL)) || {};
    VAL.forEach(([id]) => { if (typeof sparat[id] === 'boolean') val[id] = sparat[id]; });
    if (sparat.hel >= 1 && sparat.hel <= 8) val.hel = Math.floor(sparat.hel);
    if (sparat.dec >= 0 && sparat.dec <= 6) val.dec = Math.floor(sparat.dec);
  } catch (e) { /* trasigt eller spärrat minne: standardvalen gäller */ }
  const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(val)); } catch (e) { /* spärrat minne */ } };

  let varde = 0n, fore = null, upptagen = false, tavla = false;
  let syns = { hel: val.hel, dec: val.dec };      // kan växa när talet behöver fler hjul
  const lage = Array(ANTAL).fill(0), mal = Array(ANTAL).fill(0);   // hjulens lägen: 9 → 10 visar 9 → 0
  let kolumner = [], timrar = [];

  const vanta = ms => new Promise(r => setTimeout(r, ms));
  const takt = () => val.sakta ? 3 : 1;

  /* ---------- Rita mätaren ---------- */
  const synliga = () => HJUL.map((h, i) => i).filter(i => i > ENTAL - syns.hel && i <= ENTAL + syns.dec);

  function rita() {
    const fokus = document.activeElement?.dataset?.steg;
    const lista = synliga();
    $('matare').innerHTML = lista.map((i, k) => {
      const h = HJUL[i], dec = i > ENTAL;
      const grupp = k > 0 && [2, 5, 11].includes(i);          // mellanrum mellan tusentalsgrupperna
      const komma = i === ENTAL + 1 ? '<div class="kol komma"><div class="hus" aria-hidden="true">,</div></div>' : '';
      return `${komma}<div class="kol${grupp ? ' grupp' : ''}${k ? '' : ' forst'}${k === lista.length - 1 ? ' sist' : ''}">
        ${val.namn ? `<div class="etikett namn">${h.etikett}</div>` : ''}
        ${val.varde ? `<div class="etikett varde">${Tal.skriv(h.mikro)}</div>` : ''}
        ${val.potens ? `<div class="etikett">10<sup>${String(h.potens).replace('-', '−')}</sup></div>` : ''}
        ${val.fore ? `<div class="fore" data-fore="${i}"></div>` : ''}
        <button class="steg" type="button" data-steg="${i}:1" aria-label="Öka ${h.namn}">+</button>
        <div class="hus"><div class="hjul${dec ? ' dec' : ''}" data-hjul="${i}" aria-hidden="true"><div class="siffra"></div><div class="siffra"></div></div></div>
        <button class="steg" type="button" data-steg="${i}:-1" aria-label="Minska ${h.namn}">−</button>
      </div>`;
    }).join('');
    kolumner = [];
    document.querySelectorAll('[data-hjul]').forEach(el => { kolumner[el.dataset.hjul] = { el, a: el.children[0], b: el.children[1] }; });
    if (fokus) document.querySelector(`[data-steg="${fokus}"]`)?.focus();
    matt(); ritaHjul(); ritaText();
  }

  function matt() {                              // hjulens bredd: fyll sidan, men inte höjden
    const lista = synliga(), grupper = lista.filter((i, k) => k > 0 && [2, 5, 11].includes(i)).length;
    const delar = lista.length + grupper * .15 + (syns.dec ? .45 : 0);
    const kort = document.querySelector('.scen').clientWidth - 32 - 20;
    const tak = innerHeight * (tavla ? .24 : .17);
    let b = Math.max(36, Math.min(kort / delar, Math.max(tak, 64)));
    const satt = () => { $('matare').style.setProperty('--b', b + 'px'); $('matare').classList.toggle('smal', b < 92); };
    satt();
    while (tavla && b > 95 && document.documentElement.scrollHeight > innerHeight) { b -= 4; satt(); }   // allt ska få plats på tavlan
  }

  function ritaHjul() {
    kolumner.forEach(({ a, b }, i) => {
      const hel = Math.floor(lage[i]), bit = lage[i] - hel;
      a.textContent = ((hel % 10) + 10) % 10; b.textContent = ((hel + 1) % 10 + 10) % 10;
      a.style.transform = `translateY(${-bit * 100}%)`; b.style.transform = `translateY(${(1 - bit) * 100}%)`;
    });
  }

  function ritaText() {
    const { hel, dec } = Tal.behov(varde);
    kolumner.forEach(({ el }, i) => el.classList.toggle('tyst', i <= ENTAL - hel || i > ENTAL + dec));
    $('upplast').textContent = Tal.skriv(varde);
    $('ord').hidden = !val.ord; $('utvecklad').hidden = !val.utvecklad;
    $('ord').textContent = Tal.iOrd(varde); $('utvecklad').textContent = Tal.utvecklad(varde);
    if (!val.fore) return;
    const s = fore === null ? null : Tal.siffror(fore), b = fore === null ? null : Tal.behov(fore);
    document.querySelectorAll('[data-fore]').forEach(el => {
      const i = +el.dataset.fore;
      el.textContent = s && i > ENTAL - b.hel && i <= ENTAL + b.dec ? s[i] : '';
    });
  }

  /* Fler hjul när talet kräver det. De försvinner igen vid Nollställ och Ställ in. */
  function fatt(...tal) {
    const b = tal.map(Tal.behov);
    const ny = { hel: Math.max(syns.hel, ...b.map(x => x.hel)), dec: Math.max(syns.dec, ...b.map(x => x.dec)) };
    if (ny.hel === syns.hel && ny.dec === syns.dec) return;
    syns = ny; rita();
  }

  /* ---------- Hjulen rullar mot sina mål ---------- */
  let ritning = 0, forra = 0;
  function rulla() {
    if (STILLA.matches) { mal.forEach((m, i) => { lage[i] = m; }); ritaHjul(); return; }
    if (!ritning) { forra = performance.now(); ritning = requestAnimationFrame(bild); }
  }
  function bild(nu) {
    const dt = Math.max(0, Math.min(.05, (nu - forra) / 1000)); forra = nu;
    let kvar = false;
    mal.forEach((m, i) => {
      const d = m - lage[i];
      if (!d) return;
      const steg = Math.max(Math.abs(d) * 9, 2.5) / takt() * dt;
      if (steg >= Math.abs(d)) lage[i] = m; else { lage[i] += Math.sign(d) * steg; kvar = true; }
    });
    ritaHjul();
    ritning = kvar ? requestAnimationFrame(bild) : 0;
  }
  function stallHjul(m) {                        // direkt, utan rörelse
    timrar.forEach(clearTimeout); timrar = [];
    Tal.siffror(m).forEach((s, i) => { lage[i] = mal[i] = s; });
    ritaHjul();
  }

  /* ---------- Händelser under mätaren ---------- */
  const text = html => { $('handelse').innerHTML = html; };
  const fel = t => { $('fel').textContent = t; $('tal').setAttribute('aria-invalid', String(!!t)); };
  const ental = i => HJUL[i].namn.replace('miljoner', i ? 'miljon' : 'miljoner').replace(/delar$/, 'del');

  /* Ett steg på ett hjul. Går hjulet runt drar det med sig nästa, precis som i en riktig trippmätare. */
  function steg(i, r) {
    const nytt = varde + BigInt(r) * HJUL[i].mikro;
    if (nytt < 0n || nytt > MAX) {
      const el = kolumner[i].el; el.classList.remove('nekar'); void el.offsetWidth; el.classList.add('nekar');
      text(nytt < 0n ? 'Talet är för litet för att minska här.' : 'Fler siffror får inte plats.');
      return false;
    }
    fatt(nytt);
    const nu = Tal.siffror(varde), vaxlat = [];
    varde = nytt;
    for (let k = i, n = 0; ; k--, n++) {
      timrar.push(setTimeout(() => { mal[k] += r; rulla(); }, STILLA.matches ? 0 : n * 130 * takt()));
      if (nu[k] !== (r > 0 ? 9 : 0)) break;
      vaxlat.push(r > 0 ? `10 ${HJUL[k].namn} blir 1 ${ental(k - 1)}` : `1 ${ental(k - 1)} blir 10 ${HJUL[k].namn}`);
    }
    if (r < 0) vaxlat.reverse();
    text(val.vaxling && vaxlat.length ? vaxlat.slice(0, 3).join(', ') + (vaxlat.length > 3 ? ' och så vidare' : '') : '');
    ritaText();
    return true;
  }

  function las(pa) {                             // knapparna vilar medan en uträkning visas
    upptagen = pa;
    document.querySelectorAll('.paneler button, .steg').forEach(b => { if (b.id !== 'noll') b.setAttribute('aria-disabled', pa); });
  }
  let omgang = 0;                                // Nollställ avbryter en uträkning som pågår
  const avbryt = () => { omgang++; las(false); $('matare').classList.remove('flyttar'); document.querySelectorAll('.lop').forEach(e => e.remove()); };

  function stallIn(m) {
    avbryt(); varde = m; fore = null;
    const b = Tal.behov(m);
    syns = { hel: Math.max(val.hel, b.hel), dec: Math.max(val.dec, b.dec) };
    text(''); fel(''); rita(); stallHjul(m);
  }

  async function laggTill(m, r) {
    const start = varde, slut = start + BigInt(r) * m;
    if (slut < 0n) return fel(`Det går inte att dra ${Tal.skriv(m)} från ${Tal.skriv(start)} här. Mätaren visar inte negativa tal.`);
    if (slut > MAX) return fel('Summan får inte plats i mätaren.');
    const min = ++omgang;
    fel(''); fore = start; las(true); fatt(start, m, slut);
    const s = Tal.siffror(m);
    for (let i = ANTAL - 1; i >= 0; i--) for (let n = 0; n < s[i]; n++) {
      steg(i, r);
      await vanta(STILLA.matches ? 0 : 240 * takt());
      if (min !== omgang) return;
    }
    await vanta(STILLA.matches ? 0 : 500);
    if (min !== omgang) return;
    text(`${Tal.skriv(start)} ${r > 0 ? '+' : '−'} ${Tal.skriv(m)} = ${Tal.skriv(slut)}`);
    ritaText(); las(false);
  }

  /* · och ÷ med 10, 100, 1 000: siffrorna flyttar till en ny plats, decimaltecknet står still. */
  async function flytta(nollor, r) {
    const start = varde, faktor = 10n ** BigInt(nollor);
    const slut = r > 0 ? start * faktor : start / faktor;
    if (slut > MAX) return fel('Svaret får inte plats i mätaren.');
    if (r < 0 && slut * faktor !== start) return fel('Svaret har för många decimaler för mätaren.');
    const min = ++omgang;
    fel(''); text(''); stallHjul(start); fore = start; las(true); fatt(start, slut); ritaText();
    for (let n = 0; n < nollor; n++) {
      if (!STILLA.matches) {
        await glid(r);
        if (min !== omgang) return;
      }
      varde = r > 0 ? varde * 10n : varde / 10n;
      stallHjul(varde); ritaText();
      $('matare').classList.remove('flyttar'); document.querySelectorAll('.lop').forEach(e => e.remove());
      if (!STILLA.matches) await vanta(140 * takt());
      if (min !== omgang) return;
    }
    const f = Tal.skriv(faktor * 1000000n), a = Tal.skriv(start), hur = `${nollor} steg åt ${r > 0 ? 'vänster' : 'höger'}`;
    text((r > 0 ? `<span>${a} · ${f} = ${Tal.skriv(slut)}</span>`
      : `<span class="pt-brak"><span>${a}</span><span>${f}</span></span><span>= ${Tal.skriv(slut)}</span>`) + `<span class="pt-muted">(${hur})</span>`);
    las(false);
  }

  /* Ett steg i sidled. Kopior av siffrorna glider ovanpå hjulen. */
  function glid(r) {
    const ram = $('matare'), nu = Tal.siffror(varde), { hel, dec } = Tal.behov(varde);
    const bas = ram.getBoundingClientRect(), lopare = [];
    kolumner.forEach(({ el }, i) => {
      const till = kolumner[i - r], ut = varde === 0n || i <= ENTAL - hel || i > ENTAL + dec;
      if (!till || ut) return;                   // nollor runt talet flyttar inte
      const p = el.getBoundingClientRect(), q = till.el.getBoundingClientRect(), k = document.createElement('div');
      k.className = 'siffra lop'; k.textContent = nu[i];
      Object.assign(k.style, { left: p.left - bas.left + ram.scrollLeft + 'px', top: p.top - bas.top + 'px', width: p.width + 'px', height: p.height + 'px' });
      ram.append(k);
      lopare.push(k.animate([{ transform: 'none' }, { transform: `translateX(${q.left - p.left}px)` }], { duration: 420 * takt(), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {}));
    });
    ram.classList.add('flyttar');
    return Promise.all(lopare);
  }

  /* ---------- Knappar ---------- */
  $('matare').addEventListener('click', e => {
    const k = e.target.closest('[data-steg]');
    if (!k || upptagen) return;
    const [i, r] = k.dataset.steg.split(':').map(Number);
    fore = null; fel(''); steg(i, r);
  });
  $('matare').addEventListener('keydown', e => {  // piltangenterna går mellan hjulen och vrider dem
    const k = e.target.closest('[data-steg]'); if (!k) return;
    const [i, r] = k.dataset.steg.split(':').map(Number), sida = { ArrowLeft: -1, ArrowRight: 1 }[e.key], upp = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (sida) document.querySelector(`[data-steg="${i + sida}:${r}"]`)?.focus();
    else if (upp) document.querySelector(`[data-steg="${i}:${upp}"]`).click();
    else return;
    e.preventDefault();
  });

  function lasFalt() {
    const m = Tal.las($('tal').value);
    if (typeof m === 'bigint') return m;
    fel(m === 'stort' ? 'Talet är för stort för mätaren.' : m === 'smatt' ? 'Mätaren har högst sex decimaler.' : 'Skriv ett tal, till exempel 34,5.');
    $('tal').focus();
    return null;
  }
  const medFalt = gor => { if (upptagen) return; const m = lasFalt(); if (m !== null) gor(m); };
  $('form').addEventListener('submit', e => { e.preventDefault(); medFalt(stallIn); });
  $('plus').onclick = () => medFalt(m => laggTill(m, 1));
  $('minus').onclick = () => medFalt(m => laggTill(m, -1));
  $('noll').onclick = () => { $('tal').value = ''; stallIn(0n); };

  $('gangra').innerHTML = ['·', '÷'].map(t => [1, 2, 3].map(n =>
    `<button class="pt-knapp pt-knapp--sekundar" type="button" data-flytta="${n}:${t === '·' ? 1 : -1}" aria-label="${t === '·' ? 'Gånger' : 'Dividerat med'} ${10 ** n}">${t} ${Tal.skriv(10n ** BigInt(n + 6))}</button>`).join('')).join('');
  $('gangra').onclick = e => {
    const k = e.target.closest('[data-flytta]');
    if (k && !upptagen) flytta(...k.dataset.flytta.split(':').map(Number));
  };

  $('val').innerHTML = VAL.map(([id, namn]) => `<button class="pt-pill" type="button" data-val="${id}" aria-pressed="${val[id]}">${namn}</button>`).join('');
  $('val').onclick = e => {
    const k = e.target.closest('[data-val]'); if (!k || upptagen) return;
    val[k.dataset.val] = !val[k.dataset.val]; k.setAttribute('aria-pressed', val[k.dataset.val]); spara();
    if (k.dataset.val === 'vaxling') text('');
    rita();
  };

  const GRANS = { hel: [1, 8, 'Heltalssiffror'], dec: [0, 6, 'Decimaler'] };
  $('hjulval').innerHTML = Object.entries(GRANS).map(([id, [, , namn]]) => `<div><span>${namn}</span>
    <button class="pt-knapp pt-knapp--sekundar" type="button" data-antal="${id}:-1" aria-label="Färre ${namn.toLowerCase()}">−</button><output id="antal-${id}">${val[id]}</output>
    <button class="pt-knapp pt-knapp--sekundar" type="button" data-antal="${id}:1" aria-label="Fler ${namn.toLowerCase()}">+</button></div>`).join('');
  $('hjulval').onclick = e => {
    const k = e.target.closest('[data-antal]'); if (!k || upptagen) return;
    const [id, r] = k.dataset.antal.split(':'), behovs = Tal.behov(varde)[id];
    const nytt = Math.min(GRANS[id][1], Math.max(GRANS[id][0], behovs, syns[id] + +r));   // siffror i talet göms aldrig
    val[id] = syns[id] = nytt; $('antal-' + id).textContent = nytt; spara(); rita();
  };

  /* ---------- Tavelläge ---------- */
  function sattTavla(pa) {
    tavla = pa; document.body.classList.toggle('tavla', pa);
    $('tavla').title = pa ? 'Avsluta tavelläge' : 'Tavelläge'; $('tavla').setAttribute('aria-label', $('tavla').title);
    matt();
  }
  $('tavla').onclick = () => {
    sattTavla(!tavla);
    if (tavla) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && tavla) sattTavla(false); });

  new ResizeObserver(matt).observe(document.querySelector('.scen'));
  addEventListener('resize', matt);
  rita();
})();
