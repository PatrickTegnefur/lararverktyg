/* Kartövningar: länken, lärarens sida och utskriften. Elevens del finns i elev.js.
   Hela övningen ligger i länken efter #, som aldrig skickas till någon server:
     #uppgift=lander&start=klicka&urval=SENODK&titel=Norden   elevens övning
     #skapa=lander&start=klicka&urval=SENODK&titel=Norden     samma övning, öppen för ändring
   Andra kartor än Europa har också till exempel karta=af.
   Utan urval gäller platserna som är valda från början: #uppgift=lander&karta=af. Så ser länkarna på startvyn ut.
   Utan något efter # visas startvyn (startvy.js). */
function lankensKarta() {
  const kod = new URLSearchParams(location.hash.slice(1)).get('karta');
  return kod in KARTNAMN ? kod : 'eu';
}
function lasLank() {
  const p = new URLSearchParams(location.hash.slice(1));
  const lage = p.has('uppgift') ? 'uppgift' : 'skapa';
  const typ = p.get(lage) in TYPER ? p.get(lage) : forstaTyp();
  const start = lagenFor(typ).includes(p.get('start')) ? p.get('start') : 'klicka';
  const koder = new Set((p.get('urval') || '').match(/[A-Z]{2}/g) || []);
  const urval = mojliga(typ).filter(id => koder.has(id));
  const titel = (p.get('titel') || '').slice(0, 60).trim() || TYPER[typ].titel;
  if (lage === 'uppgift' && !p.has('urval')) return { lage, typ, start, urval: forval(typ), titel, fardig: true };
  if (lage === 'uppgift' && urval.length) return { lage, typ, start, urval, titel };
  return { lage: 'skapa', typ, start, urval: p.has('urval') ? urval : forval(typ), titel };
}
const gorHash = (lage, u) => '#' + new URLSearchParams([[lage, u.typ], ...(KARTA.kod === 'eu' ? [] : [['karta', KARTA.kod]]), ['start', u.start], ['urval', u.urval.join('')], ['titel', u.titel]]);

let vy = null;
const arStart = () => !/^#(uppgift|skapa)=/.test(location.hash);
function visaVy(namn) {
  document.documentElement.dataset.vy = namn;
  for (const id of ['start', 'larare', 'elev']) $(id).hidden = id !== namn;
  $('andra').hidden = namn !== 'elev';
}
async function visa() {
  if (arStart()) {
    if (vy) vy.stang();
    vy = null; $('laddfel').hidden = true;
    $('logga').href = '../'; $('logga').querySelector('.pt-dold').hidden = false;
    document.title = 'Kartövningar';
    visaVy('start');
    return Startvy.visa();
  }
  const kod = lankensKarta();
  try { await laddaKarta(kod); $('laddfel').hidden = true; } catch (e) { $('laddfel').hidden = false; return; }
  if (kod !== lankensKarta() || arStart()) return;      // länken hann ändras medan kartan laddades
  bytKarta(kod);
  const u = lasLank(), elev = u.lage === 'uppgift';
  if (elev) $('logga').removeAttribute('href'); else $('logga').href = '../';   // eleven ska inte till lärarverktygen
  $('logga').querySelector('.pt-dold').hidden = elev;
  visaVy(elev ? 'elev' : 'larare');
  $('till-start').hidden = !u.fardig;       // i lärarens egna övningar ska eleven stanna kvar
  document.title = elev ? u.titel : 'Skapa kartövning';
  if (vy) vy.stang();
  if (elev) { Startvy.minns(location.hash, u.titel); $('andra').href = gorHash('skapa', u); oppnaOvning(u); } else skapa(u);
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
  ritaTyper();
  $('larar-kalla').hidden = !medPlattor(utkast.typ);
  $('larar-kalla').textContent = PLATTKALLA + '.';
  const medlem = utkast.typ === 'medlem';
  vy = Kartvy($('larar-karta'), medlem ? { typ: 'lander', urval: mojliga('lander'), klickbara: [] } : { typ: utkast.typ, urval: mojliga(utkast.typ), klick: vaxla });
  $('karttips').textContent = 'Klicka på kartan för att lägga till eller ta bort.';
  if (medlem) visaMedlemsurval(utkast.urval[0]);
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
  /* Varje grupp är en rad som går att fälla ut. Är det bara en grupp visas den öppen. */
  $('grupper').replaceChildren(...[...grupper].map(([namn, ids]) => {
    const div = document.createElement('div'); div.className = 'grupp';
    const ruta = document.createElement('details'); ruta.open = grupper.size === 1;
    const rubrik = document.createElement('summary'), antal = document.createElement('span');
    antal.className = 'pt-muted gruppantal';
    rubrik.append(namn, ' ', antal);
    const alla = document.createElement('button');
    alla.type = 'button'; alla.className = 'alla'; alla.dataset.ids = ids.join(' '); alla.dataset.namn = namn;
    alla.addEventListener('click', () => {
      const pa = !ids.every(id => utkast.urval.includes(id));
      sattUrval(id => ids.includes(id) ? pa : utkast.urval.includes(id));
    });
    const pillar = document.createElement('div'); pillar.className = 'pt-pillar';
    for (const id of typ === 'medlem' ? ids : iNamnordning(typ, ids)) {
      const k = document.createElement('button');
      k.type = 'button'; k.className = 'pt-pill'; k.dataset.id = id; k.textContent = namnPa(typ, id);
      if (typ === 'flaggor') k.prepend(flaggbild(typ, id, true));
      k.addEventListener('click', () => vaxla(id));
      pillar.append(k);
    }
    ruta.append(rubrik, pillar);
    div.append(ruta, alla);
    return div;
  }));
}
function sattUrval(med) { utkast.urval = mojliga(utkast.typ).filter(med); uppdatera(); }
function vaxla(id) {
  const s = new Set(utkast.urval); s.has(id) ? s.delete(id) : s.add(id); sattUrval(x => s.has(x));
  if (utkast.typ === 'medlem') visaMedlemsurval(s.has(id) ? id : utkast.urval[0]);
}

