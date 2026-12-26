/* Musiken medan tiden går. Egna låtar som räknas fram ton för ton, precis som signalerna i ljud.js.
   Bonusbana: 16 takter som börjar om. Varje rad är en takt med åtta åttondelar, punkt är paus.
   Blockvärld: glest piano med mycket rymd. Varje ackord har några korta fraser, och slumpen väljer vilken.
   Lugn: ackorden går runt, men tonerna slumpas så att den aldrig låter exakt likadant. */
const BONUS = {
  slag: 60 / 126 / 2,                              // en åttondel i sekunder
  melodi: `
    g4 . c5 . e5 . d5 c5
    . g4 . c5 e5 . g5 .
    a5 . g5 f5 . a4 . c5
    g5 . e5 . c5 . . .
    g4 . c5 . e5 . d5 c5
    . a4 . c5 e5 . a5 .
    a5 g5 f5 . g5 f5 d5 .
    c5 . . c5 . c5 . .
    c5 f5 . a5 . f5 c5 .
    c5 e5 . g5 . e5 c5 .
    c5 f5 . a5 . c6 a5 .
    g5 . e5 . c5 . g4 .
    a5 . a5 g5 f5 . c5 .
    g5 . g5 f5 e5 . c5 .
    d5 . f#5 . a5 . f#5 d5
    g5 . d5 . b4 . g4 .`.trim().split(/\s+/),
  ackord: 'C C F C C Am G C F C F C F C D G'.split(' ')
};
const LUGN = { slag: 60 / 66 / 2, ackord: 'C Am F G C Em F G'.split(' ') };
const BLOCK = {
  slag: 60 / 58 / 2,
  delar: [                                         // bas, ackord och fraser (åtta åttondelar)
    { bas: 'd2', ackord: 'a3 c#4 f#4', fraser: ['f#5 . . e5 . . a4 .', '. . a5 . f#5 . . .', 'd5 . e5 . . . a5 .'] },
    { bas: 'g2', ackord: 'b3 d4 f#4', fraser: ['. . d5 . . b4 . .', 'b5 . . a5 . . f#5 .', '. . . . . . . .'] },
    { bas: 'b2', ackord: 'a3 d4 f#4', fraser: ['f#5 . . . d5 . . .', '. e5 . f#5 . . . .', '. . . . . . . .'] },
    { bas: 'a2', ackord: 'b3 e4 a4', fraser: ['e5 . . c#5 . . b4 .', '. . e5 . a5 . . .', 'c#5 . . . . . e5 .'] },
    { bas: 'g2', ackord: 'a3 b3 d4', fraser: ['. . b4 . d5 . . .', 'a5 . . f#5 . . d5 .', '. . . . . . . .'] },
    { bas: 'e2', ackord: 'b3 d4 g4', fraser: ['g5 . . f#5 . . d5 .', '. . . . e5 . . .', 'b4 . d5 . . . . .'] }
  ]
};
/* Grundton och de tre tonerna i ackordet, som MIDI-nummer */
const ACKORD = { C: [48, 60, 64, 67], Am: [45, 60, 64, 69], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Em: [40, 59, 64, 67], D: [38, 60, 62, 66] };
const NOTER = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midi = n => 12 * (+n.at(-1) + 1) + NOTER[n[0]] + (n[1] === '#' ? 1 : 0);

