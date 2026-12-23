/* Kartövningar: läraren skapar, eleven övar, och samma urval går att skriva ut.
   Hela övningen ligger i länken efter #, som aldrig skickas till någon server:
     #uppgift=lander&urval=SENODK&titel=Norden   elevens övning
     #skapa=lander&urval=SENODK&titel=Norden     samma övning, öppen för ändring
   Inget om eleven sparas. */
const $ = id => document.getElementById(id);
const STANDARDTITEL = { lander: 'Länder i Europa', stader: 'Huvudstäder i Europa' };
const mojliga = typ => EUROPA.lander.filter(l => finnsSom(typ, l)).map(l => l.id);
const forval = typ => mojliga(typ).filter(id => !arSmastat(id));

function lasLank() {
  const p = new URLSearchParams(location.hash.slice(1));
  const lage = p.has('uppgift') ? 'uppgift' : 'skapa';
  const typ = p.get(lage) === 'stader' ? 'stader' : 'lander';
  const koder = new Set((p.get('urval') || '').match(/[A-Z]{2}/g) || []);
  const urval = mojliga(typ).filter(id => koder.has(id));
  const titel = (p.get('titel') || '').slice(0, 60).trim() || STANDARDTITEL[typ];
  if (lage === 'uppgift' && urval.length) return { lage, typ, urval, titel };
  return { lage: 'skapa', typ, urval: p.has('urval') ? urval : forval(typ), titel };
}
const gorHash = (lage, u) => '#' + new URLSearchParams([[lage, u.typ], ['urval', u.urval.join('')], ['titel', u.titel]]);

