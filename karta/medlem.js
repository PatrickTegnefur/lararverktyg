/* Övningen "Vilka länder är med?": eleven klickar på alla länder som hör till EU, Nato och så vidare.
   Uppgifterna står i MEDLEMSKAP i platser.js. Alla länder på kartan går att klicka på. */
function startaMedlem(u) {
  const lar = val.lage === 'lar';
  if (!lar) val.lage = 'klicka';
  ovning = { u, lage: val.lage, nr: 0 };
  document.querySelectorAll('[data-lage]').forEach(k => k.setAttribute('aria-pressed', k.dataset.lage === val.lage));
  for (const id of ['pass', 'skrivruta', 'flervalsruta', 'minne', 'hjalplinje', 'inte-med', 'elev-kalla', 'resultat']) $(id).hidden = true;
  document.querySelectorAll('.risksort, .granssort').forEach(e => { e.hidden = true; });
  document.querySelectorAll('.fragor').forEach(e => { e.hidden = lar; });
  $('larknappar').hidden = !lar;
  $('nasta-plats').hidden = lar && u.urval.length < 2;
  $('nasta-plats').textContent = 'Nästa';
  $('medlemsknappar').hidden = lar;
  visaFlagga(null);
  visaMedlem();
}

function visaMedlem() {
  const o = ovning, p = o.p = plats('medlem', o.u.urval[o.nr]);
  if (vy) vy.stang();
  vy = Kartvy($('elev-karta'), { typ: 'lander', urval: mojliga('lander'), klick: o.lage === 'lar' ? larMedlem : svaraMedlem });
  Object.assign(o, { hittade: new Set(), fel: new Set(), klar: false, start: Date.now() });
  $('resultat').hidden = true;
  $('visa-resten').hidden = false; $('nasta-uppgift').hidden = true;
  if (o.lage === 'lar') {
    p.med.forEach(id => vy.klass(id, 'sedd'));
    $('fraga').textContent = p.namn;
    $('raknare').textContent = `${p.med.length} länder på kartan`;
    $('framsteg').style.setProperty('--varde', 100 * (o.nr + 1) / o.u.urval.length + '%');
    return sagSvar(p.info);
  }
  $('fraga').textContent = `Klicka på alla länder som ${p.som}`;
  sagSvar('');
  raknaMedlem();
}
function raknaMedlem() {
  const { hittade, p } = ovning;
  $('raknare').textContent = `${hittade.size} av ${p.med.length}`;
  $('framsteg').style.setProperty('--varde', 100 * hittade.size / p.med.length + '%');
}
const medlemText = id => { const p = ovning.p; return p.med.includes(id) ? `${namnPa('lander', id)} är med.` : `${namnPa('lander', id)} ${p.inte}.`; };

