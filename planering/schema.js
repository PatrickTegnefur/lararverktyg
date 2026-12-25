/* Räknar ut när lärandemålen ska återkomma. Filen vet inget om sidan, bara om mål, plan och veckor.

   Mål:   { id, ak, omrade, namn, takt, bygger: [mål-id], steg: [{ id, text, ex }] }
          takt: 0.6 = återkommer oftare, 1 = normalt, 1.5 = mer sällan. ex: exempel åtskilda med semikolon.
   Plan:  { id, namn, ak, fran, till, helklass, halvklass, start, laxa, mellanrum, lov, lektion, niva, hoppa, halvval, poster }
          niva: { mål-id: { steg, vecka } }, steget som klassen har nått enligt läraren, från och med den veckan.
          Veckor skrivs som måndagens datum, "2027-01-11".
   Post:  { id, typ, mal, steg, vecka, lekt, fast, skal, nr }
          typ: 'nytt', 'ater' (framplockning) eller 'laxa'. lekt: 0, 1, 2 ... eller 'l' för läxan.
          fast: läraren har själv lagt posten här, så den flyttas aldrig av beräkningen. */
const Schema = (() => {
  /* ---------- Veckor ---------- */
  const DAG = 864e5, datum = v => new Date(v + 'T00:00:00Z'), text = d => d.toISOString().slice(0, 10);
  const mandag = v => { const d = datum(v); return text(new Date(d - ((d.getUTCDay() + 6) % 7) * DAG)); };
  const plus = (vecka, antal) => text(new Date(+datum(vecka) + antal * 7 * DAG));
  function nummer(vecka) {                     // veckonummer enligt svensk kalender: veckans torsdag avgör året
    const tors = new Date(+datum(vecka) + 3 * DAG), jan1 = Date.UTC(tors.getUTCFullYear(), 0, 1);
    return Math.floor((tors - jan1) / DAG / 7) + 1;
  }
  function allaVeckor(plan) {
    const ut = []; for (let v = mandag(plan.fran); v <= plan.till && ut.length < 60; v = plus(v, 1)) ut.push(v);
    return ut;
  }
  const skolveckor = plan => allaVeckor(plan).filter(v => !plan.lov[v]);

  /* ---------- Hjälp ---------- */
  const lektionstyp = (plan, vecka, lekt) => plan.lektion[`${vecka}|${lekt}`]?.typ || '';
  const galler = (plan, p) => p.lekt === 'l' || (p.lekt < plan.helklass && !lektionstyp(plan, p.vecka, p.lekt));   // prov och inställda lektioner räknas inte
  const stegNr = (mal, stegId) => { const i = mal.steg.findIndex(s => s.id === stegId); return i < 0 ? mal.steg.length - 1 : i; };
  const vila = (plan, mal, n) => Math.max(1, Math.round(plan.mellanrum[Math.min(n, plan.mellanrum.length - 1)] * (mal.takt || 1)));
  /* Nivån trappas upp: första återkomsten ligger lägre, från den tredje ligger den på det steg klassen har nått */
  const valjSteg = (natt, n) => Math.min(natt, Math.max(0, Math.ceil((natt + 1) * (n + 1) / 3) - 1));

  /* Går igenom läsåret vecka för vecka och minns när varje mål senast var uppe.
     Från och med veckan "oppen" läggs nya återkomster ut. Tidigare veckor lämnas som de är. */
  function kor(malen, plan, oppen) {
    const veckor = skolveckor(plan), med = new Map(malen.map(m => [m.id, m])), lage = new Map(), oversikt = {};
    const behall = plan.poster.filter(p => med.has(p.mal) && (p.fast || p.vecka < oppen)), poster = [...behall];
    const nyttForst = {};                      // målets första vecka som nytt
    behall.filter(p => p.typ === 'nytt' && galler(plan, p)).forEach(p => { if (!nyttForst[p.mal] || p.vecka < nyttForst[p.mal]) nyttForst[p.mal] = p.vecka; });

    const satta = new Set();
    veckor.forEach((vecka, nu) => {
      /* Nivån som läraren har satt gäller från sin vecka. Nya mål sprids ut, ett per vecka, så att de inte kommer på en gång. */
      malen.filter(m => plan.niva[m.id] && plan.niva[m.id].vecka <= vecka && !satta.has(m.id)).forEach((m, i) => {
        satta.add(m.id); const natt = stegNr(m, plan.niva[m.id].steg), l = lage.get(m.id);
        if (l) l.natt = natt; else lage.set(m.id, { natt, sist: nu + (i % 8) - vila(plan, m, 2), sedd: i - 100, n: 2, antal: i, tidigare: true });
      });
      const iVeckan = typ => poster.filter(p => p.vecka === vecka && p.typ === typ && galler(plan, p));
      const nya = new Set(iVeckan('nytt').map(p => p.mal)), uppe = new Set([...nya, ...iVeckan('ater').map(p => p.mal)]);
      const hoppar = id => plan.hoppa.some(h => h.mal === id && h.vecka === vecka) || plan.poster.some(p => p.mal === id && p.fran && p.fran <= vecka && p.vecka > vecka);
      const lagg = (typ, m, lekt, skal) => {
        const l = lage.get(m.id); uppe.add(m.id);
        poster.push({ id: `${typ}-${vecka}-${m.id}`, typ, mal: m.id, steg: m.steg[valjSteg(l.natt, l.n)]?.id || '', vecka, lekt, skal, nr: l.antal });
      };

      if (vecka >= oppen) {
        const lektioner = [...Array(plan.helklass).keys()].filter(i => !lektionstyp(plan, vecka, i)).map(i => ({ i, antal: iVeckan('ater').filter(p => p.lekt === i).length }));
        /* Det som en kommande lektion bygger på plockas fram veckan innan */
        const behovs = new Map();
        malen.forEach(m => { if (nyttForst[m.id] === veckor[nu + 1] || (nyttForst[m.id] === vecka && vecka === veckor.find(v => v >= oppen))) (m.bygger || []).forEach(id => behovs.has(id) || behovs.set(id, m)); });
        const kandidater = malen.map(m => {
          const l = lage.get(m.id); if (!l || uppe.has(m.id) || hoppar(m.id)) return null;
          const vilat = nu - l.sist, kvot = vilat / vila(plan, m, l.n), grund = behovs.get(m.id);
          if (grund && (vilat > 1 || l.tidigare)) return { m, vikt: 1000 + kvot, skal: `Behövs till: ${grund.namn}` };
          return kvot >= 1 ? { m, vikt: kvot, skal: l.tidigare ? 'Från tidigare' : vilat === 1 ? 'Nytt förra veckan' : `Har vilat ${vilat} veckor` } : null;
        }).filter(Boolean).sort((a, b) => b.vikt - a.vikt);
        kandidater.forEach(k => {
          const plats = lektioner.filter(x => x.antal < plan.start).sort((a, b) => a.antal - b.antal || a.i - b.i)[0];
          if (plats) { plats.antal++; lagg('ater', k.m, plats.i, k.skal); }
        });
        /* Läxan tar de mål som har legat längst */
        const redan = new Set(poster.filter(p => p.vecka === vecka && p.typ === 'laxa').map(p => p.mal));
        malen.filter(m => lage.has(m.id) && !uppe.has(m.id) && !redan.has(m.id) && !hoppar(m.id) && nu - lage.get(m.id).sedd >= 2)
          .sort((a, b) => lage.get(a.id).sedd - lage.get(b.id).sedd).slice(0, Math.max(0, plan.laxa - redan.size))
          .forEach(m => lagg('laxa', m, 'l', lage.get(m.id).sedd < 0 ? 'Från tidigare' : `Senast uppe för ${nu - lage.get(m.id).sedd} veckor sedan`));
      }

      /* Uppdatera minnet inför nästa vecka */
      poster.filter(p => p.vecka === vecka && galler(plan, p)).forEach(p => {
        const m = med.get(p.mal), l = lage.get(p.mal) || { natt: -1, sist: nu, sedd: nu, n: 0, antal: 0 };
        l.sedd = nu; l.antal++;
        if (p.typ === 'nytt') { l.natt = Math.max(l.natt, stegNr(m, p.steg)); l.sist = nu; l.n = 0; l.tidigare = false; }
        if (p.typ === 'ater') { l.sist = nu; l.n++; l.tidigare = false; }
        if (l.natt < 0) l.natt = stegNr(m, p.steg);
        lage.set(p.mal, l);
      });
      plan.hoppa.filter(h => h.vecka === vecka && lage.has(h.mal)).forEach(h => lage.get(h.mal).sist = nu);
      oversikt[vecka] = Object.fromEntries([...lage].map(([id, l]) => [id, { natt: l.natt, sedd: l.sedd, nu }]));
    });
    return { poster, oversikt };
  }

  /* Lägger om framtiden. Innevarande vecka ändras inte om planen redan är igång. */
  function rakna(malen, plan, idag) {
    const denna = mandag(idag), oppen = plan.raknad ? plus(denna, 1) : denna;
    return { ...plan, raknad: plan.raknad || denna >= mandag(plan.fran), poster: kor(malen, plan, oppen < plan.fran ? mandag(plan.fran) : oppen).poster };
  }
  const oversikt = (malen, plan) => kor(malen, plan, '9999').oversikt;

  /* Halvklassen: samma mål på två nivåer, helst det som är nytt just nu */
  function halvklass(malen, plan, vecka, over) {
    const sista = typ => plan.poster.filter(p => p.typ === typ && p.vecka <= vecka && galler(plan, p)).sort((a, b) => b.vecka.localeCompare(a.vecka) || b.lekt - a.lekt)[0]?.mal;
    const m = malen.find(x => x.id === plan.halvval[vecka]) || malen.find(x => x.id === sista('nytt')) || malen.find(x => x.id === sista('ater'));
    if (!m || !m.steg.length) return m ? { mal: m } : null;
    const natt = over[vecka]?.[m.id]?.natt ?? 0;
    return { mal: m, grund: m.steg[Math.max(0, natt - 1)], fordjupad: m.steg[Math.min(m.steg.length - 1, natt + 1)] };
  }

  return { mandag, plus, nummer, allaVeckor, skolveckor, rakna, oversikt, halvklass, lektionstyp, stegNr };
})();
if (typeof module !== 'undefined') module.exports = Schema;
