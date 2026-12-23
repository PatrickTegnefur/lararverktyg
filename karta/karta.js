/* Kartövningar: länken, lärarens sida och utskriften. Elevens del finns i elev.js.
   Hela övningen ligger i länken efter #, som aldrig skickas till någon server:
     #uppgift=lander&start=klicka&urval=SENODK&titel=Norden   elevens övning
     #skapa=lander&start=klicka&urval=SENODK&titel=Norden     samma övning, öppen för ändring */
function lasLank() {
  const p = new URLSearchParams(location.hash.slice(1));
  const lage = p.has('uppgift') ? 'uppgift' : 'skapa';
  const typ = p.get(lage) in TYPER ? p.get(lage) : 'lander';
  const start = p.get('start') in LAGEN ? p.get('start') : 'klicka';
  const koder = new Set((p.get('urval') || '').match(/[A-Z]{2}/g) || []);
  const urval = mojliga(typ).filter(id => koder.has(id));
  const titel = (p.get('titel') || '').slice(0, 60).trim() || TYPER[typ].titel;
  if (lage === 'uppgift' && urval.length) return { lage, typ, start, urval, titel };
  return { lage: 'skapa', typ, start, urval: p.has('urval') ? urval : forval(typ), titel };
}
const gorHash = (lage, u) => '#' + new URLSearchParams([[lage, u.typ], ['start', u.start], ['urval', u.urval.join('')], ['titel', u.titel]]);

let vy = null;
function visa() {
  const u = lasLank(), elev = u.lage === 'uppgift';
  if (elev) $('logga').removeAttribute('href'); else $('logga').href = '../';   // eleven ska inte till lärarverktygen
  $('elev').hidden = !elev; $('larare').hidden = elev; $('andra').hidden = !elev;
  document.title = elev ? u.titel : 'Skapa kartövning';
  if (vy) vy.stang();
  if (elev) { $('andra').href = gorHash('skapa', u); oppnaOvning(u); } else skapa(u);
}
window.addEventListener('hashchange', () => { visa(); scrollTo(0, 0); });

/* ---------- Läraren ---------- */
let utkast = null;

function skapa(u) {
  utkast = u;
  $('titel').value = u.titel;
  nyKarta();
}
function nyKarta() {
  if (vy) vy.stang();
  vy = Kartvy($('larar-karta'), { typ: utkast.typ, urval: mojliga(utkast.typ), klick: vaxla });
  ritaGrupper();
  uppdatera();
}
function ritaGrupper() {
  const typ = utkast.typ, grupper = new Map();
  for (const id of mojliga(typ)) {
    const g = plats(typ, id).grupp;
    if (!grupper.has(g)) grupper.set(g, []);
    grupper.get(g).push(id);
  }
  $('grupper').replaceChildren(...[...grupper].map(([namn, ids]) => {
    const div = document.createElement('div'), rad = document.createElement('div');
    div.className = 'grupp'; rad.className = 'pt-rad';
    const h = document.createElement('h4'); h.textContent = namn;
    const alla = document.createElement('button');
    alla.type = 'button'; alla.className = 'alla'; alla.dataset.ids = ids.join(' ');
    alla.addEventListener('click', () => {
      const pa = !ids.every(id => utkast.urval.includes(id));
      sattUrval(id => ids.includes(id) ? pa : utkast.urval.includes(id));
    });
    rad.append(h, alla);
    const pillar = document.createElement('div'); pillar.className = 'pt-pillar';
    for (const id of iNamnordning(typ, ids)) {
      const k = document.createElement('button');
      k.type = 'button'; k.className = 'pt-pill'; k.dataset.id = id; k.textContent = namnPa(typ, id);
      if (typ === 'flaggor') k.prepend(flaggbild(typ, id, true));
      k.addEventListener('click', () => vaxla(id));
      pillar.append(k);
    }
    div.append(rad, pillar);
    return div;
  }));
}
function sattUrval(med) { utkast.urval = mojliga(utkast.typ).filter(med); uppdatera(); }
function vaxla(id) { const s = new Set(utkast.urval); s.has(id) ? s.delete(id) : s.add(id); sattUrval(x => s.has(x)); }