function larMedlem(id) {
  vy.etikett(id, namnPa('lander', id));
  sagSvar(ovning.p.id === 'MO' && ovning.p.med.includes(id) ? `${namnPa('lander', id)} är en monarki.` : medlemText(id));
}
function svaraMedlem(id) {
  const o = ovning, namn = namnPa('lander', id);
  if (o.klar) return larMedlem(id);
  if (o.hittade.has(id)) { vy.visaSvar(id, 'ej', namn); return sagSvar(`${namn} har du redan hittat.`); }
  if (!o.p.med.includes(id)) { o.fel.add(id); vy.visaSvar(id, 'fel', namn); return sagSvar(medlemText(id), false); }
  o.hittade.add(id);
  vy.klass(id, 'ratt'); vy.visaSvar(id, 'ratt', namn);
  sagSvar(`Rätt, ${namn}!`, true);
  raknaMedlem();
  if (o.hittade.size === o.p.med.length) klarMedlem();
}
/* Antal rätt är länderna man hittat, minus ett för varje land man klickat fel på */
function klarMedlem() {
  const o = ovning, { p } = o, saknas = p.med.filter(id => !o.hittade.has(id)), antal = p.med.length;
  o.klar = true;
  saknas.forEach(id => vy.klass(id, 'trana'));
  const poang = Math.max(0, o.hittade.size - o.fel.size), tid = Math.max(1, Math.round((Date.now() - o.start) / 1000));
  $('fraga').textContent = saknas.length ? `Du hittade ${o.hittade.size} av ${antal}` : `Du hittade alla ${antal}!`;
  sagSvar(p.info);
  $('basta').textContent = bastaText(['medlem', KARTA.kod, p.id].join('|'), poang, antal, tid);
  $('missade').textContent = (o.fel.size ? `Fel klick, ett minus för varje land: ${iNamnordning('lander', o.fel).map(id => namnPa('lander', id)).join(', ')}. ` : '')
    + (saknas.length ? `Du missade: ${iNamnordning('lander', saknas).map(id => namnPa('lander', id)).join(', ')}.` : '');
  $('ova-missade').hidden = true; $('om').textContent = 'Gör om';
  $('resultat').hidden = false;
  $('visa-resten').hidden = true;
  const nasta = o.u.urval[o.nr + 1];
  $('nasta-uppgift').hidden = !nasta;
  if (nasta) $('nasta-uppgift').textContent = `Nästa: ${namnPa('medlem', nasta)}`;
}
function nastaMedlem() { ovning.nr = (ovning.nr + 1) % ovning.u.urval.length; visaMedlem(); }
$('visa-resten').addEventListener('click', klarMedlem);
$('nasta-uppgift').addEventListener('click', nastaMedlem);

/* Läraren: kartan visar länderna i den uppgift som valdes senast */
function visaMedlemsurval(id) {
  mojliga('lander').forEach(l => vy.klass(l, 'vald', !!id && plats('medlem', id).med.includes(l)));
  $('karttips').textContent = id ? `Kartan visar: ${namnPa('medlem', id)}` : 'Välj minst en uppgift.';
}

/* Ett blad per uppgift: eleven färglägger länderna, facit visar dem ifyllda */
function medlemsblad(u, id, facit) {
  const p = plats('medlem', id), div = document.createElement('section'), huvud = document.createElement('div');
  div.className = 'blad medlemsblad'; huvud.className = 'bladhuvud';
  if (KARTA.bredd / KARTA.hojd > 1.6) div.classList.add('bred');
  const h = document.createElement('h2'); h.textContent = `${u.titel}: ${p.namn}` + (facit ? ' – facit' : '');
  huvud.append(h);
  if (!facit) { const n = document.createElement('span'); n.textContent = 'Namn:'; huvud.append(n); }
  const text = document.createElement('p');
  text.textContent = facit ? p.info : `Färglägg alla länder som ${p.som}. Det är ${p.med.length} länder på kartan.`;
  const rad = document.createElement('div'); rad.className = 'bladrad';
  const svg = svgElement('svg', { viewBox: `0 0 ${KARTA.bredd} ${KARTA.hojd}` }, rad);
  svgElement('rect', { class: 'hav', width: KARTA.bredd, height: KARTA.hojd }, svg);
  const fyll = (land, e) => { if (facit && p.med.includes(land)) e.classList.add('ifylld'); };
  ritaPlatser(svg, 'lander', mojliga('lander'), fyll);
  for (const l of TYPER.lander.platser) if (l.liten) fyll(l.id, svgElement('circle', { class: 'markor', cx: l.x, cy: l.y, r: 4 }, svg));
  div.append(huvud, text, rad);
  if (facit) { const lista = document.createElement('p'); lista.textContent = iNamnordning('lander', p.med).map(l => namnPa('lander', l)).join(', ') + '.'; div.append(lista); }
  const kalla = document.createElement('p'); kalla.className = 'kalla'; kalla.textContent = 'Kartdata: Natural Earth. Skapad av Patrick Tegnefur.';
  div.append(kalla);
  return div;
}
