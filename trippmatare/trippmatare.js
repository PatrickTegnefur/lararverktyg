/* Sidan för trippmätaren: ritar hjulen, rör dem och tar emot knapptryck. Räknandet ligger i tal.js.
   varde är alltid det rätta talet. Hjulen följer efter, så att snabba tryck aldrig tappas bort. */
(() => {
  const $ = id => document.getElementById(id);
  const { HJUL, ANTAL, ENTAL, MAX } = Tal;
  const STILLA = matchMedia('(prefers-reduced-motion: reduce)');
  const START = innerWidth < 600 ? { hel: 4, dec: 3 } : { hel: 6, dec: 3 };   // hjul som alltid syns

  let varde = 0n, upptagen = false, omgang = 0;
  let syns = { ...START };                        // kan växa när talet behöver fler hjul
  const lage = Array(ANTAL).fill(0), mal = Array(ANTAL).fill(0);   // hjulens lägen: 9 → 10 visar 9 → 0
  let kolumner = [], timrar = [];
  const vanta = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Rita mätaren ---------- */
  const synliga = () => HJUL.map((h, i) => i).filter(i => i > ENTAL - syns.hel && i <= ENTAL + syns.dec);
  const nyGrupp = (i, k) => k > 0 && [2, 5, 11].includes(i);       // mellanrum mellan tusentalsgrupperna
  const pil = (i, r) => `<button class="steg" type="button" data-steg="${i}:${r}"${document.body.classList.contains('slackt') ? ' disabled' : ''} aria-label="${r > 0 ? 'Öka' : 'Minska'} ${HJUL[i].namn}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${r > 0 ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}"/></svg></button>`;

  function rita() {
    const fokus = document.activeElement?.dataset?.steg, lista = synliga();
    $('matare').innerHTML = lista.map((i, k) => {
      const klass = (nyGrupp(i, k) ? ' grupp' : '') + (k ? '' : ' forst') + (k === lista.length - 1 ? ' sist' : '');
      return `${i === ENTAL + 1 ? '<div class="kol komma"><div class="hus" aria-hidden="true">,</div></div>' : ''}<div class="kol${klass}">
        <div class="namn">${HJUL[i].etikett}</div>${pil(i, 1)}
        <div class="hus"><div class="hjul" data-hjul="${i}" aria-hidden="true"><div class="siffra"></div><div class="siffra"></div></div></div>${pil(i, -1)}
      </div>`;
    }).join('');
    kolumner = [];
    document.querySelectorAll('[data-hjul]').forEach(el => { kolumner[el.dataset.hjul] = { el, a: el.children[0], b: el.children[1] }; });
    if (fokus) document.querySelector(`[data-steg="${fokus}"]`)?.focus();
    matt(); ritaHjul(); ritaTal();
  }

  function matt() {                              // hjulens bredd: fyll skärmen, men lämna plats åt knapparna
    const lista = synliga(), delar = lista.length + lista.filter(nyGrupp).length * .15 + .45;
    const b = Math.max(36, Math.min((document.documentElement.clientWidth - 32 - 20) / delar, innerHeight * .22));
    $('matare').style.setProperty('--b', b + 'px');
    $('matare').classList.toggle('smal', b < 88);
  }

  function ritaHjul() {
    kolumner.forEach(({ a, b }, i) => {
      const hel = Math.floor(lage[i]), bit = lage[i] - hel;
      a.textContent = ((hel % 10) + 10) % 10; b.textContent = ((hel + 1) % 10 + 10) % 10;
      a.style.transform = `translateY(${-bit * 100}%)`; b.style.transform = `translateY(${(1 - bit) * 100}%)`;
    });
  }

  function ritaTal() {                           // nollor utanför talet är svaga
    const { hel, dec } = Tal.behov(varde);
    kolumner.forEach(({ el }, i) => el.classList.toggle('tyst', i <= ENTAL - hel || i > ENTAL + dec));
    $('matare').classList.toggle('heltal', !dec);
    $('upplast').textContent = Tal.skriv(varde);
  }

  function fatt(m) {                             // fler hjul när talet kräver det
    const b = Tal.behov(m), ny = { hel: Math.max(syns.hel, b.hel), dec: Math.max(syns.dec, b.dec) };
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
      const steg = Math.max(Math.abs(d) * 9, 2.5) * dt;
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

  /* ---------- Raden under mätaren ---------- */
  const rad = (html, besked = false) => { $('rakning').innerHTML = html; $('rakning').classList.toggle('besked', besked); };

  /* Ett steg på ett hjul. Går hjulet runt drar det med sig nästa, precis som i en riktig trippmätare. */
  function steg(i, r) {
    const nytt = varde + BigInt(r) * HJUL[i].mikro;
    if (nytt < 0n || nytt > MAX) {
      const el = kolumner[i].el; el.classList.remove('nekar'); void el.offsetWidth; el.classList.add('nekar');
      return;
    }
    fatt(nytt); rad('');
    const nu = Tal.siffror(varde);
    varde = nytt;
    for (let k = i, n = 0; ; k--, n++) {
      timrar.push(setTimeout(() => { mal[k] += r; rulla(); }, STILLA.matches ? 0 : n * 130));
      if (nu[k] !== (r > 0 ? 9 : 0)) break;
    }
    ritaTal();
  }

  const stada = () => { $('matare').classList.remove('flyttar'); document.querySelectorAll('.bana').forEach(e => e.remove()); };
  function stallIn(m) {                          // avbryter också en flytt som pågår
    omgang++; upptagen = false; stada();
    varde = m; syns = { ...START }; rad('');
    const b = Tal.behov(m); syns = { hel: Math.max(syns.hel, b.hel), dec: Math.max(syns.dec, b.dec) };
    rita(); stallHjul(m);
  }

  /* · och ÷ med 10, 100, 1 000: siffrorna flyttar till en ny plats, decimaltecknet står still. */
  async function flytta(nollor, r) {
    const start = varde, faktor = 10n ** BigInt(nollor), slut = r > 0 ? start * faktor : start / faktor;
    if (slut > MAX || (r < 0 && slut * faktor !== start)) return rad('Svaret får inte plats i mätaren.', true);
    const min = ++omgang;
    upptagen = true; rad(''); stallHjul(start); fatt(slut);
    for (let n = 0; n < nollor; n++) {
      if (!STILLA.matches && varde) { await glid(r); if (min !== omgang) return; }
      const svaga = kolumner.map(({ el }) => el.classList.contains('tyst')), nu = Tal.siffror(varde);
      varde = r > 0 ? varde * 10n : varde / 10n;
      stallHjul(varde); ritaTal(); stada();
      // En svag nolla som nu behövs i talet blir tydlig
      const s = Tal.siffror(varde);
      kolumner.forEach(({ el }, i) => el.classList.toggle('ny', !el.classList.contains('tyst') && s[i] === 0 && (svaga[i + r] ?? true)));
      if (!STILLA.matches) { await vanta(260); if (min !== omgang) return; }
    }
    const f = Tal.skriv(faktor * 1000000n), a = Tal.skriv(start);
    rad((r > 0 ? `<span>${a} · ${f}</span>` : `<span class="pt-brak"><span>${a}</span><span>${f}</span></span>`) + `<span>= ${Tal.skriv(slut)}</span>`);
    upptagen = false;
  }

  /* Ett steg i sidled. Kopior av siffrorna glider ovanpå hjulen. De svaga nollorna följer med:
     en försvinner ut i ena änden och en ny kommer in i den andra. */
  function glid(r) {
    const ram = $('matare'), nu = Tal.siffror(varde), bas = ram.getBoundingClientRect(), lopare = [];
    const rutor = kolumner.map(({ el }) => el.getBoundingClientRect()), kant = rutor.find(Boolean), slut = rutor.at(-1);
    const plats = rutor.map(p => ({ x: p.left - kant.left, w: p.width }));
    const bana = document.createElement('div');
    bana.className = 'bana';
    Object.assign(bana.style, { left: kant.left - bas.left + ram.scrollLeft + 'px', top: kant.top - bas.top + 'px', width: slut.right - kant.left + 'px', height: kant.height + 'px' });
    ram.append(bana);
    const lop = (siffra, svag, fran, till, tona) => {
      const k = document.createElement('div');
      k.className = 'siffra lop' + (svag ? ' tyst' : ''); k.textContent = siffra;
      Object.assign(k.style, { left: fran.x + 'px', top: 0, width: fran.w + 'px', height: '100%' });
      bana.append(k);
      const synlig = document.body.classList.contains('slackt') && svag ? 0 : 1;
      lopare.push(k.animate([{ transform: 'none', opacity: tona === 'in' ? 0 : synlig }, { transform: `translateX(${till.x - fran.x}px)`, opacity: tona === 'ut' ? 0 : synlig }],
        { duration: 600, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).finished.catch(() => {}));
    };
    const utanfor = (p, sida) => ({ ...p, x: p.x + sida * p.w });
    kolumner.forEach(({ el }, i) => {
      const svag = el.classList.contains('tyst');
      lop(nu[i], svag, plats[i], plats[i - r] || utanfor(plats[i], -r), plats[i - r] ? '' : 'ut');
      if (!plats[i + r]) lop(0, true, utanfor(plats[i], r), plats[i], 'in');
    });
    ram.classList.add('flyttar');
    return Promise.all(lopare);
  }

  /* ---------- Knappar ---------- */
  $('matare').addEventListener('click', e => {
    const k = e.target.closest('[data-steg]');
    if (k && !upptagen) steg(...k.dataset.steg.split(':').map(Number));
  });
  $('matare').addEventListener('keydown', e => {  // piltangenterna går mellan hjulen och vrider dem
    const k = e.target.closest('[data-steg]'); if (!k) return;
    const [i, r] = k.dataset.steg.split(':').map(Number), sida = { ArrowLeft: -1, ArrowRight: 1 }[e.key], upp = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (sida) document.querySelector(`[data-steg="${i + sida}:${r}"]`)?.focus();
    else if (upp) document.querySelector(`[data-steg="${i}:${upp}"]`).click();
    else return;
    e.preventDefault();
  });

  const knapp = (n, r) => `<button type="button" data-flytta="${n}:${r}" aria-label="${r > 0 ? 'Gånger' : 'Dividerat med'} ${10 ** n}">${r > 0 ? '·' : '÷'} ${Tal.skriv(10n ** BigInt(n + 6))}</button>`;
  $('gangra').innerHTML = `<div>${[3, 2, 1].map(n => knapp(n, 1)).join('')}</div><div>${[1, 2, 3].map(n => knapp(n, -1)).join('')}</div>`;
  $('gangra').onclick = e => {
    const k = e.target.closest('[data-flytta]');
    if (k && !upptagen) flytta(...k.dataset.flytta.split(':').map(Number));
  };
  /* Släck mätaren: hjulen, namnen och de svaga nollorna tonas bort, men talet står kvar */
  let toning;
  $('slack').onclick = () => {
    const pa = document.body.classList.toggle('slackt'), text = pa ? 'Tänd mätaren' : 'Släck mätaren';
    kolumner.forEach(({ el }) => el.classList.remove('ny'));
    document.body.classList.add('tonar'); clearTimeout(toning); toning = setTimeout(() => document.body.classList.remove('tonar'), 600);
    $('slack').setAttribute('aria-pressed', pa); $('slack').title = text;
    document.querySelectorAll('.steg').forEach(k => { k.disabled = pa; });
  };
  $('noll').onclick = () => stallIn(0n);

  /* Skriv ett tal: pennan, eller börja bara skriva på tangentbordet */
  function oppna(text = '') { $('tal').value = text; $('fel').textContent = ''; $('ruta').showModal(); $('tal').focus(); }
  $('skriv').onclick = () => oppna();
  $('ruta').onclick = e => { if (e.target === $('ruta')) $('ruta').close(); };   // tryck utanför stänger
  addEventListener('keydown', e => {
    if ($('ruta').open || e.ctrlKey || e.metaKey || e.altKey || !/^[\d,]$/.test(e.key)) return;
    e.preventDefault(); oppna(e.key);
  });
  $('form').addEventListener('submit', e => {
    e.preventDefault();
    const m = Tal.las($('tal').value);
    if (typeof m === 'bigint') { $('ruta').close(); stallIn(m); return; }
    $('fel').textContent = m === 'stort' ? 'Talet är för stort.' : m === 'smatt' ? 'Högst sex decimaler.' : 'Skriv ett tal, till exempel 34,5.';
    $('tal').focus();
  });

  if (!document.documentElement.requestFullscreen) $('helskarm').hidden = true;
  $('helskarm').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
  addEventListener('resize', matt);
  rita();
})();
