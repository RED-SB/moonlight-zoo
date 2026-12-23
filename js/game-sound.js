// All sound is made here with WebAudio: a slow music box for each area, small effects and animal voices. Nothing plays before the first tap.
window.Sound = (() => {
  let ctx, out, music, fx, timer, tune = 'zoo', step = 0, next = 0;
  const HZ = m => 440 * 2 ** ((m - 69) / 12);
  function start() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      try { ctx = new C(); } catch { return; }
      out = ctx.createGain(); music = ctx.createGain(); fx = ctx.createGain();
      out.gain.value = Site.muted ? 0 : .8; music.gain.value = .5; fx.gain.value = 1;
      const soft = ctx.createDynamicsCompressor();
      music.connect(out); fx.connect(out); out.connect(soft); soft.connect(ctx.destination);
      next = ctx.currentTime + .3;
      timer = setInterval(play, 150);
    }
    wake();
  }
  const wake = () => { if (ctx) (document.hidden || Site.muted ? ctx.suspend() : ctx.resume()).catch(() => {}); };
  document.addEventListener('visibilitychange', wake);
  Site.onChange(() => { if (ctx) { out.gain.value = Site.muted ? 0 : .8; wake(); } });
  const on = () => ctx && !Site.muted && ctx.state !== 'closed';

  function tone(f, { at = 0, len = .3, type = 'sine', vol = .2, to, attack = .008, bus = fx, abs } = {}) {
    if (!on()) return;
    const t = abs || ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .05);
  }
  function hiss({ at = 0, len = .15, f = 1800, to, q = 1, vol = .15 } = {}) {
    if (!on()) return;
    const n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
    const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = b; flt.type = 'bandpass'; flt.Q.value = q; flt.frequency.setValueAtTime(f, t); if (to) flt.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.value = vol; s.connect(flt); flt.connect(g); g.connect(fx); s.start(t);
  }

  // music: chords (root notes) and a wandering tune, two bars to a chord, in steps of an eighth note
  const TUNES = {
    zoo:        { beat: .36, chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], tune: [76, 0, 79, 0, 84, 0, 79, 0, 76, 0, 72, 0, 74, 0, 0, 0, 77, 0, 76, 0, 72, 0, 69, 0, 71, 0, 74, 0, 79, 0, 0, 0] },
    savanna:    { beat: .32, chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], tune: [76, 0, 0, 74, 72, 0, 76, 0, 77, 0, 0, 76, 72, 0, 0, 0, 79, 0, 0, 76, 74, 0, 72, 0, 74, 0, 71, 0, 67, 0, 0, 0] },
    ice:        { beat: .3,  chords: [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], tune: [90, 0, 86, 0, 81, 0, 86, 0, 88, 0, 0, 0, 83, 0, 0, 0, 86, 0, 83, 0, 79, 0, 83, 0, 85, 0, 81, 0, 0, 0, 0, 0] },
    rainforest: { beat: .28, chords: [[55, 58, 62], [51, 55, 58], [58, 62, 65], [53, 57, 60]], tune: [74, 0, 79, 77, 0, 74, 0, 0, 75, 0, 74, 70, 0, 67, 0, 0, 74, 0, 77, 82, 0, 77, 0, 0, 72, 0, 69, 72, 0, 77, 0, 0] },
    lake:       { beat: .42, chords: [[53, 57, 60], [50, 53, 57], [58, 62, 65], [60, 64, 67]], tune: [81, 0, 0, 0, 79, 0, 77, 0, 74, 0, 0, 0, 77, 0, 0, 0, 82, 0, 0, 0, 81, 0, 77, 0, 79, 0, 0, 0, 0, 0, 0, 0] },
  };
  function play() {
    if (!ctx || ctx.state !== 'running') return;
    if (next < ctx.currentTime - .5) next = ctx.currentTime + .1;
    const T = TUNES[tune] || TUNES.zoo;
    while (next < ctx.currentTime + .5) {
      const s = step % 32, c = T.chords[s >> 3], n = T.tune[s], rest = Math.floor(step / 32) % 3 === 2;
      if (s % 8 === 0) c.forEach(m => tone(HZ(m - 12), { abs: next, len: T.beat * 8.4, vol: .06, type: 'triangle', attack: .5, bus: music }));
      if (s % 2 === 0) tone(HZ(c[(s >> 1) % 3]), { abs: next, len: .7, vol: .05, bus: music });
      if (n && !(rest && s % 4)) { tone(HZ(n), { abs: next, len: 1.3, vol: .13, bus: music }); tone(HZ(n + 12), { abs: next, len: .5, vol: .03, bus: music }); }
      next += T.beat; step++;
    }
  }

  const run = (notes, gap, o = {}) => notes.forEach((n, i) => tone(HZ(n), { at: i * gap, len: .5, vol: .16, ...o }));
  const VOICE = {
    owl: () => { tone(420, { len: .22, to: 380, vol: .18 }); tone(400, { at: .28, len: .45, to: 330, vol: .18 }); },
    giraffe: () => tone(150, { len: .7, to: 210, type: 'triangle', vol: .22 }),
    lion: () => { tone(120, { len: .8, to: 70, type: 'sawtooth', vol: .1, attack: .1 }); hiss({ len: .7, f: 300, vol: .12 }); },
    elephant: () => { tone(310, { len: .25, to: 520, type: 'sawtooth', vol: .07 }); tone(520, { at: .22, len: .5, to: 400, type: 'sawtooth', vol: .07 }); },
    penguin: () => [0, .16, .32].forEach(at => tone(330, { at, len: .13, to: 250, type: 'square', vol: .06 })),
    polarbear: () => { tone(110, { len: .6, to: 85, type: 'triangle', vol: .28, attack: .06 }); },
    seal: () => [0, .24].forEach(at => tone(260, { at, len: .2, to: 190, type: 'sawtooth', vol: .09 })),
    redpanda: () => [0, .12, .24].forEach((at, i) => tone(700 + i * 90, { at, len: .11, to: 900, vol: .1 })),
    sloth: () => tone(500, { len: 1.3, to: 340, vol: .13, attack: .2 }),
    frog: () => [0, .3].forEach(at => { tone(190, { at, len: .1, to: 260, type: 'square', vol: .07 }); tone(150, { at: at + .09, len: .15, to: 220, type: 'square', vol: .07 }); }),
    flamingo: () => [0, .18].forEach(at => tone(230, { at, len: .15, to: 290, type: 'sawtooth', vol: .07 })),
    otter: () => [0, .1, .2, .3].forEach((at, i) => tone(i % 2 ? 1100 : 900, { at, len: .09, to: 1300, vol: .09 })),
    whale: () => { tone(140, { len: 1.8, to: 260, vol: .28, attack: .4 }); tone(260, { at: 1.6, len: 2, to: 175, vol: .24, attack: .3 }); tone(420, { at: .8, len: 2, to: 350, vol: .05, attack: .5 }); },
  };
  return {
    start, music(name) { if (tune !== name) { tune = name; step = 0; } },
    duck(d) { if (ctx) music.gain.setTargetAtTime(d ? .12 : .5, ctx.currentTime, .3); },
    voice: n => VOICE[n] && VOICE[n](),
    click: () => tone(660, { len: .09, vol: .1 }),
    step: i => hiss({ len: .06, f: i % 2 ? 700 : 560, vol: .06 }),
    beep: () => { tone(1320, { len: .09, vol: .07 }); tone(1320, { at: .15, len: .09, vol: .07 }); },
    nudge: () => { tone(330, { len: .16, vol: .13, to: 300 }); tone(294, { at: .14, len: .25, vol: .13 }); },
    right: () => run([72, 76, 79], .09),
    pop: (i = 0) => tone(HZ(72 + [0, 2, 4, 7, 9, 12, 14, 16][i % 8]), { len: .28, vol: .18 }),
    wrap: k => hiss({ len: .13, f: 900 + k * 500, to: 2200 + k * 500, vol: .16 }),
    plop: i => { tone(300 + i * 40, { len: .14, to: 700 + i * 60, vol: .2 }); hiss({ at: .05, len: .12, f: 900, vol: .08 }); },
    slosh: k => { hiss({ len: .2, f: 500 + k * 200, to: 900, q: 2, vol: .12 }); tone(420 + Math.random() * 380, { at: .05, len: .08, to: 900, vol: .05 }); },
    thump: low => { tone(low * 1.5, { len: .17, to: low, vol: .55 }); tone(low * 1.25, { at: .19, len: .2, to: low * .8, vol: .38 }); hiss({ len: .04, f: 240, vol: .16 }); },
    scan: () => run([67, 71, 74, 79], .16, { vol: .08 }),
    star: () => run([84, 88, 91, 96, 100], .11, { vol: .1, len: .9 }),
    cheer: () => run([72, 76, 79, 84, 79, 84, 88], .11, { type: 'triangle', vol: .16 }),
    open: () => run([60, 64, 67, 72, 76, 79, 84], .13, { vol: .14, len: 1.1 }),
  };
})();