function uppdatera() {
  const { typ, urval } = utkast, vald = new Set(urval);
  for (const id of mojliga(typ)) { vy.klass(id, 'vald', vald.has(id)); vy.klass(id, 'ovald', !vald.has(id)); }
  document.querySelectorAll('#grupper [data-id]').forEach(k => k.setAttribute('aria-pressed', vald.has(k.dataset.id)));
  document.querySelectorAll('#grupper .alla').forEach(k => {
    const alla = k.dataset.ids.split(' ').every(id => vald.has(id));
    k.textContent = alla ? 'Ta bort alla' : 'Välj alla';
    k.setAttribute('aria-label', `${k.textContent}: ${k.previousSibling.textContent}`);
  });
  document.querySelectorAll('[data-typ]').forEach(k => k.setAttribute('aria-pressed', k.dataset.typ === typ));
  document.querySelectorAll('[data-start]').forEach(k => k.setAttribute('aria-pressed', k.dataset.start === utkast.start));
  $('antal').textContent = `${urval.length} ${TYPER[typ].antal[urval.length === 1 ? 0 : 1]}`;
  const tomt = !urval.length;
  for (const id of ['kopiera', 'prova', 'skriv-ut']) $(id).disabled = tomt;
  $('lank').value = tomt ? 'Välj minst en plats först' : location.href.split('#')[0] + gorHash('uppgift', utkast);
  $('kopierat').textContent = ''; $('kopierat').classList.remove('ar-ratt');
  history.replaceState(null, '', gorHash('skapa', utkast));   // valen finns kvar om sidan laddas om
}

for (const [typ, t] of Object.entries(TYPER)) {
  const k = document.createElement('button');
  k.type = 'button'; k.className = 'pt-pill'; k.dataset.typ = typ; k.textContent = t.knapp;
  $('typer').append(k);
}
document.querySelectorAll('[data-typ]').forEach(k => k.addEventListener('click', () => {
  const nyTyp = k.dataset.typ;
  if (nyTyp === utkast.typ) return;
  if (utkast.titel === TYPER[utkast.typ].titel) $('titel').value = utkast.titel = TYPER[nyTyp].titel;
  /* Land, huvudstad och flagga hör ihop, så samma urval behålls mellan dem */
  utkast.urval = arNatur(nyTyp) || arNatur(utkast.typ) ? forval(nyTyp) : mojliga(nyTyp).filter(id => utkast.urval.includes(id));
  utkast.typ = nyTyp;
  nyKarta();
}));
document.querySelectorAll('[data-start]').forEach(k => k.addEventListener('click', () => { utkast.start = k.dataset.start; uppdatera(); }));
$('titel').addEventListener('input', () => { utkast.titel = $('titel').value.trim() || TYPER[utkast.typ].titel; uppdatera(); });
$('valj-alla').addEventListener('click', () => sattUrval(() => true));
$('valj-inga').addEventListener('click', () => sattUrval(() => false));
$('lank').addEventListener('focus', () => $('lank').select());
$('prova').addEventListener('click', () => { location.hash = gorHash('uppgift', utkast); });
$('kopiera').addEventListener('click', async () => {
  let gick = true;
  try { await navigator.clipboard.writeText($('lank').value); }
  catch (e) { $('lank').select(); gick = document.execCommand('copy'); }
  $('kopierat').classList.toggle('ar-ratt', gick);
  $('kopierat').textContent = gick ? 'Länken är kopierad.' : 'Markera länken och kopiera den själv.';
});

