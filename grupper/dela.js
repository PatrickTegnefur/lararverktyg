/* Delar in elever i grupper. Filen räknar bara och känner inte till sidan.

     Dela.storlekar(26, { satt: 'per', n: 4 })    [4, 4, 4, 4, 4, 3, 3]
     Dela.slumpa(idn, val)                        [[id, id, id], [id, id, id] ...]

   Så går det till: eleverna blandas slumpvis. Sedan byter två elever plats så länge ett byte gör indelningen bättre.
   "Bättre" är ett pris som ska bli så lågt som möjligt, se pris() nedanför. */
const Dela = (() => {
  /* ---------- Hur stora blir grupperna? ---------- */
  const jamnt = (antal, grupper) => Array.from({ length: grupper }, (_, i) => Math.floor(antal / grupper) + (i < antal % grupper ? 1 : 0));
  function storlekar(antal, { satt, n }) {     // satt: 'per' = n elever per grupp, 'antal' = n grupper
    if (!antal) return [];
    if (satt === 'antal') return jamnt(antal, Math.min(n, antal));
    /* Går det inte jämnt ut väljs det antal grupper som hamnar närmast n. Ingen lämnas ensam. */
    const fel = s => Math.max(...s.map(x => Math.abs(x - n))) + (Math.min(...s) < 2 ? 100 : 0);
    const fler = jamnt(antal, Math.ceil(antal / n)), farre = jamnt(antal, Math.max(1, Math.floor(antal / n)));
    return fel(farre) < fel(fler) ? farre : fler;
  }

  /* ---------- Vad kostar en grupp? ---------- */
  const LIKA = [0, 16, 12, 8, 12, 16];         // blandat: priset när två i gruppen har samma siffra. Dyrast för 1:or och 5:or
  const MEDEL = 5;                             // blandat: priset när gruppens medelvärde avviker från klassens
  const OLIKA = 4;                             // liknande: priset när siffrorna skiljer sig åt
  const FORUT = 3;                             // priset när två var i samma grupp en tidigare dag

  /* val: { storlekar, niva: 'blandat' | 'lika' | 'slump', siffra: { id: 1-5 }, par: { 'id|id': pris }, forut: Set('id|id') }
     par är reglerna: ett högt pris för två som inte ska vara ihop, ett negativt för två som gärna är ihop. */
  const parNamn = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function prislista(idn, val) {               // räknar ut priset för varje par en enda gång
    const s = idn.map(id => val.siffra[id] || 0), med = s.filter(Boolean), snitt = med.reduce((a, b) => a + b, 0) / (med.length || 1);
    const par = idn.map((a, i) => idn.map((b, j) => {
      const namn = parNamn(a, b); let p = (val.par[namn] || 0) + (val.forut.has(namn) ? FORUT : 0);
      if (s[i] && s[j] && val.niva === 'blandat' && s[i] === s[j]) p += LIKA[s[i]];
      if (s[i] && s[j] && val.niva === 'lika') p += OLIKA * (s[i] - s[j]) ** 2;
      return p;
    }));
    return grupp => {
      let p = 0, summa = 0, antal = 0;
      for (let i = 0; i < grupp.length; i++) {
        for (let j = i + 1; j < grupp.length; j++) p += par[grupp[i]][grupp[j]];
        if (s[grupp[i]]) { summa += s[grupp[i]]; antal++; }
      }
      if (val.niva === 'blandat' && antal) p += MEDEL * antal * (summa / antal - snitt) ** 2;
      return p;
    };
  }

  /* ---------- Slumpa ---------- */
  function blanda(lista) { for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; } return lista; }

  function forsok(antal, storlek, pris) {      // en slumpad indelning som sedan förbättras med byten
    const kvar = blanda([...Array(antal).keys()]), g = storlek.map(n => kvar.splice(0, n)), p = g.map(pris);
    for (let bytt = true; bytt;) {
      bytt = false;
      for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) for (let i = 0; i < g[a].length; i++) for (let j = 0; j < g[b].length; j++) {
        [g[a][i], g[b][j]] = [g[b][j], g[a][i]];
        const pa = pris(g[a]), pb = pris(g[b]);
        if (pa + pb < p[a] + p[b] - 1e-9) { p[a] = pa; p[b] = pb; bytt = true; }
        else [g[a][i], g[b][j]] = [g[b][j], g[a][i]];          // inte bättre: byt tillbaka
      }
    }
    return { g, pris: p.reduce((x, y) => x + y, 0) };
  }

  function slumpa(idn, val) {
    if (!idn.length) return [];
    const pris = prislista(idn, val); let bast = null;
    for (let i = 0; i < 12; i++) { const f = forsok(idn.length, val.storlekar, pris); if (!bast || f.pris < bast.pris - 1e-9) bast = f; }
    // Ordningen slumpas, så att varken gruppens nummer eller platsen i gruppen säger något om nivån
    return blanda(bast.g.map(grupp => blanda(grupp.map(i => idn[i]))));
  }
  return { storlekar, slumpa, parNamn };
})();
