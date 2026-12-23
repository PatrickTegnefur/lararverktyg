/* Klasslistor som alla verktyg delar.

   Så används den:
     <script src="../gemensamt/klasser.js"></script>
     Klasser.alla()              alla klasser: [{ id, namn, elever: [{ id, namn, kon }] }]
     Klasser.aktiv()             klassen som är vald just nu (samma i alla verktyg)
     Klasser.vidAndring(rita)    kör funktionen rita när något ändras, även från en annan flik

   Allt sparas i webbläsaren (localStorage). Inget skickas till någon server.
   Varje ändring läser först det som är sparat. Därför kan två öppna flikar inte skriva över varandra. */
const Klasser = (() => {
  const NYCKEL = { klasser: 'lv-klasser', aktiv: 'lv-aktiv-klass', borta: 'lv-borta', kopia: 'lv-senaste-kopia' };
  const KON = { '': 'Ej angivet', f: 'Flicka', p: 'Pojke', a: 'Annat' };
  const lyssnare = [];

  const las = (nyckel, annars) => { try { return JSON.parse(localStorage.getItem(nyckel)) ?? annars; } catch { return annars; } };
  const skriv = (nyckel, varde) => { localStorage.setItem(nyckel, JSON.stringify(varde)); meddela(); };
  const meddela = () => lyssnare.forEach(f => f());
  const nyttId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const sortera = elever => elever.sort((a, b) => a.namn.localeCompare(b.namn, 'sv'));
  const idag = () => new Date().toLocaleDateString('sv-SE');

  const alla = () => las(NYCKEL.klasser, []);
  const aktiv = () => { const k = alla(), id = las(NYCKEL.aktiv, null); return k.find(x => x.id === id) || k[0] || null; };
  const valj = id => skriv(NYCKEL.aktiv, id);

  /* Alla ändringar går genom den här funktionen */
  function andra(id, gor) {
    const lista = alla(), klass = lista.find(k => k.id === id);
    if (!klass) return;
    gor(klass); sortera(klass.elever); skriv(NYCKEL.klasser, lista);
  }

  function ny(namn) {
    const klass = { id: nyttId(), namn, elever: [] };
    skriv(NYCKEL.klasser, [...alla(), klass]); valj(klass.id);
    return klass;
  }
  const taBort = id => skriv(NYCKEL.klasser, alla().filter(k => k.id !== id));
  const bytNamn = (id, namn) => andra(id, k => k.namn = namn);
  const andraElev = (id, elevId, nytt) => andra(id, k => Object.assign(k.elever.find(e => e.id === elevId) || {}, nytt));
  const taBortElev = (id, elevId) => andra(id, k => k.elever = k.elever.filter(e => e.id !== elevId));

  /* Text från Excel: en elev per rad. En kolumn med flicka/pojke känns igen, övriga kolumner blir namnet. */
  function tolka(text) {
    const kon = { f: 'f', flicka: 'f', k: 'f', kvinna: 'f', p: 'p', pojke: 'p', m: 'p', man: 'p', annat: 'a' };
    const ut = [];
    text.split(/\r?\n/).forEach((rad, i) => {
      const celler = rad.split('\t').map(c => c.replace(/\s+/g, ' ').trim()).filter(Boolean);
      const k = celler.length > 1 ? celler.findIndex(c => kon[c.toLowerCase()]) : -1;
      const namn = celler.filter((_, j) => j !== k).join(' ');
      if (!namn || (i === 0 && /^(namn|elev|elever|förnamn|efternamn)( |$)/i.test(namn))) return;   // hoppa över rubrikraden
      ut.push({ namn, kon: k < 0 ? '' : kon[celler[k].toLowerCase()] });
    });
    return ut;
  }

  /* Klistrar man in samma lista igen läggs bara de nya till. Två elever med samma namn i listan blir två elever. */
  function laggTill(id, text) {
    const nya = tolka(text); let antal = 0, fanns = 0;
    andra(id, k => {
      const kvar = [...k.elever];
      nya.forEach(n => {
        const i = kvar.findIndex(e => e.namn.toLowerCase() === n.namn.toLowerCase());
        if (i >= 0) { const e = kvar.splice(i, 1)[0]; if (n.kon) e.kon = n.kon; fanns++; }
        else { k.elever.push({ id: nyttId(), ...n }); antal++; }
      });
    });
    return { antal, fanns };
  }

  /* ---------- Borta i dag. Töms av sig själv nästa dag. ---------- */
  const borta = () => { const b = las(NYCKEL.borta, {}); return new Set(b.datum === idag() ? b.elever : []); };
  function sattBorta(elevId, arBorta) {
    const b = borta(); arBorta ? b.add(elevId) : b.delete(elevId);
    skriv(NYCKEL.borta, { datum: idag(), elever: [...b] });
  }

  /* ---------- Säkerhetskopia ---------- */
  const kopia = () => ({ typ: 'lararverktyg-klasser', version: 1, skapad: new Date().toISOString(), klasser: alla() });
  const kopiaSparad = () => skriv(NYCKEL.kopia, idag());
  const senasteKopia = () => las(NYCKEL.kopia, null);
  function granska(text) {                     // läser en fil och ger klasserna, eller null om filen inte är en kopia
    let d; try { d = JSON.parse(text); } catch { return null; }
    const textfalt = v => typeof v === 'string' && v.trim() !== '';
    const ok = d?.typ === 'lararverktyg-klasser' && Array.isArray(d.klasser)
      && d.klasser.every(k => textfalt(k?.id) && textfalt(k.namn) && Array.isArray(k.elever) && k.elever.every(e => textfalt(e?.id) && textfalt(e.namn)));
    return ok ? d.klasser.map(k => ({ id: k.id, namn: k.namn, elever: k.elever.map(e => ({ id: e.id, namn: e.namn, kon: e.kon in KON ? e.kon : '' })) })) : null;
  }
  function lasIn(klasser) {                    // klasser i filen ersätter samma klass här, övriga klasser rörs inte
    const lista = alla();
    klasser.forEach(k => { const i = lista.findIndex(x => x.id === k.id); i >= 0 ? lista[i] = k : lista.push(k); });
    skriv(NYCKEL.klasser, lista);
  }

  /* Listor från Namnplockaren och Klassrumsplacering i PP Tools, som ännu inte har hämtats hit */
  function gamla() {
    const har = new Set(alla().map(k => k.id)), g = las('pt-klasslistor', []);
    return (Array.isArray(g) ? g : []).filter(k => k?.id && k.namn && Array.isArray(k.elever) && !har.has(k.id));
  }
  function hamtaGamla() {
    lasIn(gamla().map(k => {
      const sedda = new Set();                 // i den gamla versionen kunde två elever få samma id
      const elever = k.elever.filter(e => e?.namn).map(e => { const id = e.id && !sedda.has(e.id) ? e.id : nyttId(); sedda.add(id); return { id, namn: e.namn, kon: '' }; });
      return { id: k.id, namn: k.namn, elever: sortera(elever) };
    }));
  }

  /* ---------- Ångra: spara ett läge och gå tillbaka till det ---------- */
  const lage = () => JSON.stringify(alla());
  const aterstall = l => skriv(NYCKEL.klasser, JSON.parse(l));

  window.addEventListener('storage', e => { if (!e.key || e.key.startsWith('lv-')) meddela(); });
  return { KON, alla, aktiv, valj, ny, taBort, bytNamn, andraElev, taBortElev, laggTill, borta, sattBorta, kopia, kopiaSparad, senasteKopia, granska, lasIn, gamla, hamtaGamla, lage, aterstall, vidAndring: f => lyssnare.push(f), las, skriv };
})();
