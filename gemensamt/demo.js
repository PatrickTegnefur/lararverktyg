/* Demoläge: visa verktygen för kollegor utan att en enda riktig elev syns.

   Startas med en länk som slutar på ?demo och gäller bara i den fliken.
   Allt i demoläget ligger i sessionStorage, ett eget minne som töms när fliken stängs.
   De riktiga klasserna ligger i localStorage och läses aldrig i demoläget.
   Filen måste laddas före klasser.js. Alla namn är påhittade. */
const Demo = (() => {
  const ROT = document.currentScript.src.replace(/gemensamt\/demo\.js.*/, '');   // mappen med alla verktyg
  const FLAGGA = 'lv-demo', minne = sessionStorage;
  if (new URLSearchParams(location.search).has('demo') && !(minne.getItem(FLAGGA) && minne.getItem('lv-klasser'))) { fyll(); minne.setItem(FLAGGA, '1'); }
  const pa = minne.getItem(FLAGGA) === '1';

  function fyll() {
    const klass = (id, namn, elever) => ({ id, namn, elever: elever.split(' ').map((e, i) => { const [n, kon] = e.split(':'); return { id: `${id}-${i + 1}`, namn: n.replace('_', ' '), kon }; }) });
    const k7 = klass('demo7', '7A', 'Alexandra:f Anna-Karin:f Bilal:p Cornelia:f Daniel:p Ebba:f Elias:p Ella:f Fatima:f Gustav:p Ibrahim:p Jonathan:p Klara:f Leo:p Maja:f Maximilian:p Melvin:p Mohammed:p Nora:f Oskar:p Ruben:p Saga:f Sara_L:f Sara_N:f Viktor:p Wilma:f');
    const k8 = klass('demo8', '8B', 'Adam:p Agnes:f Amina:f Axel:p Celine:f David:p Ellen:f Filip:p Greta:f Hugo:p Isak:p Julia:f Kevin:p Lova:f Mira:f Noel:p Olivia:f Rasmus:p Theo:p Vera:f Yusuf:p Zoe:f');
    const id = namn => k7.elever.find(e => e.namn === namn).id;
    const regel = (a, niva, vad, x, i) => ({ id: i, a: id(a), niva, vad, ...(typeof x === 'string' ? { b: id(x) } : x) });
    const regler = [
      ['Elias', 2, 'rad', { fran: 3, till: 5 }], ['Elias', -2, 'fonster'], ['Ebba', 2, 'fram'], ['Melvin', -2, 'bredvid', 'Oskar'],
      ['Viktor', -2, 'grupp', 'Leo'], ['Nora', 1, 'bredvid', 'Klara'], ['Cornelia', -1, 'dorr'], ['Jonathan', 1, 'kateder']
    ].map(([a, niva, vad, x], i) => regel(a, niva, vad, x, i + 1));
    const halva = (nr, fran, till) => ({ id: 'demo7-g' + nr, namn: '7A grupp ' + nr, av: 'demo7', idn: k7.elever.slice(fran, till).map(e => e.id) });
    minne.setItem('lv-klasser', JSON.stringify([k7, k8, halva(1, 0, 13), halva(2, 13)]));
    minne.setItem('lv-placering', JSON.stringify({ regler: { demo7: regler }, varva: { demo7: true, demo8: true }, marken: { demo7: [{ id: 1, namn: 'Pratsam', verkan: 'nara', alltid: false, elever: ['Bilal', 'Melvin', 'Saga', 'Viktor'].map(id) }] }, onskemal: { demo7: [{ id: 2, a: id('Wilma'), vad: 'bredvid', b: id('Maja'), ok: true }, { id: 3, a: id('Maja'), vad: 'bredvid', b: id('Wilma'), ok: true }, { id: 4, a: id('Oskar'), vad: 'bredvid', b: id('Melvin'), ok: false }] }, siffror: Object.fromEntries([k7, k8].map(k => [k.id, Object.fromEntries(k.elever.map((e, i) => [e.id, [3, 1, 4, 2, 5, 3, 2][(i * 3) % 7]]))])) }));
  }

  function avsluta() {
    Object.keys(minne).filter(n => n.startsWith('lv-')).forEach(n => minne.removeItem(n));
    location.href = location.pathname;         // samma sida, utan ?demo
  }

  if (pa) document.addEventListener('DOMContentLoaded', () => {
    const rad = document.createElement('div'); rad.className = 'demorad';
    rad.innerHTML = '<p><b>Demoläge.</b> Alla elever är påhittade och allt försvinner när fliken stängs.</p><button class="pt-knapp pt-knapp--sekundar" type="button">Avsluta demo</button>';
    rad.querySelector('button').onclick = avsluta;
    document.querySelector('.pt-banner').after(rad);
    // Länkarna mellan verktygen behåller ?demo, så att demot fungerar även om en länk öppnas i en ny flik
    document.querySelectorAll('a[href]').forEach(a => { const u = new URL(a.href); if (u.origin === location.origin && u.pathname.startsWith(new URL(ROT).pathname)) { u.search = '?demo'; a.href = u.href; } });
  });
  return { pa, minne: pa ? minne : localStorage };
})();