let vy = null;
function visa() {
  const u = lasLank(), elev = u.lage === 'uppgift';
  if (elev) $('logga').removeAttribute('href'); else $('logga').href = '../';   // eleven ska inte till lärarverktygen
  $('elev').hidden = !elev; $('larare').hidden = elev; $('andra').hidden = !elev;
  document.title = elev ? u.titel : 'Skapa kartövning';
  if (vy) vy.stang();
  if (elev) { $('andra').href = gorHash('skapa', u); starta(u, u.urval); } else skapa(u);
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
    const g = LANDER.get(id).grupp;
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
    for (const id of [...ids].sort((a, b) => namnPa(typ, a).localeCompare(namnPa(typ, b), 'sv'))) {
      const k = document.createElement('button');
      k.type = 'button'; k.className = 'pt-pill'; k.dataset.id = id; k.textContent = namnPa(typ, id);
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
  const en = urval.length === 1;
  $('antal').textContent = typ === 'lander' ? `${urval.length} ${en ? 'land valt' : 'länder valda'}` : `${urval.length} ${en ? 'huvudstad vald' : 'huvudstäder valda'}`;
  const tomt = !urval.length;
  for (const id of ['kopiera', 'prova', 'skriv-ut']) $(id).disabled = tomt;
  $('lank').value = tomt ? 'Välj minst en plats först' : location.href.split('#')[0] + gorHash('uppgift', utkast);
  $('kopierat').textContent = ''; $('kopierat').classList.remove('ar-ratt');
  history.replaceState(null, '', gorHash('skapa', utkast));   // valen finns kvar om sidan laddas om
}

document.querySelectorAll('[data-typ]').forEach(k => k.addEventListener('click', () => {
  const nyTyp = k.dataset.typ;
  if (nyTyp === utkast.typ) return;
  if (utkast.titel === STANDARDTITEL[utkast.typ]) $('titel').value = utkast.titel = STANDARDTITEL[nyTyp];
  utkast.typ = nyTyp;
  utkast.urval = mojliga(nyTyp).filter(id => utkast.urval.includes(id));
  nyKarta();
}));
$('titel').addEventListener('input', () => { utkast.titel = $('titel').value.trim() || STANDARDTITEL[utkast.typ]; uppdatera(); });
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

/* ---------- Eleven ---------- */
let ovning = null;

function blanda(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function starta(u, ids) {
  if (vy) vy.stang();
  ovning = { u, ko: blanda(ids), antal: ids.length, klara: new Set(), missade: [], fel: 0 };
  vy = Kartvy($('elev-karta'), { typ: u.typ, urval: u.urval, klick: svara });
  $('elev-titel').textContent = u.titel;
  $('resultat').hidden = true;
  sagSvar('');
  nasta();
}
function sagSvar(text, ratt) {
  $('svar').textContent = text;
  $('svar').classList.toggle('ar-ratt', ratt === true);
  $('svar').classList.toggle('ar-fel', ratt === false);
}
function nasta() {
  const o = ovning, klara = o.klara.size;
  $('framsteg').style.setProperty('--varde', 100 * klara / o.antal + '%');
  o.fel = 0;
  if (o.ko.length) {
    $('fraga').textContent = 'Klicka på ' + namnPa(o.u.typ, o.ko[0]);
    $('raknare').textContent = `${klara + 1} av ${o.antal}`;
    return;
  }
  const ratt = o.antal - o.missade.length;
  $('raknare').textContent = '';
  $('fraga').textContent = `Du hittade ${ratt} av ${o.antal} på första försöket`;
  sagSvar(o.missade.length ? 'Bra kämpat! Öva gärna en gång till.' : 'Alla rätt! Snyggt jobbat.', true);
  $('missade').textContent = o.missade.length
    ? 'Att öva mer på: ' + o.missade.map(id => namnPa(o.u.typ, id)).sort((a, b) => a.localeCompare(b, 'sv')).join(', ') + '.' : '';
  $('ova-missade').hidden = !o.missade.length;
  $('resultat').hidden = false;
}
function svara(id) {
  const o = ovning, mal = o.ko[0];
  if (!mal) return;
  const typ = o.u.typ;
  if (id === mal) {
    vy.klass(id, 'visa', false);
    vy.klass(id, o.fel ? 'trana' : 'ratt');
    if (o.fel) o.missade.push(id);
    o.klara.add(id); o.ko.shift();
    sagSvar(`Rätt, det var ${namnPa(typ, id)}.`, true);
    nasta();
    return;
  }
  if (o.klara.has(id)) { sagSvar(`Det där är ${namnPa(typ, id)}, som du redan har hittat.`); return; }
  o.fel++;
  if (o.fel < 2) sagSvar(`Det där är ${namnPa(typ, id)}. Prova igen!`, false);
  else { vy.klass(mal, 'visa'); sagSvar(`Det där är ${namnPa(typ, id)}. Klicka på den rosa markeringen, där ligger ${namnPa(typ, mal)}.`, false); }
}
$('ova-missade').addEventListener('click', () => starta(ovning.u, ovning.missade));
$('om').addEventListener('click', () => starta(ovning.u, ovning.u.urval));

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
  const ids = [...u.urval].sort((a, b) => namnPa(u.typ, a).localeCompare(namnPa(u.typ, b), 'sv'));
  const div = document.createElement('section'); div.className = 'blad';
  const huvud = document.createElement('div'); huvud.className = 'bladhuvud';
  const h = document.createElement('h2'); h.textContent = u.titel + (facit ? ' – facit' : '');
  huvud.append(h);
  if (!facit) { const n = document.createElement('span'); n.textContent = 'Namn:'; huvud.append(n); }
  const p = document.createElement('p');
  p.textContent = u.typ === 'lander' ? 'Skriv landets nummer på rätt plats på kartan.' : 'Skriv huvudstadens nummer vid rätt prick på kartan.';
  const rad = document.createElement('div'); rad.className = 'bladrad';
  const svg = svgElement('svg', { viewBox: `0 0 ${EUROPA.bredd} ${EUROPA.hojd}` }, rad);
  svgElement('rect', { class: 'hav', width: EUROPA.bredd, height: EUROPA.hojd }, svg);
  ritaGrund(svg);
  const platser = ids.map((id, i) => {
    const l = LANDER.get(id), stad = u.typ === 'stader', prick = stad || arSmastat(id);
    const x = stad ? l.sx : l.x, y = stad ? l.sy : l.y;
    if (prick) svgElement('circle', { class: stad ? 'stad' : 'markor', cx: x, cy: y, r: 4 }, svg);
    return { nr: i + 1, x, y, prick };
  });
  if (facit) {
    const satta = placeraSiffror(platser);
    for (const s of satta) if (Math.hypot(s.tx - s.x, s.ty - s.y) > 16) svgElement('line', { x1: s.x, y1: s.y, x2: s.tx, y2: s.ty }, svg);
    for (const s of satta) svgElement('text', { x: s.tx, y: s.ty }, svg).textContent = s.nr;
  }
  const lista = document.createElement('ol'); if (ids.length > 22) lista.className = 'lang';
  ids.forEach((id, i) => {
    const li = document.createElement('li'), b = document.createElement('b'); b.textContent = i + 1;
    li.append(b, namnPa(u.typ, id)); lista.append(li);
  });
  rad.append(lista);
  const kalla = document.createElement('p'); kalla.className = 'kalla'; kalla.textContent = 'Kartdata: Natural Earth. Skapad av Patrick Tegnefur.';
  div.append(huvud, p, rad, kalla);
  return div;
}
function gorUtskrift() {
  const u = utkast && !$('larare').hidden ? utkast : lasLank();
  $('utskrift').replaceChildren(blad(u, false), ...($('med-facit').checked && !$('larare').hidden ? [blad(u, true)] : []));
}
window.addEventListener('beforeprint', gorUtskrift);
$('skriv-ut').addEventListener('click', () => { gorUtskrift(); print(); });

visa();
