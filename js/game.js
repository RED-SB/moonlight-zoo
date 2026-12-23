// Hailey's Moonlight Zoo: the walk, the clinic, the map and the finale.
// Progress is one number, how many animals are better (they are always helped in the order of WORDS.game.animals), kept with Site.save('zoo').
//
// For testing, open game.html#area=lake&done=11 (done: 0 to 12, area optional). Such a visit never reads or changes the saved game.
// Add &clinic=1 to go straight to the next patient, or &clinic=play to go straight to its treatment.
(() => {
  const G = WORDS.game, NAMES = Object.keys(G.animals), AREAS = G.areaOrder, TOTAL = NAMES.length;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const again = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  const debug = Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
  const testing = 'done' in debug || 'area' in debug;

  // ---- text: everything on screen carries a path into WORDS, so a language switch refreshes it all
  const put = (e, key) => { e.dataset.t = key; e.textContent = Site.t(key); };
  const labels = () => $$('[data-ta]').forEach(e => e.setAttribute('aria-label', Site.t(e.dataset.ta)));
  const fresh = box => { box.querySelectorAll('[data-t]').forEach(e => { e.textContent = Site.t(e.dataset.t); }); labels(); };
  let spoken = [];
  const announce = (...keys) => { spoken = keys; $('#live').textContent = keys.map(k => Site.t(k)).join(' '); };

  // ---- progress
  let done = 0, area = 'savanna';
  const areaOf = n => AREAS[clamp(Math.floor(n / 3), 0, AREAS.length - 1)];
  const isOpen = a => AREAS.indexOf(a) * 3 <= done;
  const inArea = a => NAMES.filter(n => G.animals[n].area === a);
  const target = () => done < TOTAL && G.animals[NAMES[done]].area === area ? NAMES[done] : null;
  function load() {
    let s = null;
    if (testing) s = { n: debug.done, area: debug.area };
    else try { s = JSON.parse(Site.read('zoo')); } catch { /* a broken save counts as none */ }
    const n = s && typeof s === 'object' ? Math.floor(Number(s.n)) : 0;
    done = Number.isFinite(n) ? clamp(n, 0, TOTAL) : 0;
    area = s && AREAS.includes(s.area) && isOpen(s.area) ? s.area : areaOf(done);
  }
  const store = () => { if (!testing) Site.save('zoo', JSON.stringify({ n: done, area })); };

  // ---- sizes. FIT: where the animal sits inside its picture (left, top, right, bottom, 0 to 1). TALL: metres.
  const FIT = {
    owl: [.21, .05, .79, .95], giraffe: [.29, .05, .71, .95], lion: [.19, .05, .81, .95], elephant: [.06, .05, .94, .95], penguin: [.23, .05, .77, .95], polarbear: [.24, .05, .76, .95], seal: [.06, .05, .94, .95],
    redpanda: [.08, .05, .92, .95], sloth: [.19, .05, .81, .95], frog: [.05, .07, .95, .95], flamingo: [.34, .05, .66, .95], otter: [.16, .05, .84, .95], whale: [.06, .05, .94, .95],
  };
  const TALL = { owl: .36, giraffe: 1.75, lion: .95, elephant: 1.35, penguin: .62, polarbear: 1.05, seal: .55, redpanda: .62, sloth: .7, frog: .38, flamingo: 1.1, otter: .62 };
  const SPOT = {                                              // where each animal waits: across the area, down the screen
    giraffe: [.5, .77], lion: [.25, .85], elephant: [.75, .8], penguin: [.47, .86], polarbear: [.72, .78], seal: [.26, .83],
    redpanda: [.3, .84], sloth: [.72, .8], frog: [.5, .9], flamingo: [.2, .82], otter: [.4, .89], whale: [.72, .79],
  };
  function sized(name, U) {
    const f = FIT[name], whale = name === 'whale', wide = whale ? 12 / 7 : 1;
    const ph = whale ? 3.2 * U / (f[2] - f[0]) / wide : TALL[name] * U / (f[3] - f[1]), pw = ph * wide;
    return { w: pw * (f[2] - f[0]), h: ph * (f[3] - f[1]), css: `width:${pw}px;height:${ph}px;left:${-pw * f[0]}px;top:${-ph * f[1]}px` };
  }
  function moods(name, U, mood, only) {                       // the animal's pictures on top of each other; data-mood shows one
    const s = sized(name, U), d = document.createElement('div');
    d.className = 'pics'; d.dataset.mood = mood; d.style.cssText = `width:${s.w}px;height:${s.h}px`; d.size = s;
    (only ? [mood] : ['sick', 'happy']).forEach(m => { const p = Art.animal(name, m); p.className = m; p.style.cssText = s.css; d.append(p); });
    return d;
  }
  const hop = e => { if (!calm.matches && e.animate) e.animate([{ translate: '0 0' }, { translate: '0 -9%' }, { translate: '0 1%' }, { translate: '0 0' }], { duration: 520, easing: 'ease-out' }); };

  // ================================================================ the walk
  const world = $('#world'), ground = $('#ground'), sky = $('#sky'), actors = $('#actors'), foreEl = $('#fore');
  const H = { x: 0, y: 0, tx: 0, ty: 0, face: 1, el: null, body: null, pose: '' }, owl = { x: 0, y: 0, el: null };
  let W = 0, HH = 0, worldW = 0, tall = 0, U = 0, cam = 0, goal = null, keys = {}, running = false, idle = 0, beast = {}, gateEl = null, inClinic = false, holdPose = 0;
  const TOP = .75, LOW = .95, GATE = .935;                    // how far up and down the screen Hailey can walk; where the gate stands

  function measure() {
    W = world.clientWidth; HH = world.clientHeight;
    tall = clamp(Math.min(HH * .34, W * .5), 84, 330); U = tall / .95;
    worldW = Math.max(HH * 16 / 9, W * 1.4, tall * 7.2);
  }
  function build(keep) {
    const at = keep && HH ? [H.x / worldW, H.y / HH, H.tx / worldW, H.ty / HH] : [.09, .88, .09, .88];
    measure();
    ground.style.width = worldW + 'px';
    if (ground.dataset.area !== area) { Art.setPic($('#scene'), Art.sceneSrc(area)); ground.dataset.area = area; }
    world.dataset.area = area;
    foreEl.style.backgroundImage = `url("${Art.fore(area)}")`; foreEl.style.width = worldW * 1.35 + 'px';
    actors.textContent = ''; beast = {};
    inArea(area).forEach((name, i) => {
      const b = document.createElement('button'), pics = moods(name, U, 'sick'), w = pics.size.w, h = pics.size.h;
      const o = beast[name] = { el: b, x: SPOT[name][0] * worldW, y: SPOT[name][1] * HH, w, h, pics };
      b.type = 'button'; b.className = 'animal'; b.dataset.name = name; b.dataset.ta = `game.animals.${name}.name`;
      b.style.cssText = `width:${w}px;height:${h}px;z-index:${Math.round(o.y)};transform:translate3d(${o.x - w / 2}px,${o.y - h}px,0);--i:${i}`;
      b.onclick = () => { Sound.start(); visit(name); };
      b.append(pics); actors.append(b);
    });
    gateEl = null;
    if (area !== 'lake') {
      const w = U * .95, h = w * 1.5; gateEl = document.createElement('button'); gateEl.type = 'button'; gateEl.className = 'gate';
      gateEl.style.cssText = `width:${w}px;height:${h}px;z-index:${Math.round(HH * .77)};transform:translate3d(${worldW * GATE - w / 2}px,${HH * .77 - h}px,0)`;
      gateEl.onclick = () => { Sound.start(); goal = { gate: true }; H.tx = worldW * (GATE - .03); H.ty = HH * .8; if (Math.abs(H.x - H.tx) < U * .4) { H.tx = H.x; H.ty = H.y; arrive(); } };
      actors.append(gateEl);
    }
    H.el = document.createElement('div'); H.el.className = 'hailey'; H.el.innerHTML = '<div class="shade"></div><div class="body"></div>'; H.body = H.el.lastChild;
    H.el.style.cssText = `width:${tall * .78}px;height:${tall}px`;
    ['idle', 'wave', 'happy', 'walk-a', 'walk-b'].forEach(p => { const i = Art.hailey(p); i.dataset.pose = p; H.body.append(i); });
    H.pose = ''; pose('idle'); actors.append(H.el);
    owl.el = document.createElement('div'); owl.el.className = 'owl-flies'; owl.el.append(moods('owl', U, 'calm', true)); actors.append(owl.el);
    H.x = at[0] * worldW; H.y = at[1] * HH; H.tx = at[2] * worldW; H.ty = at[3] * HH;
    owl.x = H.x + U * .5; owl.y = H.y - tall;
    cam = camGoal(); drawSky(); mark(); frame(performance.now(), true);
  }
  const camGoal = () => clamp(H.x - W / 2, 0, worldW - W);
  function drawSky(hold) {
    sky.style.width = W + (worldW - W) * .35 + 'px';
    sky.innerHTML = inArea(area).map(n => Art.constellation(n, NAMES.indexOf(n) < done && n !== hold)).join('');
  }
  function pose(p) { if (H.pose === p) return; H.pose = p; H.body.querySelectorAll('img').forEach(i => i.classList.toggle('on', i.dataset.pose === p)); }

  // show who needs help: the thought bubble, the gate, the button to the next area and the row of stars
  function mark() {
    const t = target();
    Object.entries(beast).forEach(([n, b]) => {
      const old = b.el.querySelector('.thought'); if (old) old.remove();
      b.pics.dataset.mood = NAMES.indexOf(n) < done ? 'happy' : 'sick';
      if (n === t) { const c = document.createElement('span'); c.className = 'thought' + (b.y - b.h < 150 ? (b.x < worldW / 2 ? ' beside right' : ' beside') : ''); c.innerHTML = Art.icon('watch'); b.el.append(c); }
    });
    const after = AREAS[AREAS.indexOf(area) + 1], open = !!after && isOpen(after);
    if (gateEl) { gateEl.innerHTML = Art.gate(open); gateEl.classList.toggle('open', open); gateEl.dataset.ta = `game.areas.${after}`; }
    const on = $('#onward'), free = !t && done < TOTAL;
    on.hidden = !free; if (free) put(on, `game.areas.${areaOf(done)}`);
    counts(); labels();
  }
  function counts() {
    const s = Site.t('game.progress', { n: done, total: TOTAL });
    $('#pips').innerHTML = NAMES.map((n, i) => `<i class="${i < done ? 'on' : ''}">${Art.icon('star')}</i>`).join('');
    $('#progress-text').textContent = s; $('#title-progress').textContent = done ? s : '';
    put($('#start'), done ? 'ui.continue' : 'ui.start'); $('#title-over').hidden = !done;
  }

  function visit(name) {
    const b = beast[name]; if (!b || inClinic) return;
    const side = H.x < b.x ? -1 : 1, close = Math.abs(H.x - b.x) < b.w * .5 + tall * .45 && Math.abs(H.y - b.y) < HH * .1;
    goal = { name }; H.tx = clamp(b.x + side * (b.w * .46 + tall * .3), tall * .4, worldW - tall * .4); H.ty = clamp(b.y + HH * .02, HH * TOP, HH * LOW);
    if (close || Math.hypot(H.x - H.tx, H.y - H.ty) < U * .15) { H.tx = H.x; H.ty = H.y; arrive(); }
  }
  function arrive() {
    const g = goal; goal = null; if (!g) return;
    if (g.gate) { const n = AREAS[AREAS.indexOf(area) + 1]; if (isOpen(n)) travel(n); else { Sound.nudge(); owlSays('game.owl.locked'); } return; }
    if (g.name === target()) { openClinic(g.name); return; }
    Sound.voice(g.name); hop(beast[g.name].pics);
    if (NAMES.indexOf(g.name) < done) { owlSays(`game.animals.${g.name}.fact`); pose('wave'); holdPose = performance.now() + 1500; } else owlSays('game.owl.chooseAnimal');
  }

  let lastFrame = 0, stepAt = 0, stepN = 0;
  function frame(now, once) {
    if (once !== true) requestAnimationFrame(frame);
    const dt = Math.min(.05, Math.max(0, now - lastFrame) / 1000); if (once !== true) lastFrame = now;
    if (!running && once !== true) return;
    // keys push the goal ahead of her; a tap leaves it where the finger was
    const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (kx || ky) { goal = null; H.tx = H.x + kx * U * .4; H.ty = H.y + ky * U * .25; }
    H.tx = clamp(H.tx, tall * .4, worldW - tall * .4); H.ty = clamp(H.ty, HH * TOP, HH * LOW);
    const dx = H.tx - H.x, dy = H.ty - H.y, d = Math.hypot(dx, dy), go = U * 1.75 * dt;
    let moving = d > 2 && !inClinic;
    if (moving) {
      const k = Math.min(1, go / d); H.x += dx * k; H.y += dy * k; if (Math.abs(dx) > 4) H.face = Math.sign(dx);
      if (now - stepAt > 210) { stepAt = now; stepN++; pose(stepN % 2 ? 'walk-a' : 'walk-b'); Sound.step(stepN); }
      if (k === 1) moving = false;
    }
    if (!moving && goal && !inClinic) arrive();
    if (!moving && now > holdPose) pose('idle');
    const t = now / 1000, still = calm.matches;
    const bob = !still && moving ? -Math.sin(Math.min(1, (now - stepAt) / 210) * Math.PI) * tall * .045 : 0, lean = still ? 0 : moving ? H.face * 4 : Math.sin(t * 1.3) * .8;
    H.el.style.transform = `translate3d(${H.x - tall * .39}px,${H.y - tall}px,0) scale(${.92 + (H.y / HH - TOP) * .7})`;
    H.body.style.transform = `translateY(${bob}px) rotate(${lean}deg) scale(${H.face < 0 && moving ? -1 : 1},${still || moving ? 1 : 1 + Math.sin(t * 2) * .008})`;
    H.el.style.zIndex = Math.round(H.y) + 1;
    const ox = clamp(H.x + (H.x < U ? 1 : -H.face) * U * .55, U * .2, worldW - U * .2), oy = H.y - tall * 1.02;
    owl.x += (ox - owl.x) * Math.min(1, dt * 3); owl.y += (oy - owl.y) * Math.min(1, dt * 3);
    const flap = still ? 0 : Math.sin(t * 2.4);
    owl.el.style.transform = `translate3d(${owl.x}px,${owl.y + flap * U * .035}px,0) rotate(${flap * 3}deg)`; owl.el.style.zIndex = Math.round(H.y) + 2;
    cam += (camGoal() - cam) * (still || once === true ? 1 : Math.min(1, dt * 4));
    ground.style.transform = actors.style.transform = `translate3d(${-cam}px,0,0)`;
    sky.style.transform = `translate3d(${-cam * .35}px,0,0)`; foreEl.style.transform = `translate3d(${-cam * 1.35}px,0,0)`;
    follow(); if (once !== true) waiting(dt);
  }
  // the owl's bubble stays above the owl; a little pink watch waits at the edge of the screen, on the side where the patient is
  function follow() {
    const s = $('#owl-says');
    if (!s.hidden) {
      const w = s.offsetWidth, x = clamp(owl.x - cam - w / 2, 10, Math.max(10, W - w - 10)), y = Math.max(62, owl.y - U * .48 - s.offsetHeight);
      s.style.transform = `translate3d(${x}px,${y}px,0)`; s.style.setProperty('--tail', clamp(owl.x - cam - x, 26, w - 26) + 'px');
    }
    const e = $('#edge'), t = target(), x = t ? beast[t].x : worldW * GATE, off = t || (done < TOTAL && gateEl) ? (x < cam - 30 ? -1 : x > cam + W + 30 ? 1 : 0) : 0;
    if (!off) { e.hidden = true; return; }
    const kind = (t ? 'beep' : 'moon') + (off < 0 ? ' left' : ' right');
    if (e.hidden || e.className !== kind) { e.hidden = false; e.className = kind; e.innerHTML = Art.icon(t ? 'watch' : 'star') + '<b></b>'; e.dataset.ta = t ? `game.animals.${t}.name` : gateEl.dataset.ta; labels(); }
  }
  $('#edge').onclick = () => { Sound.start(); if (target()) visit(target()); else if (gateEl) gateEl.click(); };
  $('#onward').onclick = () => { Sound.start(); travel(areaOf(done)); };

  // ---- the owl
  let quiet = 0, hint = '', beepAt = 0;
  function owlSays(key) {
    idle = 0; announce(key);
    if (inClinic) { put($('#tip .txt'), key); hop($('#tip .owl')); return; }
    const s = $('#owl-says'); put(s.firstElementChild, key); s.hidden = false; follow();
    clearTimeout(quiet); quiet = setTimeout(() => { s.hidden = true; }, 7500);
  }
  function giveHint() {
    if (inClinic && (phase === 'check' || phase === 'thanks')) return;
    Sound.voice('owl');
    owlSays(inClinic ? hint : target() ? 'game.owl.chooseAnimal' : done < TOTAL ? `game.areaOpened.${areaOf(done)}` : 'game.owl.wellDone');
    if (inClinic && phase === 'tool') bench.querySelector(`[data-tool="${G.animals[patient].tool}"]`).classList.add('glow');
  }
  function waiting(dt) {
    if (overlay()) return;
    idle += dt; if (idle > 13) { idle = 0; giveHint(); }
    if (!inClinic && target()) { beepAt += dt; if (beepAt > 5) { beepAt = 0; Sound.beep(); } }
  }
  addEventListener('pointerdown', () => { idle = 0; }, true); addEventListener('pointermove', e => { if (e.buttons) idle = 0; }, true);
  $('#owl-says').onclick = () => { $('#owl-says').hidden = true; }; $('#tip').onclick = giveHint;

  // ---- walking by touch, mouse and keys
  let dragging = false;
  const walkTo = e => { const r = world.getBoundingClientRect(); H.tx = e.clientX - r.left + cam; H.ty = e.clientY - r.top; goal = null; };
  world.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    Sound.start(); dragging = true; walkTo(e); $('#owl-says').hidden = true;
    const p = document.createElement('i'); p.className = 'here'; p.style.cssText = `left:${H.tx}px;top:${clamp(H.ty, HH * TOP, HH * LOW)}px`; actors.append(p); setTimeout(() => p.remove(), 700);
  });
  world.addEventListener('pointermove', e => { if (dragging && e.buttons) walkTo(e); });
  addEventListener('pointerup', () => { dragging = false; }); addEventListener('pointercancel', () => { dragging = false; });
  const KEY = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
  const keyName = e => KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  addEventListener('keydown', e => {
    idle = 0;
    if (e.key === 'Escape') { const b = [['#confirm', '#no'], ['#help', '#help-close'], ['#map', '#map-close'], ['#clinic', '#leave']].find(([s]) => !$(s).hidden); if (b) $(b[1]).click(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || !running || inClinic || overlay()) return;
    const k = keyName(e);
    if (k) { e.preventDefault(); if (!keys[k]) { keys[k] = true; Sound.start(); $('#owl-says').hidden = true; } return; }
    if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button,a')) {
      e.preventDefault(); Sound.start();
      const near = Object.entries(beast).map(([n, b]) => [n, Math.abs(b.x - H.x) - b.w / 2]).sort((a, b) => a[1] - b[1])[0];
      if (gateEl && Math.abs(H.x - worldW * GATE) < U * .7) { goal = { gate: true }; arrive(); } else if (near[1] < U * .8) visit(near[0]); else giveHint();
    }
  });
  addEventListener('keyup', e => { const k = keyName(e); if (k && keys[k]) { keys[k] = false; H.tx = H.x; H.ty = H.y; } });
  addEventListener('blur', () => { keys = {}; });

  // ================================================================ the clinic
  let patient = null, phase = '', stopPlay = () => {}, wrong = 0, visitNo = 0;
  const clinic = $('#clinic'), bench = $('#bench'), bed = $('#patient');
  const later = (fn, ms) => { const v = visitNo; setTimeout(() => { if (v === visitNo && inClinic) fn(); }, ms); };
  const setPhase = p => { phase = p; clinic.dataset.phase = p; };
  function openClinic(name) {
    const a = G.animals[name], at = `game.animals.${name}`;
    visitNo++; patient = name; inClinic = true; wrong = 0; $('#owl-says').hidden = true; clinic.dataset.animal = name;
    const vet = Art.hailey('listen'); vet.className = 'vet';
    bed.innerHTML = '<div class="cushion"></div>'; bed.append(moods(name, 100, 'sick'), vet);
    $('#tip .owl').replaceChildren(moods('owl', 150, 'calm', true));
    clinic.hidden = false; guard();
    put($('#who'), at + '.name'); put($('#words'), at + '.problem'); put($('#tip .txt'), 'game.owl.chooseTool');
    setPhase('tool'); hint = `game.owl.tools.${a.tool}`;
    bench.className = 'tray';
    bench.innerHTML = Object.keys(G.tools).map(t => `<button type="button" class="tool" data-tool="${t}"><span class="ico">${Art.icon(t)}</span><strong data-t="game.tools.${t}.name"></strong><small data-t="game.tools.${t}.use"></small></button>`).join('');
    fresh(bench); bench.querySelectorAll('.tool').forEach(b => { b.onclick = () => useTool(b); });
    fitPatient(); Sound.voice(name); idle = 0;
    announce(at + '.name', at + '.problem', 'game.owl.chooseTool');
    bench.querySelector('.tool').focus({ preventScroll: true });
  }
  function fitPatient() {
    const pics = bed.querySelector('.pics'); if (!patient || !pics || !bed.clientHeight) return;
    const s = pics.size, k = Math.min(bed.clientWidth * .9 / s.w, bed.clientHeight * .92 / s.h);
    pics.style.transform = `scale(${k})`; pics.style.left = (bed.clientWidth - s.w) / 2 + 'px';
    bed.style.setProperty('--w', s.w * k + 'px');
  }
  function useTool(b) {
    if (phase !== 'tool') return;
    const tool = b.dataset.tool; Sound.start(); idle = 0;
    if (tool !== G.animals[patient].tool) {
      wrong++; Sound.nudge(); again(b, 'no'); owlSays('game.owl.wrongTool');
      later(() => { if (phase === 'tool') giveHint(); }, 2600);
      return;
    }
    setPhase('check'); Sound.right(); owlSays(`game.owl.tools.${tool}`);
    bench.querySelectorAll('.tool').forEach(x => { x.disabled = true; x.classList.remove('glow'); x.classList.toggle('chosen', x === b); });
    const c = document.createElement('div'); c.className = 'check ' + tool;
    c.innerHTML = tool === 'thermometer' ? Art.svg(70, 220, Art.R(17, 6, 36, 160, 18, '#fff', 'stroke="#5a4f9e" stroke-width="6"') + Art.E(35, 184, 29, 29, '#f0785f', 'stroke="#5a4f9e" stroke-width="6"') + '<rect class="rise" x="28" y="40" width="14" height="130" rx="7" fill="#f0785f"/>')
      : tool === 'stethoscope' ? '<i></i><i></i>' + Art.icon('heart') : Art.icon('magnifier');
    bed.append(c);
    if (tool === 'stethoscope') [250, 950].forEach(ms => later(() => Sound.thump(60), ms)); else Sound.scan();
    later(treat, 1900);
  }
  function treat() {
    const kind = G.animals[patient].treatment, at = `game.treatments.${kind}`, c = bed.querySelector('.check'); if (c) c.remove();
    setPhase('play'); hint = `game.owl.treatments.${kind}`; idle = 0;
    bench.className = 'play ' + kind; bench.textContent = '';
    put($('#who'), at + '.action'); put($('#words'), at + '.how'); put($('#tip .txt'), hint); announce(at + '.name', at + '.how');
    stopPlay = Play[kind](bench, patient, { nudge: owlSays, done: better });
    labels(); fitPatient();
  }
  function better() {
    if (!inClinic) return;
    const who = patient, at = `game.animals.${who}`;
    stopPlay(); stopPlay = () => {};
    done = Math.max(done, NAMES.indexOf(who) + 1); store();
    setPhase('thanks'); bench.className = 'fact';
    bed.querySelector('.pics').dataset.mood = 'happy'; Art.setPic(bed.querySelector('.vet'), 'assets/hailey/happy.webp');
    bench.innerHTML = `<h3 data-t="game.factLabel"></h3><p data-t="${at}.fact"></p><button type="button" class="btn big" data-t="ui.next"></button>`;
    fresh(bench); put($('#who'), at + '.name'); put($('#words'), at + '.thanks'); put($('#tip .txt'), 'game.owl.wellDone');
    announce('game.owl.wellDone', at + '.thanks', 'game.factLabel', at + '.fact');
    fitPatient(); Sound.cheer(); setTimeout(() => Sound.voice(who), 900); hop(bed.querySelector('.pics')); Play.sparkle(bed);
    const n = bench.querySelector('.btn');
    n.onclick = () => { closeClinic(); if (who === 'whale') curtain(() => finale(true)); else starRises(who); };
    n.focus({ preventScroll: true });
  }
  function closeClinic() {
    visitNo++; stopPlay(); stopPlay = () => {}; inClinic = false; patient = null; phase = ''; clinic.hidden = true; bench.textContent = '';
    guard(); idle = 0; H.tx = H.x; H.ty = H.y; world.focus({ preventScroll: true });
  }
  $('#leave').onclick = () => { if (phase === 'thanks') bench.querySelector('.btn').click(); else { closeClinic(); Sound.click(); } };

  // a star flies up from the animal and draws its picture in the sky
  function starRises(name) {
    drawSky(name); mark(); pose('happy'); holdPose = performance.now() + 2600; hop(beast[name].pics);
    const con = sky.querySelector(`[data-con="${name}"]`), light = () => { con.classList.add('lit', 'drawing'); Sound.star(); };
    const s = $('#stage').getBoundingClientRect(), f = document.createElement('i'); f.className = 'rising'; f.innerHTML = Art.icon('star'); $('#stage').append(f);
    const p = e => { const r = e.getBoundingClientRect(); return `translate(${clamp(r.left + r.width / 2 - s.left, 20, s.width - 20) - 24}px,${r.top + r.height * .4 - s.top - 24}px)`; };
    if (calm.matches || !f.animate) { f.remove(); light(); } else {
      const a = p(beast[name].el), b = p(con);
      f.animate([{ transform: a + ' scale(.4)' }, { transform: a + ' translateY(-60px) scale(1.5)', offset: .35 }, { transform: b + ' scale(.5) rotate(300deg)' }], { duration: 1300, easing: 'ease-in-out', fill: 'forwards' });
      setTimeout(() => { f.remove(); light(); }, 1280);
    }
    setTimeout(() => {
      if (inClinic || overlay()) return;
      if (target()) { Sound.beep(); beepAt = 0; owlSays('game.owl.chooseAnimal'); } else if (done < TOTAL) { Sound.open(); owlSays(`game.areaOpened.${areaOf(done)}`); }
    }, 2900);
  }

  // ================================================================ moving between places
  const wipe = $('#wipe'); wipe.innerHTML = '<i></i>'.repeat(7); let busy = false;
  function curtain(fn) {                                       // clouds roll over, the place changes, clouds roll away
    if (busy) return; busy = true;
    const ms = calm.matches ? 120 : 640;
    wipe.className = 'shut'; setTimeout(() => { fn(); wipe.className = 'open'; setTimeout(() => { wipe.className = ''; busy = false; }, ms); }, ms);
  }
  function travel(a) { if (isOpen(a)) { Sound.click(); curtain(() => { area = a; store(); enter(); }); } }
  function enter() {
    ['#map', '#help', '#title', '#finale', '#confirm'].forEach(s => { $(s).hidden = true; }); guard();
    H.face = 1; goal = null; build(); running = true; Sound.music(area); idle = 0; world.focus({ preventScroll: true });
    setTimeout(() => {
      if (inClinic || overlay()) return;
      const t = target(); owlSays(done === 0 ? 'game.owl.welcome' : t && done % 3 === 0 ? `game.areaOpened.${area}` : t ? 'game.owl.chooseAnimal' : done < TOTAL ? `game.areaOpened.${areaOf(done)}` : 'game.owl.wellDone');
    }, 700);
  }
  const overlay = () => ['#map', '#help', '#title', '#finale', '#confirm'].some(s => !$(s).hidden);
  function guard() {                                           // only the topmost layer can be reached with the keyboard
    const layers = ['#confirm', '#help', '#map', '#finale', '#title', '#clinic'], top = layers.find(s => !$(s).hidden);
    layers.forEach(s => { $(s).inert = s !== top; }); world.inert = $('#hud').inert = !!top; keys = {};
  }
  const cameFrom = {};
  function sheet(id, focus) { cameFrom[id] = document.activeElement; $(id).hidden = false; guard(); $(focus).focus({ preventScroll: true }); Sound.start(); Sound.click(); }
  function shut(id) { $(id).hidden = true; guard(); Sound.click(); idle = 0; const r = cameFrom[id]; (r && r.isConnected && r.offsetParent ? r : world).focus({ preventScroll: true }); }

  function drawMap() {
    $('#places').innerHTML = AREAS.map(a => {
      const open = isOpen(a);
      return `<button type="button" class="place${running && a === area ? ' here-now' : ''}" data-go="${a}" ${open ? '' : 'aria-disabled="true"'}><span class="cons">${inArea(a).map(n => Art.constellation(n, NAMES.indexOf(n) < done)).join('')}</span><span class="isle"><img data-scene="${a}" alt="">${open ? '' : `<span class="zz">${Art.icon('zzz')}</span>`}</span><strong data-t="game.areas.${a}"></strong>${open ? '' : '<small data-t="ui.locked"></small>'}</button>`;
    }).join('');
    backdrops($('#places')); fresh($('#places'));
    $$('.place').forEach(b => { b.onclick = () => { if (isOpen(b.dataset.go)) travel(b.dataset.go); else { again(b, 'no'); Sound.nudge(); announce('game.owl.locked'); } }; });
  }
  const backdrops = box => box.querySelectorAll('img[data-scene]').forEach(i => { if (!i.src) Art.setPic(i, Art.sceneSrc(i.dataset.scene)); });
  $('#open-map').onclick = $('#finale-map').onclick = () => { drawMap(); sheet('#map', '#map-close'); };
  $('#open-help').onclick = $('#title-help').onclick = () => sheet('#help', '#help-close');
  $('#map-close').onclick = () => shut('#map'); $('#help-close').onclick = () => shut('#help'); $('#no').onclick = () => shut('#confirm');
  $$('.ask-over').forEach(b => { b.onclick = () => sheet('#confirm', '#no'); });
  $('#yes').onclick = () => curtain(() => { done = 0; area = 'savanna'; store(); enter(); });
  $('#start').onclick = () => {
    Sound.start(); Sound.click();
    curtain(() => {
      if (done >= TOTAL) { $('#title').hidden = true; finale(); return; }
      enter(); if (debug.clinic && target()) { openClinic(target()); if (debug.clinic === 'play') treat(); }
    });
  };

  // ================================================================ title and finale
  function title() {
    const girl = Art.hailey('wave'); girl.className = 'girl'; $('#title .cast').replaceChildren(girl, moods('owl', 260, 'happy', true));
    backdrops($('#title')); $('#title').hidden = false; guard(); counts(); labels();
  }
  function finale(first) {
    running = false; $('#finale').hidden = false; guard(); backdrops($('#finale')); Sound.music('zoo');
    $('#finale .stars').innerHTML = NAMES.map(n => Art.constellation(n, true)).join('');
    crowd(); announce('game.allHelped.title', 'game.allHelped.text'); $('#finale h2').focus({ preventScroll: true });
    if (first) { Sound.cheer(); setTimeout(() => Sound.voice('whale'), 1200); setTimeout(Sound.star, 2600); }
  }
  // rows from back to front, each [name, place across 0 to 1]
  const ROWS = {
    wide: [[['giraffe', .12], ['polarbear', .33], ['elephant', .62], ['flamingo', .88]], [['lion', .2], ['sloth', .42], ['seal', .78], ['owl', .93]], [['redpanda', .08], ['penguin', .31], ['frog', .53], ['otter', .67]]],
    slim: [[['giraffe', .2], ['elephant', .62]], [['flamingo', .1], ['polarbear', .43], ['lion', .84]], [['sloth', .18], ['seal', .54], ['redpanda', .87]], [['penguin', .11], ['frog', .37], ['otter', .62], ['owl', .88]]],
  };
  function crowd() {
    const box = $('#finale .crowd'), w = box.clientWidth, h = box.clientHeight, slim = w < 520 && w < h * 1.6, rows = slim ? ROWS.slim : ROWS.wide;
    const u = Math.min(w / (slim ? 3.7 : 6), h / (slim ? 4.6 : 3.1)), gap = slim ? .15 : .13; box.textContent = '';
    const place = (name, x, y, z, size = u) => {
      const b = document.createElement('button'), p = moods(name, size, 'happy', true), s = p.size;
      b.type = 'button'; b.className = 'animal'; b.append(p); if (G.animals[name]) b.dataset.ta = `game.animals.${name}.name`; else { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
      b.style.cssText = `left:${x * w - s.w / 2}px;top:${y - s.h}px;width:${s.w}px;height:${s.h}px;z-index:${z};--i:${Math.round(x * 10) % 3}`;
      b.onclick = () => { Sound.start(); Sound.voice(name); hop(p); if (G.animals[name]) announce(`game.animals.${name}.fact`); };
      box.append(b); return [b, s];
    };
    // the whale sings in the sky: over the words on a big screen, over the others on a phone
    const roomy = !slim && h > 560;
    place('whale', roomy ? -.33 : slim ? .62 : .5, h * (slim ? .2 : roomy ? .36 : .4), 0, roomy ? Math.min(w * .5, h * .55) / 3.2 : slim ? u * .6 : u * .8)[0].classList.add('sings');
    rows.forEach((r, i) => r.forEach(([n, x]) => {
      const [b, s] = place(n, x, h * (1 - (rows.length - 1 - i) * gap) - 4, 10 + i);
      if (n !== 'elephant') return;
      const z = Art.hailey('asleep'), t = u * .8, zz = document.createElement('span'); zz.className = 'zz'; zz.innerHTML = Art.icon('zzz');
z.className = 'sleeper'; z.style.cssText = `width:${t * .77}px;height:${t}px;left:${s.w * .5 - t * .4}px;top:${-t * .72}px`; b.prepend(z); b.append(zz);
    }));
    labels();
  }

  // ================================================================ start
  $('#how').innerHTML = G.howTo.map((_, i) => `<li data-t="game.howTo.${i}"></li>`).join('');
  $$('[data-ico]').forEach(e => { e.innerHTML = Art.icon(e.dataset.ico); });
  Site.onChange(() => { labels(); counts(); document.title = Site.t('game.title'); if (spoken.length) announce(...spoken); });
  let sizing; addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(() => { if (running) build(true); fitPatient(); if (!$('#finale').hidden) crowd(); }, 120); });
  document.addEventListener('DOMContentLoaded', () => { load(); title(); requestAnimationFrame(frame); });
})();