const Musik = {
  LATAR: { av: 'Av', bonus: 'Bonusbana', block: 'Blockvärld', lugn: 'Lugn' },
  nu: null,

  /* Anropas flera gånger i sekunden och lägger ut toner en dryg sekund framåt. fort > 1 spelar snabbare. */
  fyll(ctx, lat, fort = 1) {
    if (this.nu && (this.nu.lat !== lat || this.nu.ctx !== ctx)) this.stopp();
    if (!this.nu) {
      const ut = ctx.createGain();
      ut.gain.value = this.NIVA; ut.connect(ctx.destination);
      this.nu = { ctx, lat, ut, steg: 0, nasta: ctx.currentTime + .1 };
    }
    const m = this.nu, slag = { bonus: BONUS, block: BLOCK, lugn: LUGN }[lat].slag / fort;
    if (m.nasta < ctx.currentTime) m.nasta = ctx.currentTime + .05;      // datorn har sovit
    while (m.nasta < ctx.currentTime + 1.3) {
      this[lat](ctx, m.ut, m.steg++, m.nasta, slag);
      m.nasta += slag;
    }
  },
  stopp() {
    if (!this.nu) return;
    const { ctx, ut } = this.nu; this.nu = null;
    ut.gain.setTargetAtTime(0, ctx.currentTime, .08);
    setTimeout(() => ut.disconnect(), 600);
  },
  NIVA: .42,
  /* Sänker musiken en stund så att signalen hörs */
  damp() {
    if (!this.nu) return;
    const { ctx, ut } = this.nu, t = ctx.currentTime;
    ut.gain.setTargetAtTime(this.NIVA * .15, t, .04); ut.gain.setTargetAtTime(this.NIVA, t + 1.2, .3);
  },

  /* ---------- Instrumenten ---------- */
  ton(ctx, ut, t, hojd, styrka, dor, form = 'sine', overton = 0) {
    const hz = 440 * 2 ** ((hojd - 69) / 12);
    [[form, hz, styrka, dor], ...(overton ? [['sine', hz * overton, styrka * .25, dor * .25]] : [])].forEach(([f, h, s, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = f; o.frequency.value = h; o.connect(g); g.connect(ut);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + d);
      o.start(t); o.stop(t + d + .02);
    });
  },
  trumma(ctx, ut, t, hz, styrka) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(hz * 1.6, t); o.frequency.exponentialRampToValueAtTime(hz, t + .05);
    o.connect(g); g.connect(ut);
    g.gain.setValueAtTime(styrka, t); g.gain.exponentialRampToValueAtTime(.0005, t + .16);
    o.start(t); o.stop(t + .18);
  },
  skaka(ctx, ut, t, styrka) {
    if (this.brus?.sampleRate !== ctx.sampleRate) {
      this.brus = ctx.createBuffer(1, ctx.sampleRate * .06, ctx.sampleRate);
      const d = this.brus.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.brus; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = styrka;
    s.connect(f); f.connect(g); g.connect(ut); s.start(t);
  },

  /* ---------- Låtarna: en åttondel i taget ---------- */
  bonus(ctx, ut, steg, t, slag) {
    const i = steg % BONUS.melodi.length, plats = i % 8, not = BONUS.melodi[i];
    const [bas, ...ackord] = ACKORD[BONUS.ackord[Math.floor(i / 8)]];
    if (plats % 2) t += slag * .22;                                       // gungar lite
    if (not !== '.') this.ton(ctx, ut, t, midi(not), .34, .42, 'sine', 4);  // marimba
    if ([0, 3, 4, 6].includes(plats)) this.ton(ctx, ut, t, bas + (plats === 4 ? 7 : 0), .42, .3, 'triangle');
    if (plats % 4 === 2 || plats === 5) ackord.forEach(h => this.ton(ctx, ut, t, h, .07, .14, 'triangle'));
    if ([0, 3].includes(plats)) this.trumma(ctx, ut, t, 170, .3);
    if ([2, 5, 6].includes(plats)) this.trumma(ctx, ut, t, 290, .22);
    if (plats === 7) this.trumma(ctx, ut, t, 360, .16);
    this.skaka(ctx, ut, t, plats % 2 ? .16 : .08);
  },
  /* Ett dovt piano: grundtonen klingar länge, övertonerna dör snabbt */
  piano(ctx, ut, t, hojd, styrka, dor) {
    this.ton(ctx, ut, t, hojd, styrka, dor);
    this.ton(ctx, ut, t, hojd + 12, styrka * .28, dor * .45);
    this.ton(ctx, ut, t, hojd + 19, styrka * .1, dor * .25);
  },
  /* En stor sal: brus som tonar ut under tre sekunder. Hör till låten och skapas en gång per start. */
  sal(ctx, ut) {
    if (ut.sal) return ut.sal;
    const n = ctx.sampleRate * 3, b = ctx.createBuffer(2, n, ctx.sampleRate), c = ctx.createConvolver(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    for (let kanal = 0; kanal < 2; kanal++) { const d = b.getChannelData(kanal); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    ut.sal = ctx.createGain(); c.buffer = b; f.frequency.value = 2200; g.gain.value = .55;
    ut.sal.connect(ut); ut.sal.connect(f); f.connect(c); c.connect(g); g.connect(ut);
    return ut.sal;
  },
  block(ctx, ut, steg, t, slag) {
    const plats = steg % 16, del = BLOCK.delar[Math.floor(steg / 16) % BLOCK.delar.length], rum = this.sal(ctx, ut);
    if (plats === 0) this.piano(ctx, rum, t, midi(del.bas) + 12, .3, slag * 14);
    if (plats === 2) del.ackord.split(' ').forEach((n, i) => this.piano(ctx, rum, t + i * slag * .5, midi(n), .13, slag * 11));
    if (plats % 8 === 0) this.fras = del.fraser[Math.floor(Math.random() * del.fraser.length)].split(' ');
    const not = this.fras?.[plats % 8] || '.';
    if (not !== '.') this.piano(ctx, rum, t + Math.random() * .03, midi(not), .2 + Math.random() * .06, 3.5);
  },
  lugn(ctx, ut, steg, t, slag) {
    const plats = steg % 8, [bas, ...ackord] = ACKORD[LUGN.ackord[Math.floor(steg / 8) % LUGN.ackord.length]];
    if (plats === 0) {
      this.ton(ctx, ut, t, bas, .4, slag * 9, 'triangle');
      ackord.forEach((h, i) => this.ton(ctx, ut, t + i * .04, h, .13, slag * 8));
    }
    if (plats === 4) this.ton(ctx, ut, t, bas + 12, .12, slag * 4);
    if (Math.random() < (plats % 2 ? .22 : .5)) this.ton(ctx, ut, t, ackord[Math.floor(Math.random() * 3)] + (Math.random() < .35 ? 24 : 12), .15, 1.8, 'sine', 3);
  }
};
