/* Musiken medan tiden går. Egna låtar som räknas fram ton för ton, precis som signalerna i ljud.js.
   Bonusbana: 16 takter som börjar om. Varje rad är en takt med åtta åttondelar, punkt är paus.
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
/* Grundton och de tre tonerna i ackordet, som MIDI-nummer */
const ACKORD = { C: [48, 60, 64, 67], Am: [45, 60, 64, 69], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Em: [40, 59, 64, 67], D: [38, 60, 62, 66] };
const NOTER = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midi = n => 12 * (+n.at(-1) + 1) + NOTER[n[0]] + (n[1] === '#' ? 1 : 0);

const Musik = {
  LATAR: { av: 'Av', bonus: 'Bonusbana', lugn: 'Lugn' },
  nu: null,

  /* Anropas flera gånger i sekunden och lägger ut toner en dryg sekund framåt. fort > 1 spelar snabbare. */
  fyll(ctx, lat, fort = 1) {
    if (this.nu && (this.nu.lat !== lat || this.nu.ctx !== ctx)) this.stopp();
    if (!this.nu) {
      const ut = ctx.createGain();
      ut.gain.value = this.NIVA; ut.connect(ctx.destination);
      this.nu = { ctx, lat, ut, steg: 0, nasta: ctx.currentTime + .1 };
    }
    const m = this.nu, slag = (lat === 'bonus' ? BONUS : LUGN).slag / fort;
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
