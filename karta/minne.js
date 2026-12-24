/* Elevens minne: vilka platser som sitter, när de ska repeteras och personbästa.
   Sparas bara i elevens egen webbläsare (localStorage), utan namn. Inget skickas någonstans.

   Varje plats har ett steg. Rätt på första försöket flyttar upp ett steg, fel flyttar ned till början.
   Ju högre steg, desto längre tid tills platsen kommer tillbaka. */
/* Länder, huvudstäder och flaggor är samma på alla kartor, så Turkiet övat i Europa räknas även i Asien.
   Hav, floder och berg (och alla rekord) hör till en viss karta. Europa saknar tillägg, för den kartan fanns först. */
const minnesTyp = (typ, perKarta) => (KARTA.kod === 'eu' || (arStat(typ) && !perKarta) ? typ : `${KARTA.kod}:${typ}`);

const Minne = (() => {
  const NYCKEL = 'pt-kartovningar';
  const DAGAR = [1, 1, 3, 7, 16, 35];    // dagar till nästa repetition för steg 0–5
  const SITTER = 2;                       // rätt vid minst två olika tillfällen
  let data = { platser: {}, rekord: {} };
  try {
    const last = JSON.parse(localStorage.getItem(NYCKEL));
    if (last && last.platser && last.rekord) data = last;
  } catch (e) { /* privat läge eller trasig data: börja om */ }
  const spara = () => { try { localStorage.setItem(NYCKEL, JSON.stringify(data)); } catch (e) { /* privat läge */ } };

  function idag() { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  const nyckel = (typ, id) => minnesTyp(typ) + id;
  const plats = (typ, id) => data.platser[nyckel(typ, id)];
  const dags = (typ, id) => { const p = plats(typ, id); return !!p && p.nasta <= idag(); };

  return {
    dags,
    sitter: (typ, id) => { const p = plats(typ, id); return !!p && p.steg >= SITTER; },
    /* Resultatet av första försöket på en plats */
    notera(typ, id, ratt) {
      const p = plats(typ, id);
      if (!ratt) data.platser[nyckel(typ, id)] = { steg: 0, nasta: idag() + DAGAR[0] };
      else if (!p || p.nasta <= idag()) {   // flera rätt samma dag räknas som ett
        const steg = Math.min(p ? p.steg + 1 : 1, DAGAR.length - 1);
        data.platser[nyckel(typ, id)] = { steg, nasta: idag() + DAGAR[steg] };
      }
      spara();
    },
    /* Ett kort pass: först det som är dags att repetera, sedan nytt, sedan det som sitter sämst */
    valj(typ, ids, antal) {
      const vikt = id => { const p = plats(typ, id); return dags(typ, id) ? p.steg : p ? 20 + p.steg : 10; };
      return blanda(ids).sort((a, b) => vikt(a) - vikt(b)).slice(0, antal);
    },
    /* Personbästa: flest rätt på första försöket. Tiden räknas först när allt är rätt. */
    rekord(nyckel, ratt, antal, tid) {
      const gammalt = data.rekord[nyckel] || null;
      const nytt = !gammalt || ratt > gammalt.ratt || (ratt === antal && gammalt.ratt === antal && tid < gammalt.tid);
      if (nytt) { data.rekord[nyckel] = { ratt, tid }; spara(); }
      return { gammalt, nytt };
    },
    finns: () => Object.keys(data.platser).length > 0,
    rensa() { data = { platser: {}, rekord: {} }; try { localStorage.removeItem(NYCKEL); } catch (e) { /* privat läge */ } }
  };
})();

function blanda(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
