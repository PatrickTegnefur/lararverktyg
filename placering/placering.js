/* Håller ihop sidan: flikar, val av klass och att allt sparas.
   rum.js ritar salen, regler.js sköter reglerna, ../gemensamt/klasser.js har eleverna. */
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const FLIKAR = { placering: 'Placering', narvaro: 'Närvaro', regler: 'Regler', klassrum: 'Klassrum', utskrift: 'Skriv ut' };
  const TOM = { rumId: '', rum: [], plats: {}, las: {}, regler: {}, varva: {}, siffror: {}, prov: {}, marken: {}, onskemal: {}, ok: {}, sparade: {}, forslag: {}, utskrift: {}, nyplats: false, grupper: true };   // det som sparas
  let S, sparat = '', lista = null;

  const attSpara = () => JSON.stringify(Object.fromEntries(Object.keys(TOM).map(k => [k, S[k]])));
  function spara() {                           // anropas varje gång något ritas om, men skriver bara om något har ändrats
    const nu = attSpara(); if (nu === sparat) return;
    try { Klasser.MINNE.setItem(Klasser.PLACERING, nu); sparat = nu; } catch { alert('Det gick inte att spara. Webbläsarens utrymme kan vara fullt.'); }
  }
  function hamta() {
    S = { flik: 'placering', vand: false, visning: false, oppet: false, ...S, ...structuredClone(TOM), ...Klasser.las(Klasser.PLACERING, {}) };
    if (!S.rum.length) S.rum = Demo.pa ? [Rum.standardsal('Sal 214'), Rum.demosal()] : [Rum.standardsal('Min sal')];
    if (!S.rum.some(r => r.id === S.rumId)) S.rumId = S.rum[0].id;
    sparat = attSpara();
  }

  const elever = () => { const b = Klasser.borta(), sena = Klasser.sena(); return lista ||= (Klasser.aktiv()?.elever || []).map(e => ({ ...e, har: !b.has(e.id), sen: sena[e.id] })); };
  const parNamn = (a, b) => [a, b].sort().join('|');
  const grannarForut = () => new Set((S.sparade[S.klass] || []).slice(0, 4).flatMap(q => q.par));   // de fyra senaste sparade

  function rita() {
    const k = Klasser.aktiv(); S.klass = k?.id || ''; S.rot = k?.av || S.klass;   // en grupp använder klassens regler
    $('flikar').innerHTML = Object.entries(FLIKAR).map(([v, t]) => `<button class="pt-pill" type="button" data-v="${v}" aria-pressed="${v === S.flik}">${t}</button>`).join('');
    $('klass').innerHTML = Klasser.alla().map(x => `<option value="${esc(x.id)}" ${x.id === S.klass ? 'selected' : ''}>${esc(x.namn)}</option>`).join('') || '<option>Ingen klass än</option>';
    $('vy-regler').hidden = S.flik !== 'regler'; $('vy-rum').hidden = S.flik === 'regler';
    Regler.rita(); Rum.rita();
  }

  $('flikar').onclick = e => { const b = e.target.closest('button'); if (b) { S.flik = b.dataset.v; S.visning = false; if (S.flik === 'narvaro') valjRum(S.klass); Rum.avmarkera(); rita(); } };
  function valjRum(klass) {                    // vid närvaro: byt till en sal där klassen har en placering
    const har = r => Object.keys(S.plats[r.id + '|' + klass] || {}).length, nu = S.rum.find(r => r.id === S.rumId);
    if (!har(nu)) S.rumId = (S.rum.find(har) || nu).id;
  }
  $('klass').onchange = e => { Rum.avmarkera(); if (S.flik === 'narvaro') valjRum(e.target.value); Klasser.valj(e.target.value); };
  $('grupper').onclick = () => { S.grupper = !S.grupper; rita(); };
  Klasser.vidAndring(() => { lista = null; rita(); });
  window.addEventListener('storage', e => { if (e.storageArea === Klasser.MINNE && e.key === Klasser.PLACERING) { Rum.glomHistorik(); hamta(); rita(); } });   // ändrat i en annan flik

  const app = { S: () => S, satt: x => S = x, elever, esc, rita, spara, parNamn, grannarForut, klassnamn: () => Klasser.aktiv()?.namn || '', minns: () => Rum.minns() };
  hamta(); S.rumId = S.rum.find(r => r.id === S.rumId).provAv || S.rumId;          // sidan öppnas alltid med den ordinarie placeringen
  if (!S.rum.some(r => r.id === S.rumId)) S.rumId = S.rum[0].id;
  S.klass = Klasser.aktiv()?.id || ''; S.rot = Klasser.klassAv(S.klass);
  if (new URLSearchParams(location.search).has('narvaro')) { S.flik = 'narvaro'; valjRum(S.klass); }   // länken som slutar på ?narvaro
  Regler.start(app); Utskrift.start(app); Rum.start(app); rita();
  if (Demo.pa && !Object.keys(S.plats[S.rumId + '|' + S.klass] || {}).length) { $('slumpa').click(); Rum.glomHistorik(); rita(); }
}
