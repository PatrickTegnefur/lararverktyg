/* Klockan: räknar tiden men vet inget om sidan.
   langd   delarnas längd i millisekunder
   i       vilken del som pågår (0 är den första)
   kvar    tid kvar av delen när klockan står still
   slut    klockslaget då delen tar slut, eller null när klockan står still
   Tiden räknas mot datorns klocka, så den går rätt även om webbläsaren pausar sidan. */
const MINUT = 60000;

const Klocka = {
  ny: minuter => ({ langd: minuter.map(m => m * MINUT), i: 0, kvar: minuter[0] * MINUT, slut: null, borjat: false }),

  kvar: (k, nu) => k.slut === null ? k.kvar : Math.max(0, k.slut - nu),
  sista: k => k.i === k.langd.length - 1,
  klar: k => k.slut === null && k.kvar === 0,

  start(k, nu) { k.slut = nu + k.kvar; k.borjat = true; },
  paus(k, nu) { k.kvar = Klocka.kvar(k, nu); k.slut = null; },

  nasta(k, nu) {
    if (Klocka.sista(k)) return;
    k.i++; k.kvar = k.langd[k.i]; k.borjat = true;
    if (k.slut !== null) k.slut = nu + k.kvar;
  },

  /* Lägger till eller tar bort minuter i delen som pågår. Efter slutet startar en ny minut. */
  andra(k, minuter, nu) {
    const kvar = Klocka.kvar(k, nu) + minuter * MINUT, klar = Klocka.klar(k);
    if (kvar <= 0) return;
    k.langd[k.i] = Math.max(kvar, k.langd[k.i] + minuter * MINUT);
    k.kvar = kvar;
    if (k.slut !== null || klar) k.slut = nu + kvar;
  },

  /* Anropas flera gånger i sekunden. Svarar 'byte' när en ny del börjar och 'slut' när allt är klart. */
  takt(k, nu) {
    let hande = null;
    while (k.slut !== null && nu >= k.slut) {
      if (Klocka.sista(k)) { k.kvar = 0; k.slut = null; return 'slut'; }
      k.i++; k.kvar = k.langd[k.i]; k.slut += k.kvar;
      hande = 'byte';
    }
    return hande;
  }
};