/* ---------- Utskrift ---------- */
/* Lägger facits siffror så att de inte täcker varandra. Först provas platsen själv, sedan allt längre ut. */
function placeraSiffror(platser) {
  const lagda = [], krock = (a, b) => Math.abs(a.x - b.x) < (a.b + b.b) / 2 && Math.abs(a.y - b.y) < 16;
  const prickar = platser.filter(p => p.prick).map(p => ({ x: p.x, y: p.y, b: 9 }));
  return platser.map(p => {
    const b = String(p.nr).length * 10 + 3, forslag = p.prick ? [] : [{ x: p.x, y: p.y }];
    for (const r of [15, 22, 30, 40]) for (const v of [-45, 45, 135, 225, 0, 180, 90, 270])
      forslag.push({ x: p.x + r * Math.cos(v * Math.PI / 180), y: p.y + r * Math.sin(v * Math.PI / 180) });
    const val = forslag.map(f => ({ ...f, b })).find(f => f.x > 14 && f.x < EUROPA.bredd - 14 && f.y > 10 && f.y < EUROPA.hojd - 10
      && !lagda.some(l => krock(f, l)) && !(prickar.some(q => krock(f, q) && Math.abs(f.y - q.y) < 12))) || { ...forslag[0], b };
    lagda.push(val);
    return { ...p, tx: val.x, ty: val.y };
  });
}
function blad(u, facit) {
  const { typ, titel } = u, flaggor = typ === 'flaggor';
  /* Flaggorna blandas (men lika varje gång), annars avslöjar bokstavsordningen svaren */
  const ids = flaggor ? [...u.urval].sort((a, b) => blandtal(a) - blandtal(b)) : iNamnordning(typ, u.urval);
  const div = document.createElement('section'); div.className = 'blad';
  const huvud = document.createElement('div'); huvud.className = 'bladhuvud';
  const h = document.createElement('h2'); h.textContent = titel + (facit ? ' – facit' : '');
  huvud.append(h);
  if (!facit) { const n = document.createElement('span'); n.textContent = 'Namn:'; huvud.append(n); }
  const p = document.createElement('p'); p.textContent = TYPER[typ].blad;
  const rad = document.createElement('div'); rad.className = 'bladrad';
  const svg = svgElement('svg', { viewBox: `0 0 ${EUROPA.bredd} ${EUROPA.hojd}` }, rad);
  svgElement('rect', { class: 'hav', width: EUROPA.bredd, height: EUROPA.hojd }, svg);
  ritaPlatser(svg, typ, u.urval, () => {});
  const platser = ids.map((id, i) => {
    const { x, y, form, liten } = plats(typ, id), prick = form === 'prick' || !!liten;
    if (prick) svgElement('circle', { class: form === 'prick' ? 'stad' : 'markor', cx: x, cy: y, r: 4 }, svg);
    return { nr: i + 1, x, y, prick };
  });
  if (facit) {
    const satta = placeraSiffror(platser);
    for (const s of satta) if (Math.hypot(s.tx - s.x, s.ty - s.y) > 16) svgElement('line', { x1: s.x, y1: s.y, x2: s.tx, y2: s.ty }, svg);
    for (const s of satta) svgElement('text', { x: s.tx, y: s.ty }, svg).textContent = s.nr;
  }
  const lista = document.createElement('ol'); if (ids.length > 22) lista.className = 'lang';
  if (flaggor) lista.classList.add('flagglista');
  ids.forEach((id, i) => {
    const li = document.createElement('li'), b = document.createElement('b'); b.textContent = i + 1;
    li.append(b);
    if (flaggor) li.append(flaggbild(typ, id, facit));
    if (!flaggor || facit) li.append(namnPa(typ, id));
    lista.append(li);
  });
  rad.append(lista);
  const kalla = document.createElement('p'); kalla.className = 'kalla'; kalla.textContent = 'Kartdata: Natural Earth. Skapad av Patrick Tegnefur.';
  div.append(huvud, p, rad, kalla);
  return div;
}
const blandtal = id => (id.charCodeAt(0) * 37 + id.charCodeAt(1) * 101) % 211;
function gorUtskrift() {
  const u = utkast && !$('larare').hidden ? utkast : lasLank();
  $('utskrift').replaceChildren(blad(u, false), ...($('med-facit').checked && !$('larare').hidden ? [blad(u, true)] : []));
}
window.addEventListener('beforeprint', gorUtskrift);
$('skriv-ut').addEventListener('click', async () => {
  gorUtskrift();
  await Promise.all([...$('utskrift').querySelectorAll('img')].map(b => b.decode().catch(() => {})));   // vänta in flaggorna
  print();
});

visa();
