/* Klockan: räknar tiden men vet inget om sidan.
   langd   delarnas längd i millisekunder
   i       vilken del som pågår (0 är den första)
   kvar    tid kvar av delen när klockan står still
   slut    klockslaget då delen tar slut, eller null när klockan står still
   Tiden räknas mot datorns klocka, så den går rätt även om webbläsaren pausar sidan. */
const MINUT = 60000, HOGST_MIN = 120;

/* '7' är sju minuter, '7:30' och '7.30' är sju och en halv, '7,5' likaså. Svarar null om det inte är en tid. */
function tolkaTid(text) {
  const m = text.trim().match(/^(\d{0,3})(?:[:.](\d{1,2})|,(\d+))?$/);
  if (!m || !m[0]) return null;
  const minuter = +m[1] + (m[2] ? +m[2] / 60 : 0) + (m[3] ? +('0.' + m[3]) : 0);
  return minuter > 0 && minuter <= HOGST_MIN && !(m[2] > 59) ? Math.round(minuter * 60) / 60 : null;
}
/* 7 blir '7' och 7,5 blir '7:30' */
function skrivTid(minuter) {
  const s = Math.round(minuter * 60);
  return s % 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : String(s / 60);
}

const Klocka = {
  ny: minuter => ({ langd: minuter.map(m => m * MINUT), i: 0, kvar: minuter[0] * MINUT, slut: null, borjat: false }),

  kvar: (k, nu) => k.slut === null ? k.kvar : Math.max(0, k.slut - nu),
  sista: k => k.i === k.langd.length - 1,
  klar: k => k.slut === null && k.kvar === 0 && Klocka.sista(k),
  vantar: k => k.slut === null && k.kvar === 0 && !Klocka.sista(k),      // delen är slut och nästa väntar på ett tryck

  start(k, nu) { k.slut = nu + k.kvar; k.borjat = true; },
  paus(k, nu) { k.kvar = Klocka.kvar(k, nu); k.slut = null; },

  nasta(k, nu) {
    if (Klocka.sista(k)) return;
    k.i++; k.kvar = k.langd[k.i]; k.borjat = true;
    if (k.slut !== null) k.slut = nu + k.kvar;
  },

  /* Ställer om delen som väntar till en ny tid */
  stall(k, minuter) { k.langd[k.i] = k.kvar = minuter * MINUT; },

  /* Lägger till eller tar bort minuter i delen som pågår. Efter slutet startar en ny minut. */
  andra(k, minuter, nu) {
    const kvar = Klocka.kvar(k, nu) + minuter * MINUT, stod = k.slut === null && k.kvar === 0;
    if (kvar <= 0) return;
    k.langd[k.i] = Math.max(kvar, k.langd[k.i] + minuter * MINUT);
    k.kvar = kvar;
    if (k.slut !== null || stod) k.slut = nu + kvar;
  },

  /* Anropas flera gånger i sekunden. Svarar 'byte' när en del är slut och 'slut' när allt är klart.
     Med vanta stannar klockan mellan delarna tills någon trycker. */
  takt(k, nu, vanta = false) {
    let hande = null;
    while (k.slut !== null && nu >= k.slut) {
      if (Klocka.sista(k)) { k.kvar = 0; k.slut = null; return 'slut'; }
      if (vanta) { k.kvar = 0; k.slut = null; return 'byte'; }
      k.i++; k.kvar = k.langd[k.i]; k.slut += k.kvar;
      hande = 'byte';
    }
    return hande;
  }
};
