// The story page: what the pictures do as you scroll, and the watch that keeps the reader's place.
(() => {
  // What each picture shows, for people who listen to the page.
  const ALT = {
    hero: { en: 'Hailey, a small vet with long dark hair and a pink watch, waves from a zoo in the clouds. A giraffe, an elephant, a lion, a penguin and an owl stand around her.', zh: '云朵上的动物园里，长头发、戴粉色手表的小兽医Hailey在挥手，身边站着长颈鹿、大象、狮子、企鹅和猫头鹰。' },
    birth: { en: 'A little house on a starry night, with animals made of stars looking down at it.', zh: '满天星星的夜里有一座小房子，星星变成的动物们正低头看着它。' },
    bedroom: { en: 'Hailey in her bedroom, with a bandaged teddy bear on one side and a snail on the other.', zh: 'Hailey在卧室里，一边是缠着绷带的玩具熊，一边是一只蜗牛。' },
    owl: { en: 'Hailey in her dark bedroom with a small owl. The owl\'s sore wing gets wrapped up.', zh: '夜晚的卧室里，Hailey和一只小猫头鹰在一起，猫头鹰受伤的翅膀包好了。' },
    path: { en: 'Hailey and the owl walk up a path of moonlight into the clouds.', zh: 'Hailey和猫头鹰沿着月光小路走向云朵。' },
    zoo: { en: 'Hailey at the zoo with a giraffe, a penguin and a lion. One by one, they start to smile.', zh: 'Hailey在动物园里，陪着长颈鹿、企鹅和狮子。它们一个接一个露出了笑容。' },
    whale: { en: 'The great Moon Whale at the lake, with Hailey, the owl and the penguin close beside it. The night slowly grows brighter.', zh: '湖边有一头大大的月亮鲸，Hailey、猫头鹰和企鹅紧紧挨着它。夜色慢慢亮了起来。' },
    home: { en: 'Morning light. Hailey wakes up and looks at her pink watch.', zh: '天亮了，Hailey醒来，看着自己的粉色手表。' },
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.getElementById('site-header');
  const strap = document.getElementById('strap');
  const watch = document.getElementById('watch');
  const face = watch.firstElementChild;
  const clamp = n => Math.max(0, Math.min(1, n));

  // Places the watch can be: the cover, seven scenes, the end.
  const stops = [...document.querySelectorAll('.hero, .scene, .ending')].map(el => ({
    el, stage: el.querySelector('.stage'),
    shows: [...el.querySelectorAll('[data-show]')].map(f => ({ f, rule: f.dataset.show.split(' ') })),
  }));
  const last = stops.length - 1;
  strap.querySelector('ol').innerHTML = WORDS.story.map((s, i) => `<li style="--i:${i + 1}"><a href="#${s.id}"></a></li>`).join('');

  /* ----- the time on the watch ----- */
  const minutes = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
  const clock = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const timeFor = i => {
    if (i > 0) return WORDS.story[Math.min(i, last - 1) - 1].watch;
    const now = new Date();                      // before the story starts it is an ordinary watch
    return clock(now.getHours() * 60 + now.getMinutes());
  };
  let ticking = 0;
  function setTime(to) {
    const from = face.textContent;
    cancelAnimationFrame(ticking);
    if (!from || calm.matches) { face.textContent = to; return; }
    const a = minutes(from), gap = (minutes(to) - a + 1440) % 1440, t0 = performance.now();
    (function tick(now) {                        // the minutes run forward to the next scene
      const k = clamp((now - t0) / 700);
      face.textContent = clock((a + Math.round(gap * (1 - (1 - k) ** 3))) % 1440);
      if (k < 1) ticking = requestAnimationFrame(tick);
    })(t0);
  }

  let audio;
  function beep() {
    if (Site.muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      [0, .16].forEach(d => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d;
        o.frequency.value = 1320;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .01); g.gain.linearRampToValueAtTime(0, t + .1);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .12);
      });
    } catch { /* no sound here: the watch still works */ }
  }

  /* ----- scrolling ----- */
  let here = -1, lastY = scrollY, queued = false;
  function place(i) {
    if (i === here) return;
    const first = here < 0;
    here = i;
    setTime(timeFor(i));
    if (!first) { watch.classList.remove('beep'); void watch.offsetWidth; watch.classList.add('beep'); }
    label();
  }
  function update() {
    queued = false;
    const vh = innerHeight, y = scrollY, eye = vh * .4;
    header.classList.toggle('scrolled', y > 40);
    if (y > lastY + 4 && y > 120) header.classList.add('away');
    else if (y < lastY - 4 || y <= 120) header.classList.remove('away');
    lastY = y;

    const boxes = stops.map(s => s.el.getBoundingClientRect());
    stops.forEach(({ stage, shows }, i) => {
      const b = boxes[i];
      if (!stage || b.bottom < -50 || b.top > vh + 50) return;
      const p = i === 0 ? clamp(-b.top / b.height) : clamp((eye - b.top) / (b.height - vh + eye));
      stage.style.setProperty('--p', calm.matches ? (i ? .5 : 0) : p.toFixed(4));
      shows.forEach(({ f, rule: [a, z] }) => f.classList.toggle('on',
        a === 'step' ? Math.floor(p * 9) % 2 === +z : p >= +a && (p < +z || +z === 1)));
    });

    // how far along the strap: whole numbers are the starts of the scenes
    let at = 0;
    boxes.forEach((b, i) => {
      if (b.top <= eye) at = i + (i < last ? clamp((eye - b.top) / b.height) : 0);
    });
    if (y + vh >= document.documentElement.scrollHeight - 4) at = last;
    strap.style.setProperty('--t', (at / last).toFixed(4));
    place(Math.floor(at));
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  calm.addEventListener('change', queue);
  setInterval(() => { if (here === 0) face.textContent = timeFor(0); }, 20000);

  // Press the watch to go on to the next part; at the end it goes back to the start.
  watch.onclick = () => { beep(); update(); stops[here === last ? 0 : here + 1].el.scrollIntoView(); };

  /* ----- words that are not simple data-t text ----- */
  function label() {
    const next = here + 1;
    const go = here === last ? Site.t('ui.startOver')
      : `${Site.t('ui.next')}: ${next === last ? Site.t('ui.theEnd') : Site.t(WORDS.story[next - 1].title)}`;
    watch.setAttribute('aria-label', go);
    watch.title = go;
    strap.querySelectorAll('a').forEach((a, i) => {
      if (i + 1 === here) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
  }
  function relabel() {
    document.title = Site.t('ui.storyTitle');
    document.querySelector('h1').innerHTML = Site.t('ui.storyTitle').replace('和', '和<wbr>');   // a kind place to break the line
    document.querySelectorAll('[data-alt]').forEach(e => e.setAttribute('aria-label', Site.t(ALT[e.dataset.alt])));
    strap.setAttribute('aria-label', Site.t('ui.story'));
    strap.querySelectorAll('a').forEach((a, i) => {
      a.title = Site.t(WORDS.story[i].title);
      a.setAttribute('aria-label', a.title);
    });
    update();
    label();
  }
  Site.onChange(relabel);   // site.js calls this once when the page is ready, then on every switch
})();
