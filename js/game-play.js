// The three hands-on treatments. Play[kind](box, animal, { done, nudge }) builds one inside box and returns a function that stops it.
// Each works by touch, mouse and keyboard. There is no way to lose: mistakes only call nudge().
window.Play = (() => {
  const { E, R, P, L } = Art;
  const TAU = Math.PI * 2;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wrapPi = a => a - TAU * Math.round(a / TAU);
  const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const label = (e, key) => { e.dataset.ta = key; e.setAttribute('aria-label', Site.t(key)); };
  const again = (e, cls) => { e.classList.remove(cls); void e.getBoundingClientRect(); e.classList.add(cls); };
  const pips = n => `<div class="pips" aria-hidden="true">${'<i></i>'.repeat(n)}</div>`;
  const fill = (box, n) => box.querySelectorAll('.pips i').forEach((p, i) => p.classList.toggle('on', i < n));

  // Follow a finger round a ring. The thing on the ring chases the finger, so a sloppy circle still counts, in either direction.
  // space() gives the svg element whose own coordinates the ring is measured in.
  function ring(surface, space, o) {
    let a = o.from, p = 0, dir = 0, last = null, want = null, back = 0, held = 0, raf, then = 0, dead = false;
    const goal = o.turns * TAU;
    const angle = e => {
      const m = space().getScreenCTM(); if (!m) return null;
      const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      const x = (q.x - o.cx) / o.rx, y = (q.y - o.cy) / o.ry;
      return Math.hypot(x, y) < .12 ? null : Math.atan2(y, x);
    };
    function advance(d) {
      const before = p;
      p = Math.min(goal, p + d); a += dir * (p - before);
      o.move(p, a, dir, before);
      if (p >= goal && !dead) { dead = true; stop(); o.done(); }
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - then) / 1000); then = now;
      if (held > 0) { held -= dt; dir = dir || o.dir; advance(5.5 * dt); return; }
      if (want === null || !dir) return;
      const gap = wrapPi(dir * (want - a));
      if (gap > .02 && gap < 2.8) advance(Math.min(gap, 11 * dt));
    }
    const on = {
      pointerdown(e) {
        e.preventDefault(); surface.focus({ preventScroll: true });
        try { surface.setPointerCapture(e.pointerId); } catch { /* the pointer already left */ }
        last = angle(e); want = null; back = 0; if (o.touch) o.touch();
      },
      pointermove(e) {
        if (!e.buttons) return;
        const now = angle(e); if (now === null) return;
        if (last !== null) {
          const d = wrapPi(now - last);
          back = back * d < 0 ? d : back + d;                     // how far the finger has gone one way without turning back
          if (Math.abs(back) > (dir && Math.sign(back) !== dir ? 1.3 : .12)) dir = Math.sign(back);
        }
        last = want = now;
      },
      pointerup() { last = want = null; },
      pointercancel() { last = want = null; },
      keydown(e) {
        if (!/^(Arrow.*|Enter| )$/.test(e.key)) return;
        e.preventDefault(); e.stopPropagation(); held = Math.min(.8, Math.max(0, held) + .3); if (o.touch) o.touch();
      },
      click(e) { if (e.detail === 0) held = .6; },                // screen readers and switches
    };
    Object.keys(on).forEach(k => surface.addEventListener(k, on[k]));
    raf = requestAnimationFrame(t => { then = t; tick(t); });
    function stop() { cancelAnimationFrame(raf); Object.keys(on).forEach(k => surface.removeEventListener(k, on[k])); }
    return stop;
  }

  function sparkle(box) {
    if (calm()) return;
    const s = el('div', 'burst');
    for (let i = 0; i < 10; i++) { const k = el('i', '', Art.icon('star')); k.style.setProperty('--a', i * 36 + 'deg'); k.style.setProperty('--d', 90 + (i % 3) * 35 + 'px'); s.append(k); }
    box.append(s); setTimeout(() => s.remove(), 1300);
  }

  // ---------------------------------------------------------------- bandage
  // Every limb stands upright at x 0, y -200..200, and the whole group is tilted. hw = half its width where the bandage goes.
  const skin = (light, mid, dark, hw) => `<defs><linearGradient id="skin" gradientUnits="userSpaceOnUse" x1="${-hw}" x2="${hw}"><stop stop-color="${dark}"/><stop offset=".3" stop-color="${light}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>`;
  const LIMB = {
    elephant: { hw: 92, tilt: 0, turns: 3, rx: 158, ry: 74, y0: 34, y1: -58, h: 56, color: ['#ffe9b0', '#e8c878'],
      art: skin('#c3cbdc', '#aab4c9', '#8f9ab4', 96) + P('M-82 -900h164l14 1000q4 70-96 70t-96-70z', 'url(#skin)') + E(-52, 146, 23, 17, '#fbf6f2') + E(0, 157, 24, 17, '#fbf6f2') + E(52, 145, 29, 23, '#f39c8f'),
      sore: L('M30 60l24 14M36 82l26 6M-20 20l22 10', '#ee8073', 7) + L('M100 108l22-12M106 134l26 0M96 160l20 14', '#ee8073', 7) },
    seal: { hw: 80, tilt: 52, turns: 4, rx: 146, ry: 72, y0: 62, y1: -72, h: 48, color: ['#c9eef0', '#7fc3ca'],
      art: skin('#dfe3ee', '#c3c9da', '#a3abc2', 88) + P('M-66 -900h132q26 700 14 940-10 130-66 150-30 10-50-30-52-90-46-220 2-90 16-840z', 'url(#skin)') + L('M-6 184l-10-60M26 180l2-66M56 142l-6-42', '#98a2bd', 9),
      sore: L('M-46 10l44 20M-30 44l52 14M-8-14l40 12', '#ee8073', 8) },
    redpanda: { hw: 70, tilt: -28, turns: 3, rx: 138, ry: 70, y0: 34, y1: -62, h: 54, color: ['#d9caf3', '#a48bd6'],
      art: skin('#7d5a55', '#64453f', '#472f2d', 96) + P('M-62 -900h124l10 930q34 30 28 80-8 70-100 70t-100-70q-6-50 28-80z', 'url(#skin)') + E(0, 128, 36, 28, '#e7a59b') + E(-56, 78, 15, 18, '#e7a59b') + E(-20, 96, 15, 18, '#e7a59b') + E(20, 96, 15, 18, '#e7a59b') + E(56, 78, 15, 18, '#e7a59b'),
      sore: E(0, 10, 58, 34, '#c86f62', 'opacity=".75"') + L('M-86-30l-16-10M-88 4h-20M86-30l16-10M88 4h20', '#f6a79c', 7) },
    flamingo: { hw: 30, tilt: 10, turns: 5, rx: 112, ry: 62, y0: 92, y1: -46, h: 38, color: ['#ffdccf', '#eea08d'],
      art: skin('#ffc1b4', '#f2a295', '#d98273', 34) + R(-24, -900, 48, 1100, 20, 'url(#skin)') + E(0, -104, 36, 38, 'url(#skin)') + E(-44, 194, 48, 15, '#e58878', 'transform="rotate(-14 -44 194)"') + E(44, 194, 48, 15, '#e58878', 'transform="rotate(14 44 194)"') + E(0, 200, 26, 20, '#ef9a8c') + L('M-14 -40h28M-14 -10h28M-14 104h28M-14 134h28', '#e58878', 5),
      sore: L('M-14 20l26 12M-12 46l24 8M-10 72l20-6', '#d2453f', 7) },
  };
  function bandage(box, animal, { done }) {
    const c = LIMB[animal], n = c.turns, sag = c.hw * .28;
    const y = k => c.y0 + (c.y1 - c.y0) * Math.min(k, n - 1) / (n - 1);
    const strip = k => {
      const d = `M${-c.hw - 3} ${y(k)}Q0 ${y(k) + sag} ${c.hw + 3} ${y(k)}`, flat = 'pathLength="1" style="stroke-linecap:butt"';
      return `<g class="strip" stroke-dasharray="1 1" stroke-dashoffset="1" visibility="hidden">${L(d, c.color[1], c.h, flat)}${L(d, c.color[0], c.h - 8, flat)}</g>`;
    };
    const orbit = side => `<g class="orbit"><path class="track" d="M${-c.rx} 0A${c.rx} ${c.ry} 0 0 ${side} ${c.rx} 0"/></g>`;
    const roll = `<g class="roll">${E(0, 0, 34, 34, c.color[1])}${E(0, 0, 29, 29, c.color[0])}${L('M0 0q10-10 14 2t-14 14-20-14 18-22 26 8', c.color[1], 4)}</g>`;
    const bow = P('M0 0q-46-34-54-4t54 4q46-34 54-4t-54 4z', c.color[1]) + P('M0 0l-24 40 14-4 8 12zM0 0l24 40-14-4-8 12z', c.color[1]) + E(0, 0, 13, 13, c.color[0]);
    box.innerHTML = `<div class="surface" tabindex="0" role="button"><svg viewBox="-220 -220 440 440"><g class="tilt" transform="rotate(${c.tilt})">
      ${orbit(1)}<path class="tail behind" stroke="${c.color[0]}"/><g class="slot-back"></g>
      ${c.art}<g class="sore">${c.sore}</g>${Array.from({ length: n }, (_, k) => strip(k)).join('')}
      <g class="knot" visibility="hidden" transform="translate(0 ${y(n - 1) + sag / 2})">${bow}</g>
      ${orbit(0)}<path class="tail ahead" stroke="${c.color[0]}"/><g class="slot-front">${roll}</g></g></svg></div>${pips(n)}`;
    const q = x => box.querySelector(x), s = q('.surface'), strips = box.querySelectorAll('.strip'), orbits = box.querySelectorAll('.orbit'), rollEl = q('.roll');
    label(s, 'game.treatments.bandage.how');
    function draw(p, a, dir) {
      const k = Math.min(n - 1, Math.floor(p / TAU)), sin = Math.sin(a), front = sin >= 0, cy = y(k), x = Math.cos(a) * c.rx, ry = sin * c.ry + cy;
      rollEl.setAttribute('transform', `translate(${x} ${ry}) scale(${1 + sin * .16}) rotate(${p * 90})`);
      q(front ? '.slot-front' : '.slot-back').append(rollEl);
      orbits.forEach(o => o.setAttribute('transform', `translate(0 ${cy})`));
      const tail = `M${Math.cos(a) * c.hw} ${cy + Math.max(0, sin) * sag / 2}L${x} ${ry}`;
      q('.ahead').setAttribute('d', p && front ? tail : 'M0 0'); q('.behind').setAttribute('d', p && !front ? tail : 'M0 0');
      strips.forEach((g, i) => {
        const f = Math.min(1, Math.max(0, p / TAU - i));          // this strip's own turn, 0 to 1
        const half = dir < 0 ? Math.min(1, f * 2) : Math.max(0, f * 2 - 1), r = (1 - Math.cos(Math.PI * half)) / 2;
        g.setAttribute('visibility', r > .004 ? 'visible' : 'hidden');
        g.setAttribute('stroke-dashoffset', dir < 0 ? 1 - r : r - 1);
      });
    }
    draw(0, Math.PI, -1);
    let over = false;
    const stop = ring(s, () => q('.tilt'), {
      cx: 0, cy: 0, rx: c.rx, ry: c.ry, from: Math.PI, dir: -1, turns: n,
      touch: () => box.classList.add('begun'),
      move(p, a, dir, was) {
        draw(p, a, dir);
        if (Math.floor(p / (TAU / 4)) !== Math.floor(was / (TAU / 4))) Sound.wrap((p / TAU) % 1);
        const t = Math.floor(p / TAU + .001);
        if (t !== Math.floor(was / TAU + .001)) { fill(box, t); Sound.pop(t); }
      },
      done() {
        fill(box, n); box.classList.add('finished'); q('.knot').setAttribute('visibility', 'visible');
        rollEl.remove(); box.querySelectorAll('.tail').forEach(t => t.remove()); sparkle(box);
        setTimeout(() => over || done(), 1100);
      },
    });
    s.focus({ preventScroll: true });
    return () => { over = true; stop(); };
  }

  // ---------------------------------------------------------------- medicine
  const TINT = { honey: [246, 178, 60], mint: [111, 201, 151], berry: [140, 108, 220], water: [170, 222, 238] };
  const RECIPE = {
    giraffe: { need: { honey: 3, water: 1 }, turns: 3 },
    polarbear: { need: { mint: 2, honey: 1, water: 1 }, turns: 4 },
    frog: { need: { water: 2, berry: 1 }, turns: 2 },
    otter: { need: { mint: 1, berry: 2, water: 2 }, turns: 3 },
  };
  const potArt = `<defs><linearGradient id="bowl" x1="0" x2="1"><stop stop-color="#b7a5ea"/><stop offset=".3" stop-color="#9a86d6"/><stop offset="1" stop-color="#6c59ae"/></linearGradient><linearGradient id="rim" x1="0" x2="1"><stop stop-color="#d9cdf6"/><stop offset="1" stop-color="#a08cd8"/></linearGradient></defs>` + E(200, 330, 130, 18, '#2b2a63', 'opacity=".25"') + P('M37 140q0 190 163 190t163-190z', 'url(#bowl)') + E(200, 140, 164, 74, 'url(#rim)') + E(200, 142, 146, 61, '#433a80') + L('M66 214q12 52 48 78', '#fff', 11, 'opacity=".35"');
  function medicine(box, animal, { done, nudge }) {
    const { need, turns } = RECIPE[animal], have = {}, total = Object.values(need).reduce((a, b) => a + b);
    let count = 0, stop = () => {}, dead = false;
    const recipe = Object.entries(need).map(([k, n]) => `<li data-need="${k}"><span class="ico">${Art.icon(k)}</span><span class="name" data-t="game.ingredients.${k}"></span><span class="ticks">${'<i></i>'.repeat(n)}</span></li>`).join('');
    const jars = Object.keys(TINT).map(k => `<button type="button" class="jar" data-add="${k}"><span class="ico">${Art.icon(k)}</span><span data-t="game.ingredients.${k}"></span></button>`).join('');
    box.innerHTML = `<div class="recipe"><h3 data-t="game.recipe"></h3><ul>${recipe}</ul></div>
      <div class="surface pot"><svg viewBox="0 0 400 360"><defs><clipPath id="mouth"><ellipse cx="200" cy="142" rx="146" ry="61"/></clipPath></defs>${potArt}
        <g clip-path="url(#mouth)"><g class="liquid" style="transform:translateY(125px)">${E(200, 156, 150, 62, 'var(--mix)')}<g class="swirl">${L('M120 156a80 32 0 0 1 150-14M280 160a80 32 0 0 1-150 14M160 156a42 16 0 0 1 78-6', 'rgba(255,255,255,.55)', 7)}</g></g></g>
        <g class="orbit"><ellipse class="track" cx="200" cy="148" rx="112" ry="46"/></g>
        <g class="spoon" visibility="hidden">${E(0, 6, 28, 13, '#c98f52')}${L('M0 0L46-150', '#e0a968', 15)}${E(48, -152, 12, 12, '#c98f52')}</g>
        <path d="M36 140A164 74 0 0 0 364 140L346 142A146 61 0 0 1 54 142z" fill="url(#rim)"/>
        <path transform="translate(166 232) scale(.68)" d="M50 8l12 27 30 3-22 20 6 30-26-15-26 15 6-30L8 38l30-3z" fill="#ffe9b0"/></svg></div>
      <div class="shelf">${jars}</div>${pips(turns)}`;
    box.querySelectorAll('[data-t]').forEach(e => { e.textContent = Site.t(e.dataset.t); });
    const pot = box.querySelector('.pot'), liquid = box.querySelector('.liquid');
    function mix() {
      const c = [0, 0, 0]; Object.entries(have).forEach(([k, n]) => TINT[k].forEach((v, i) => { c[i] += v * n / count; }));
      box.style.setProperty('--mix', `rgb(${c.map(Math.round)})`); liquid.style.transform = `translateY(${(1 - count / total) * 74}px)`;
    }
    function add(btn, from) {
      if (dead || count >= total) return;
      const k = btn.dataset.add;
      if ((have[k] || 0) >= (need[k] || 0)) { again(btn, 'no'); Sound.nudge(); nudge('game.owl.treatments.medicine'); return; }   // not in the recipe, or already enough
      have[k] = (have[k] || 0) + 1; count++;
      const mine = count, line = box.querySelector(`[data-need="${k}"]`);
      line.querySelectorAll('.ticks i')[have[k] - 1].classList.add('on');
      line.classList.toggle('ok', have[k] === need[k]);
      const land = () => { if (dead) return; Sound.plop(mine); mix(); again(pot, 'plop'); if (mine === total) setTimeout(stir, 450); };
      const r = from || btn.querySelector('.ico').getBoundingClientRect(), t = pot.getBoundingClientRect(), f = el('div', 'flying', Art.icon(k));
      if (calm() || !f.animate) { land(); return; }
      Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.width + 'px' });
      document.body.append(f);
      const dx = t.left + t.width / 2 - r.left - r.width / 2, dy = t.top + t.height * .4 - r.top - r.height / 2;
      f.animate([{ transform: 'none' }, { transform: `translate(${dx * .6}px,${dy - 50}px) scale(1.1) rotate(70deg)`, offset: .55 }, { transform: `translate(${dx}px,${dy}px) scale(.5) rotate(160deg)` }], { duration: 430, easing: 'ease-in-out' });
      setTimeout(() => { f.remove(); land(); }, 410);
    }
    box.querySelectorAll('.jar').forEach(b => {                    // tap it, or drag it into the pot
      let from = null, ghost = null, dragged = false;
      b.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY }; dragged = false; try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } });
      b.addEventListener('pointermove', e => {
        if (!from) return;
        if (!ghost && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) { ghost = el('div', 'flying held', Art.icon(b.dataset.add)); document.body.append(ghost); dragged = true; }
        if (ghost) ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
      });
      const drop = e => {
        if (ghost) {
          const g = ghost.getBoundingClientRect(), t = pot.getBoundingClientRect(); ghost.remove();
          if (e.type === 'pointerup' && e.clientX > t.left - 20 && e.clientX < t.right + 20 && e.clientY > t.top - 40 && e.clientY < t.bottom + 10) add(b, g);
        }
        from = ghost = null;
      };
      b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
      b.addEventListener('click', e => { if (dragged && e.detail) { dragged = false; return; } add(b); });
    });
    function stir() {
      if (dead) return;
      box.classList.add('stirring'); pot.tabIndex = 0; pot.setAttribute('role', 'button'); label(pot, 'game.treatments.medicine.how');
      const spoon = box.querySelector('.spoon'), swirl = box.querySelector('.swirl');
      const put = a => spoon.setAttribute('transform', `translate(${200 + Math.cos(a) * 104} ${152 + Math.sin(a) * 38})`);
      put(-.4); spoon.setAttribute('visibility', 'visible'); pot.focus({ preventScroll: true });
      stop = ring(pot, () => pot.querySelector('svg'), {
        cx: 200, cy: 148, rx: 112, ry: 46, from: -.4, dir: 1, turns, touch: () => box.classList.add('begun'),
        move(p, a, dir, was) {
          put(a); swirl.setAttribute('transform', `translate(200 156) scale(1 .42) rotate(${a * 57.3}) scale(1 2.38) translate(-200 -156)`);
          if (Math.floor(p / 1.57) !== Math.floor(was / 1.57)) Sound.slosh((p / TAU) % 1);
          const t = Math.floor(p / TAU + .001);
          if (t !== Math.floor(was / TAU + .001)) { fill(box, t); Sound.pop(t); }
        },
        done() { fill(box, turns); box.classList.add('finished'); spoon.remove(); sparkle(box); setTimeout(() => dead || done(), 1100); },
      });
    }
    box.querySelector('.jar').focus({ preventScroll: true });
    return () => { dead = true; stop(); document.querySelectorAll('.flying').forEach(f => f.remove()); };
  }

  // ---------------------------------------------------------------- heartbeat
  // period: seconds between beats at the start and at the end; low: how deep the thump is.
  const PULSE = {
    lion: { period: [1.15, 1.7], hits: 7, low: 62, color: '#f0a15e', size: 1 },
    penguin: { period: [1.45, 1.45], hits: 6, low: 84, color: '#ee8a86', size: .84, hic: true },
    sloth: { period: [2.5, 3], hits: 4, low: 56, color: '#9ccb8c', size: .95 },
    whale: { period: [2.3, 2.3], hits: 6, low: 40, color: '#8f9fe6', size: 1.1 },
  };
  function heartbeat(box, animal, { done, nudge }) {
    const c = PULSE[animal], shape = 'M0 84Q-92 20-92-32-92-84-46-84-14-84 0-54 14-84 46-84 92-84 92-32 92 20 0 84z';
    box.innerHTML = `<button type="button" class="surface heart"><svg viewBox="-220 -200 440 400"><g transform="scale(${c.size})">
      <path class="ripple" d="${shape}" fill="none" stroke="${c.color}" stroke-width="8"/><path class="closing" d="${shape}" fill="none" stroke="#ffe9b0" stroke-width="7"/>
      <g class="beat"><path d="${shape}" fill="${c.color}" stroke="#fff" stroke-width="7" stroke-linejoin="round"/>${L('M-66-34q0-24 22-26', '#fff', 10, 'opacity=".8"')}${L('M-26 0q6-12 12 0M14 0q6-12 12 0M-10 20q10 10 20 0', '#38305c', 6)}</g></g></svg></button>${pips(c.hits)}`;
    const s = box.querySelector('.surface'), beat = box.querySelector('.beat'), closing = box.querySelector('.closing'), ripple = box.querySelector('.ripple');
    label(s, 'game.treatments.heartbeat.how'); Sound.duck(true);
    let hits = 0, misses = 0, id = 0, used = -1, raf, dead = false, good = -9999;
    const period = () => (c.period[0] + (c.period[1] - c.period[0]) * hits / c.hits) * 1000;
    let last = performance.now(), next = last + period() + 500;
    function tick(now) {
      if (dead) return; raf = requestAnimationFrame(tick);
      if (now - next > 1500) { last = now; next = now + period(); }  // came back from another tab
      if (now >= next) { last = next; next += period(); id++; Sound.thump(c.low); if (c.hic && id % 3 === 0) again(box, 'hic'); }
      const t = Math.max(0, now - last) / 1000, f = Math.min(1, Math.max(0, (now - last) / (next - last)));
      const swell = id ? Math.exp(-t * 9) * .2 + Math.exp(-(((t - .2) * 11) ** 2)) * .09 : 0, g = (now - good) / 700;
      beat.setAttribute('transform', `scale(${1 + swell})`);
      closing.setAttribute('transform', `scale(${1.95 - .92 * f * f})`); closing.style.opacity = .15 + .85 * f;
      ripple.setAttribute('transform', `scale(${1 + Math.min(1, Math.max(0, g)) * .8})`); ripple.style.opacity = g < 1 ? 1 - g : 0;
    }
    raf = requestAnimationFrame(tick);
    function tap() {
      if (dead || hits >= c.hits) return;
      const now = performance.now(), late = now - last, early = next - now, near = Math.min(late, early), which = late < early ? id : id + 1;
      if (which === used || which === 0) return;                    // one tap for each beat
      const room = Math.max(380, Math.min(.5, .3 + misses * .05) * period());   // wide to begin with, and wider after every miss
      if (near <= room) {
        used = which; hits++; good = now; fill(box, hits); Sound.pop(hits - 1);
        if (hits === c.hits) { box.classList.add('finished'); sparkle(box); setTimeout(() => { if (!dead) { stop(); done(); } }, 1000); }
      } else { misses++; again(s, 'no'); if (misses % 2 === 0) nudge('game.owl.treatments.heartbeat'); }
    }
    s.addEventListener('pointerdown', e => { e.preventDefault(); s.focus({ preventScroll: true }); tap(); });
    s.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } });
    s.addEventListener('click', e => { if (e.detail === 0) tap(); });
    s.focus({ preventScroll: true });
    function stop() { dead = true; cancelAnimationFrame(raf); Sound.duck(false); }
    return stop;
  }

  return { bandage, medicine, heartbeat, sparkle };
})();