function uppdatera() {
  const { typ, urval } = utkast, vald = new Set(urval);
  if (typ !== 'medlem') for (const id of mojliga(typ)) { vy.klass(id, 'vald', vald.has(id)); vy.klass(id, 'ovald', !vald.has(id)); }
  document.querySelectorAll('#grupper [data-id]').forEach(k => k.setAttribute('aria-pressed', vald.has(k.dataset.id)));
  document.querySelectorAll('#grupper .alla').forEach(k => {
    const ids = k.dataset.ids.split(' '), alla = ids.every(id => vald.has(id));
    k.parentElement.querySelector('.gruppantal').textContent = `${ids.filter(id => vald.has(id)).length} av ${ids.length}`;
    k.textContent = alla ? 'Ta bort alla' : 'Välj alla';
    k.setAttribute('aria-label', `${k.textContent}: ${k.dataset.namn}`);
  });
  document.querySelectorAll('[data-karta]').forEach(k => k.setAttribute('aria-pressed', k.dataset.karta === KARTA.kod));
  document.querySelectorAll('[data-typ]').forEach(k => k.setAttribute('aria-pressed', k.dataset.typ === typ));
  document.querySelectorAll('[data-start]').forEach(k => { k.setAttribute('aria-pressed', k.dataset.start === utkast.start); k.hidden = !lagenFor(typ).includes(k.dataset.start); });
  $('installt').textContent = `Börjar med ${LAGEN[utkast.start]}`;
  $('antal').textContent = `${urval.length} ${TYPER[typ].antal[urval.length === 1 ? 0 : 1]}`;
  const tomt = !urval.length;
  for (const id of ['kopiera', 'prova', 'skriv-ut']) $(id).disabled = tomt;
  $('lank').value = tomt ? 'Välj minst en plats först' : location.href.split('#')[0] + gorHash('uppgift', utkast);
  $('kopierat').textContent = ''; $('kopierat').classList.remove('ar-ratt');
  history.replaceState(null, '', gorHash('skapa', utkast));   // valen finns kvar om sidan laddas om
}

