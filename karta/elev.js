/* Elevens del: fem lägen på samma karta.
     lar      klicka runt och läs namnen
     flerval  en plats är markerad, välj rätt namn av fyra
     klicka   hitta platsen, bara platserna i övningen går att välja
     svar     som klicka, men med felval på kartan och inget färgas förrän övningen är klar
     skriv    skriv namnet på den markerade platsen */
const LAGEN = { lar: 'Lär', flerval: 'Flerval', klicka: 'Klicka', svar: 'Svår', skriv: 'Skriv' };
const KORT_PASS = 10;

const enkel = s => s.toLowerCase().replace(/ø/g, 'o').replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim();

/* Hur många bokstäver som skiljer två ord */
function skillnad(a, b) {
  let rad = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const ny = [i];
    for (let j = 1; j <= b.length; j++) ny[j] = Math.min(rad[j] + 1, ny[j - 1] + 1, rad[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    rad = ny;
  }
  return rad[b.length];
}
/* Klockslag och koordinater jämförs på siffror och väderstreck: "8" och "08:00" är samma sak, liksom "30 ost" och "30° Ö" */
const iSiffror = s => {
  const delar = s.toLowerCase().match(/\d+|[nsvwöoe](?=[^a-zåäö]|$)|nord|syd|väst|öst|ost/g) || [];
  if (delar.length === 1) delar.push('0');        // "8" betyder 8.00
  return delar.map(d => (/\d/.test(d) ? +d : { w: 'v', o: 'ö', e: 'ö' }[d[0]] || d[0])).join(' ');
};
/* Vilken plats menar eleven? Små stavfel godkänns, men bara om inget annat namn ligger lika nära
   (Island och Irland skiljer sig med en enda bokstav). */
function tolka(typ, text) {
  if (TYPER[typ].siffror) return mojliga(typ).find(id => iSiffror(namnPa(typ, id)) === iSiffror(text)) || null;
  const ord = enkel(text);
  const lista = mojliga(typ).map(id => ({ id, d: Math.min(...[namnPa(typ, id), ...(plats(typ, id).aven || [])].map(n => skillnad(ord, enkel(n)))) }))
    .sort((a, b) => a.d - b.d);
  const tillat = ord.length < 5 ? 0 : ord.length < 9 ? 1 : 2;
  return lista[0].d <= tillat && lista[1].d > lista[0].d ? lista[0].id : null;
}

let ovning = null;
let val = { lage: 'klicka', kort: false };

function oppnaOvning(u) {
  val = { lage: u.start, kort: false };
  $('elev-titel').textContent = u.titel;
  starta(u);
}

/* ids lämnas tomt för en vanlig omgång, eller är platserna att öva extra på */
function starta(u, ids) {
  if (vy) vy.stang();
  document.querySelectorAll('[data-lage]').forEach(k => { k.hidden = !lagenFor(u.typ).includes(k.dataset.lage); });
  $('medlemsknappar').hidden = true;
  if (u.typ === 'medlem') return startaMedlem(u);
  $('nasta-plats').textContent = 'Nästa plats';
  const { lage } = val, extra = !!ids;
  const lang = u.urval.length > KORT_PASS + 2;
  if (!lang) val.kort = false;
  ids = ids || (val.kort && lage !== 'lar' ? Minne.valj(u.typ, u.urval, KORT_PASS) : u.urval);
  ovning = { u, lage, ko: blanda(ids), antal: ids.length, hel: !extra && ids.length === u.urval.length,
    klara: new Set(), missade: new Set(), fragade: new Map(), fel: 0, start: Date.now() };
  const namnfraga = lage === 'skriv' || lage === 'flerval';
  vy = Kartvy($('elev-karta'), { typ: u.typ, urval: lage === 'svar' ? [...u.urval, ...felval(u)] : u.urval,
    klickbara: namnfraga ? [] : lage === 'svar' ? null : u.urval, klick: lage === 'lar' ? lar : svara });
  if (arLand(u.typ) && ['lar', 'flerval', 'klicka'].includes(lage)) mojliga(u.typ).filter(id => !u.urval.includes(id)).forEach(id => vy.klass(id, 'utanfor'));

  document.querySelectorAll('[data-lage]').forEach(k => k.setAttribute('aria-pressed', k.dataset.lage === lage));
  document.querySelectorAll('[data-kort]').forEach(k => k.setAttribute('aria-pressed', (k.dataset.kort === 'ja') === val.kort && !extra));
  $('pass').hidden = !lang || lage === 'lar';
  $('alla-antal').textContent = `Alla ${u.urval.length}`;
  $('resultat').hidden = true;
  $('skrivruta').hidden = lage !== 'skriv';
  $('flervalsruta').hidden = lage !== 'flerval';
  $('larknappar').hidden = lage !== 'lar';
  document.querySelectorAll('.fragor').forEach(e => { e.hidden = lage === 'lar'; });
  $('inte-med').hidden = arNatur(u.typ);
  document.querySelectorAll('.risksort').forEach(e => { e.hidden = u.typ !== 'sarbara'; });
  document.querySelectorAll('.granssort').forEach(e => { e.hidden = u.typ !== 'granser'; });
  const hjalp = Object.entries(HJALPLINJER).find(([, [, med]]) => med(u.typ) && u.typ !== 'granser');
  $('hjalplinje').hidden = !hjalp;
  if (hjalp) { $('hjalplinje').lastChild.textContent = hjalp[1][0]; $('hjalplinje').firstChild.className = 'prov linje ' + hjalp[0]; }
  $('skriv').placeholder = TYPER[u.typ].siffror || 'Skriv namnet';
  $('elev-kalla').hidden = !medPlattor(u.typ);
  $('elev-kalla').textContent = PLATTKALLA + '.';
  visaFlagga(null);
  sagSvar('');
  visaMinne();
  if (lage === 'lar') startaLar(); else nasta();
}

/* Felval i läget Svår: några platser till som inte är med i övningen, de som ligger närmast.
   Bland länder och flaggor behövs de inte, för där går alla länder på kartan att klicka på. */
function felval({ typ, urval }) {
  if (arLand(typ)) return [];
  const andra = mojliga(typ).filter(id => !urval.includes(id)), antal = Math.max(3, Math.ceil(urval.length / 2));
  const valda = new Set();
  for (let varv = 0; varv < andra.length && valda.size < antal; varv++)
    for (const id of blanda(urval)) if (valda.size < antal) valda.add(narmast(typ, id, andra)[varv]);
  return [...valda];
}

function visaMinne() {
  const { typ, urval } = ovning.u, sitter = urval.filter(id => Minne.sitter(typ, id)).length;
  const repetera = urval.filter(id => Minne.dags(typ, id)).length;
  $('minne').hidden = !Minne.finns();
  $('sitter').textContent = `${sitter} av ${urval.length} platser sitter.` + (repetera ? ` ${repetera} är dags att repetera i dag${$('pass').hidden ? '' : ', välj Kort pass'}.` : '');
  $('rensa').textContent = 'Rensa mina resultat';
}

/* Flaggan som frågan gäller. Filen heter som landskoden, så den visas utan namn. */
function visaFlagga(id) {
  $('flaggruta').hidden = !id;
  $('flaggruta').replaceChildren(...(id ? [flaggbild('flaggor', id)] : []));
}

function sagSvar(text, ratt) {
  $('svar').textContent = text;
  $('svar').classList.toggle('ar-ratt', ratt === true);
  $('svar').classList.toggle('ar-fel', ratt === false);
}

/* ---------- Lär ---------- */
function startaLar() {
  const { typ, urval } = ovning.u;
  ovning.ordning = iNamnordning(typ, urval);
  $('fraga').textContent = 'Klicka på kartan och läs namnen';
  raknaLar();
}
function raknaLar() {
  $('raknare').textContent = `${ovning.klara.size} av ${ovning.antal}`;
  $('framsteg').style.setProperty('--varde', 100 * ovning.klara.size / ovning.antal + '%');
}
function lar(id) {
  const o = ovning, typ = o.u.typ;
  if (!o.u.urval.includes(id)) return;
  if (o.nu) { vy.klass(o.nu, 'visa', false); vy.klass(o.nu, 'sedd'); }
  o.nu = id; o.klara.add(id);
  vy.klass(id, 'visa'); vy.etikett(id, namnPa(typ, id)); vy.synlig(id);
  $('fraga').textContent = namnPa(typ, id);
  if (typ === 'flaggor') visaFlagga(id); else sagSvar(plats(typ, id).info || '');
  raknaLar();
}
$('nasta-plats').addEventListener('click', () => {
  if (ovning.u.typ === 'medlem') return nastaMedlem();
  const o = ovning, i = o.ordning.indexOf(o.nu);
  lar(o.ordning[(i + 1) % o.ordning.length]);
});
$('borja-ova').addEventListener('click', () => { val.lage = 'klicka'; starta(ovning.u); });

/* ---------- Frågor ---------- */
function nasta() {
  const o = ovning, typ = o.u.typ, mal = o.ko[0];
  $('framsteg').style.setProperty('--varde', 100 * o.klara.size / o.antal + '%');
  o.fel = 0;
  const flaggor = typ === 'flaggor';
  if (flaggor) visaFlagga(mal);
  if (!mal) return klar();
  $('raknare').textContent = `${o.klara.size + 1} av ${o.antal}`;
  if (o.lage === 'skriv' || o.lage === 'flerval') {
    $('fraga').textContent = TYPER[typ].fraga;
    if (!flaggor) { vy.klass(mal, 'visa'); vy.synlig(mal); }   // för flaggor vore det en ledtråd
    if (arHuvudstad(typ)) vy.land(mal, true);
  }
  if (o.lage === 'flerval') visaSvarsval(mal);
  else if (o.lage === 'skriv') {
    $('skriv').value = '';
    if (o.fragade.size) $('skriv').focus({ preventScroll: true });
  } else $('fraga').textContent = flaggor ? 'Klicka på landet med den här flaggan' : `${TYPER[typ].klicka || 'Klicka på'} ${namnPa(typ, mal)}`;
}

/* Eleven har svarat rätt på den aktuella platsen */
function hittad(text) {
  const o = ovning, id = o.ko.shift(), typ = o.u.typ, ganger = (o.fragade.get(id) || 0) + 1;
  o.fragade.set(id, ganger);
  if (ganger === 1) Minne.notera(typ, id, !o.fel);
  if (o.fel) o.missade.add(id);
  vy.klass(id, 'visa', false); vy.land(id, false);
  vy.visaSvar(id, 'ratt');
  if (['stader', 'statshuvudstader', 'orter', 'lan'].includes(typ) || arRisk(typ) || arGrad(typ)) text += ` ${plats(typ, id).info}.`;
  if (o.fel && ganger < 3) {
    o.ko.splice(Math.min(3, o.ko.length), 0, id);    // kommer tillbaka om några frågor
  } else {
    o.klara.add(id);
    if (o.lage !== 'svar') farga(id);
  }
  sagSvar(text, true);
  nasta();
}
const farga = id => vy.klass(id, ovning.missade.has(id) ? 'trana' : 'ratt');

function svara(id) {
  const o = ovning, mal = o.ko[0], typ = o.u.typ;
  if (!mal) return;
  if (id === mal) return hittad(`Rätt, det var ${namnPa(typ, id)}.`);
  if (plats(typ, id).inom === mal) return hittad(`Rätt! Du klickade på ${namnPa(typ, id)}, som räknas till ${namnPa(typ, mal)}.`);
  const hittadForut = o.lage !== 'svar' && o.klara.has(id);
  vy.visaSvar(id, hittadForut ? 'ej' : 'fel', namnPa(typ, id));
  if (hittadForut) return sagSvar(`Det där är ${namnPa(typ, id)}, som du redan har hittat.`);
  o.fel++;
  if (o.fel < 2) return sagSvar(`Det där är ${namnPa(typ, id)}. Prova igen!`, false);
  vy.klass(mal, 'visa'); vy.synlig(mal);
  sagSvar(`Det där är ${namnPa(typ, id)}. Klicka på den rosa markeringen, där ligger ${namnPa(typ, mal)}.`, false);
}

/* ---------- Flerval ---------- */
/* Fyra namn: det rätta och tre från övningen, helst platser i närheten. Är övningen liten fylls det på med andra. */
function visaSvarsval(mal) {
  const { typ, urval } = ovning.u;
  const nara = blanda(narmast(typ, mal, urval).slice(0, 6)).slice(0, 3);
  const fler = narmast(typ, mal, mojliga(typ)).filter(id => !nara.includes(id));
  const val = blanda([mal, ...nara, ...fler.slice(0, 3 - nara.length)]);
  $('flervalsruta').replaceChildren(...val.map(id => {
    const k = document.createElement('button');
    k.type = 'button'; k.className = 'pt-knapp pt-knapp--sekundar'; k.textContent = namnPa(typ, id);
    k.addEventListener('click', () => svaraFlerval(id, k));
    return k;
  }));
}
function svaraFlerval(id, knapp) {
  const o = ovning, mal = o.ko[0], typ = o.u.typ;
  if (id === mal) return hittad(`Rätt, det var ${namnPa(typ, id)}.`);
  o.fel++;
  knapp.disabled = true; knapp.classList.add('fel');
  if (o.fel < 2) return sagSvar(`Det är inte ${namnPa(typ, id)}. Prova igen!`, false);
  $('flervalsruta').querySelectorAll('button').forEach(k => { k.disabled = k.textContent !== namnPa(typ, mal); });
  vy.klass(mal, 'visa'); vy.synlig(mal);
  sagSvar(`Det är ${namnPa(typ, mal)}. Klicka på namnet för att gå vidare.`, false);
}

/* ---------- Skriv ---------- */
$('skrivruta').addEventListener('submit', e => {
  e.preventDefault();
  const o = ovning, mal = o.ko[0], typ = o.u.typ, text = $('skriv').value.trim();
  if (!mal || !text) return;
  const ratt = namnPa(typ, mal), menar = tolka(typ, text);
  if (menar === mal) return hittad(text.toLowerCase() === ratt.toLowerCase() ? `Rätt, det var ${ratt}.` : `Rätt! Det skrivs ${ratt}.`);
  o.fel++;
  $('skriv').select();
  const inte = menar ? `Det är inte ${namnPa(typ, menar)}. ` : 'Inte riktigt. ';
  if (o.fel < 2) sagSvar(TYPER[typ].siffror ? `${inte}Prova igen!` : `${inte}Ledtråd: namnet börjar på ${ratt[0]}.`, false);
  else visaRatt(inte);
});
function visaRatt(inledning) {
  const typ = ovning.u.typ, mal = ovning.ko[0];
  vy.klass(mal, 'visa'); vy.synlig(mal);
  sagSvar(`${inledning}Det är ${namnPa(typ, mal)}. Skriv namnet för att gå vidare.`, false);
}
$('vet-inte').addEventListener('click', () => {
  if (!ovning.ko.length) return;
  ovning.fel = 2;
  visaRatt('');
  $('skriv').value = ''; $('skriv').focus();
});

/* ---------- Resultat ---------- */
const tidText = s => (s >= 60 ? `${Math.floor(s / 60)} min ` : '') + `${s % 60} s`;

function bastaText(nyckel, ratt, antal, tid) {
  const { gammalt, nytt } = Minne.rekord(nyckel, ratt, antal, tid);
  const visa = r => `${r.ratt} av ${antal}` + (r.ratt === antal ? ` på ${tidText(r.tid)}` : '');
  if (!gammalt) return `Ditt första resultat: ${visa({ ratt, tid })}. Försök slå det nästa gång!`;
  return nytt ? `Nytt personbästa: ${visa({ ratt, tid })}! Tidigare: ${visa(gammalt)}.` : `Ditt personbästa är ${visa(gammalt)}.`;
}

function klar() {
  const o = ovning, typ = o.u.typ, ratt = o.antal - o.missade.size, tid = Math.max(1, Math.round((Date.now() - o.start) / 1000));
  if (o.lage === 'svar') o.klara.forEach(farga);
  $('skrivruta').hidden = true; $('flervalsruta').hidden = true;
  $('raknare').textContent = '';
  $('fraga').textContent = `${ratt} av ${o.antal} rätt på första försöket`;
  sagSvar(o.missade.size ? 'Bra kämpat!' : 'Alla rätt! Snyggt jobbat.', true);
  $('basta').textContent = o.hel ? bastaText([minnesTyp(typ, true), o.lage, o.u.urval.join('')].join('|'), ratt, o.antal, tid) : '';
  $('missade').textContent = o.missade.size
    ? 'Att öva mer på: ' + iNamnordning(typ, o.missade).map(id => namnPa(typ, id)).join(', ') + '. Öva gärna på dem igen i morgon.' : '';
  $('ova-missade').hidden = !o.missade.size;
  $('om').textContent = val.kort ? 'Nytt kort pass' : 'Gör om övningen';
  $('resultat').hidden = false;
  visaMinne();
}
$('ova-missade').addEventListener('click', () => starta(ovning.u, [...ovning.missade]));
$('om').addEventListener('click', () => starta(ovning.u));
document.querySelectorAll('[data-lage]').forEach(k => k.addEventListener('click', () => { val.lage = k.dataset.lage; starta(ovning.u); }));
document.querySelectorAll('[data-kort]').forEach(k => k.addEventListener('click', () => { val.kort = k.dataset.kort === 'ja'; starta(ovning.u); }));
$('rensa').addEventListener('click', () => {
  if ($('rensa').textContent !== 'Tryck igen för att rensa') { $('rensa').textContent = 'Tryck igen för att rensa'; return; }
  Minne.rensa(); Startvy.glom(); visaMinne();
});
