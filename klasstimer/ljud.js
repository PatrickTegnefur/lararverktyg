/* Ljuden är egna små melodier som räknas fram i webbläsaren. Inga ljudfiler och ingen annans musik.
   En ton är [start, tonhöjd, längd] med tiden i slag. Tonhöjd 60 är ettstrukna C, 72 är C en oktav upp. */
const LJUD = {
  niva: { namn: 'Nivå upp', slag: .115, stamma: 'spel',
    byte: [[0, 67, 1], [1, 72, 1], [2, 76, 1], [3, 79, 3]],
    slut: [[0, 60, 1], [1, 64, 1], [2, 67, 1], [3, 72, 1], [4, 65, 1], [5, 69, 1], [6, 72, 1], [7, 77, 1], [8, 67, 1], [9, 71, 1], [10, 74, 1], [11, 79, 2],
      [13.5, 79, 1], [15, 84, 6], [15, 76, 6], [15, 79, 6]],
    bas: [[0, 48, 3.5], [4, 53, 3.5], [8, 55, 4.5], [15, 48, 6]] },
  mynt: { namn: 'Skattkista', slag: .1, stamma: 'spel',
    byte: [[0, 74, 1], [1, 81, 4]],
    slut: [[0, 62, 1.5], [2, 66, 1.5], [4, 69, 1.5], [6, 74, 3], [10, 71, 1.5], [12, 74, 1.5], [14, 78, 3], [18, 76, 1.5], [20, 73, 1.5], [22, 74, 7], [22, 78, 7], [24, 81, 1], [25, 86, 5]],
    bas: [[0, 50, 5], [6, 50, 3], [10, 55, 7], [18, 57, 3.5], [22, 50, 7]] },
  dosa: { namn: 'Speldosa', slag: .19, stamma: 'dosa',
    byte: [[0, 79, 2], [1, 84, 2], [2, 88, 4]],
    slut: [[0, 76, 2], [1, 79, 2], [2, 84, 3], [4, 83, 2], [5, 79, 3], [7, 81, 2], [8, 77, 2], [9, 81, 3], [11, 79, 2], [12, 74, 2], [13, 77, 2], [14, 76, 6], [14.5, 79, 6], [15, 84, 7]],
    bas: [[0, 60, 4], [4, 64, 3], [7, 65, 4], [11, 67, 3], [14, 60, 7]] },
  mjuk: { namn: 'Mjuk', slag: .35, stamma: 'dosa',
    byte: [[0, 72, 2], [1, 76, 3]],
    slut: [[0, 67, 2], [1, 72, 2], [2, 76, 4], [5, 67, 2], [6, 72, 2], [7, 76, 5]], bas: [] }
};
/* Klang: övertoner [vågform, gånger grundtonen, styrka], hur snabbt tonen dör ut och filter som tar bort det vassa */
const STAMMOR = {
  spel: { toner: [['square', 1, .16], ['square', 1.004, .08]], klinga: .12, filter: 3200 },
  dosa: { toner: [['sine', 1, .34], ['sine', 3, .07], ['sine', 5.4, .025]], klinga: .9, filter: 9000 },
  bas: { toner: [['triangle', 1, .3]], klinga: .1, filter: 1500 }
};

function spelaMelodi(ctx, id, vad) {
  const l = LJUD[id] || LJUD.niva, ut = ctx.createGain(), eko = ctx.createDelay(), ekoniva = ctx.createGain();
  const nu = ctx.currentTime + .05;
  ut.gain.value = .75; eko.delayTime.value = l.slag * 2; ekoniva.gain.value = .18;
  ut.connect(ctx.destination); ut.connect(eko); eko.connect(ekoniva); ekoniva.connect(ctx.destination);
  const ton = (stamma, [start, hojd, langd]) => {
    const s = STAMMOR[stamma], t = nu + start * l.slag, slut = t + langd * l.slag, hz = 440 * 2 ** ((hojd - 69) / 12);
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.frequency.value = s.filter; f.connect(g); g.connect(ut);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .008);
    g.gain.setTargetAtTime(stamma === 'dosa' ? .0 : .55, t + .01, stamma === 'dosa' ? .35 : .1);
    g.gain.setTargetAtTime(0, slut, s.klinga / 3);
    for (const [form, ganger, styrka] of s.toner) {
      const o = ctx.createOscillator(), n = ctx.createGain();
      o.type = form; o.frequency.value = hz * ganger; n.gain.value = styrka;
      o.connect(n); n.connect(f); o.start(t); o.stop(slut + s.klinga * 2);
    }
  };
  l[vad].forEach(n => ton(l.stamma, n));
  if (vad === 'slut') l.bas.forEach(n => ton(l.stamma === 'dosa' ? 'dosa' : 'bas', n));
  return ut;                                       // stängs ut.gain av tystnar melodin
}