function pill(text, gor) {
  const k = document.createElement('button');
  k.type = 'button'; k.className = 'pt-pill'; k.textContent = text;
  k.addEventListener('click', gor);
  return k;
}
/* Området bestämmer vilka kartor och typer som visas. Finns det bara ett val döljs raden. */
for (const [omrade, { namn }] of Object.entries(OMRADEN)) {
  const k = pill(namn, () => valjKarta(KARTA.kod, omrade));
  k.dataset.omrade = omrade;
  $('omraden').append(k);
}
async function valjKarta(kod, omrade = omradeFor(utkast.typ)) {
  const o = OMRADEN[omrade], hor = utkast.typ in TYPER && o.med(utkast.typ);
  if (!o.kartor.includes(kod)) kod = o.kartor.includes('eu') ? 'eu' : o.kartor[0];
  if (kod === KARTA.kod && hor) return;
  try { await laddaKarta(kod); } catch (e) { $('laddfel').hidden = false; return; }
  const egenTitel = utkast.titel !== TYPER[utkast.typ].titel && utkast.titel;
  bytKarta(kod);
  const typ = utkast.typ in TYPER && hor ? utkast.typ : Object.keys(TYPER).find(t => t === 'lander' && o.med(t)) || Object.keys(TYPER).find(o.med);
  skapa({ ...utkast, typ, start: giltigStart(typ), urval: forval(typ), titel: egenTitel || TYPER[typ].titel });
}
const giltigStart = typ => (lagenFor(typ).includes(utkast.start) ? utkast.start : 'klicka');
function ritaTyper() {
  const omrade = omradeFor(utkast.typ), { kartor, med } = OMRADEN[omrade];
  document.querySelectorAll('[data-omrade]').forEach(k => k.setAttribute('aria-pressed', k.dataset.omrade === omrade));
  $('kartor').replaceChildren(...kartor.map(kod => {
    const k = pill(KARTNAMN[kod], () => valjKarta(kod));
    k.dataset.karta = kod;
    return k;
  }));
  $('kartval').hidden = kartor.length < 2;
  const typer = Object.entries(TYPER).filter(([typ]) => med(typ));
  $('typer').replaceChildren(...typer.map(([typ, t]) => {
    const k = pill(t.knapp, () => valjTyp(typ));
    k.dataset.typ = typ;
    return k;
  }));
  $('typval').hidden = typer.length < 2;
  $('projektionstips').hidden = omrade !== 'gradnat';
}
function valjTyp(nyTyp) {
  if (nyTyp === utkast.typ) return;
  if (utkast.titel === TYPER[utkast.typ].titel) $('titel').value = utkast.titel = TYPER[nyTyp].titel;
  /* Land, huvudstad och flagga hör ihop, liksom delstat och huvudstad, så samma urval behålls mellan dem */
  utkast.urval = sammaKoder(nyTyp, utkast.typ) ? mojliga(nyTyp).filter(id => utkast.urval.includes(id)) : forval(nyTyp);
  utkast.typ = nyTyp;
  utkast.start = giltigStart(nyTyp);
  nyKarta();
  document.querySelector(`[data-typ=${nyTyp}]`).focus();
}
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
    const b = String(p.nr).length * 10 + 3, forslag = p.prick || p.bredvid ? [] : [{ x: p.x, y: p.y }];
    for (const r of [15, 22, 30, 40]) for (const v of [-45, 45, 135, 225, 0, 180, 90, 270])
      forslag.push({ x: p.x + r * Math.cos(v * Math.PI / 180), y: p.y + r * Math.sin(v * Math.PI / 180) });
    const val = forslag.map(f => ({ ...f, b })).find(f => f.x > 14 && f.x < KARTA.bredd - 14 && f.y > 10 && f.y < KARTA.hojd - 10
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
  if (KARTA.bredd / KARTA.hojd > 1.6) div.classList.add('bred');       // världskartan: listan hamnar under kartan
  if (KARTA.hojd > 1.2 * KARTA.bredd) div.classList.add('hog');         // Sverige: stående papper med listan under kartan
  const huvud = document.createElement('div'); huvud.className = 'bladhuvud';
  const h = document.createElement('h2'); h.textContent = titel + (facit ? ' – facit' : '');
  huvud.append(h);
  if (!facit) { const n = document.createElement('span'); n.textContent = 'Namn:'; huvud.append(n); }
  const p = document.createElement('p'); p.textContent = TYPER[typ].blad;
  const rad = document.createElement('div'); rad.className = 'bladrad';
  const svg = svgElement('svg', { viewBox: `0 0 ${KARTA.bredd} ${KARTA.hojd}` }, rad);
  svgElement('rect', { class: 'hav', width: KARTA.bredd, height: KARTA.hojd }, svg);
  ritaPlatser(svg, typ, u.urval, () => {});
  const platser = ids.map((id, i) => {
    const { x, y, form, liten } = plats(typ, id), prick = form === 'prick' || !!liten;
    if (prick) svgElement('circle', { class: form === 'prick' ? 'stad' : 'markor', cx: x, cy: y, r: 4 }, svg);
    return { nr: i + 1, x, y, prick, bredvid: arNara() && form === 'sjo' };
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
  const kalla = document.createElement('p'); kalla.className = 'kalla'; kalla.textContent = `Kartdata: Natural Earth${typ === 'landskap' ? ' och Lantmäteriet (via github.com/perliedman/svenska-landskap)' : ''}${medPlattor(typ) ? `. ${PLATTKALLA}` : ''}. Skapad av Patrick Tegnefur.`;
  div.append(huvud, p, rad, kalla);
  return div;
}
const blandtal = id => (id.charCodeAt(0) * 37 + id.charCodeAt(1) * 101) % 211;
function gorUtskrift() {
  if (arStart()) return $('utskrift').replaceChildren();
  const u = utkast && !$('larare').hidden ? utkast : lasLank();
  const sidor = facit => (u.typ === 'medlem' ? u.urval.map(id => medlemsblad(u, id, facit)) : [blad(u, facit)]);
  $('utskrift').replaceChildren(...sidor(false), ...($('med-facit').checked && !$('larare').hidden ? sidor(true) : []));
}
window.addEventListener('beforeprint', gorUtskrift);
$('skriv-ut').addEventListener('click', async () => {
  gorUtskrift();
  await Promise.all([...$('utskrift').querySelectorAll('img')].map(b => b.decode().catch(() => {})));   // vänta in flaggorna
  print();
});

visa();
