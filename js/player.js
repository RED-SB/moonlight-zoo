// The animation page: a small video player with captions in the reader's language.
(() => {
  const $ = id => document.getElementById(id);
  const player = $('player'), film = $('film'), poster = $('poster'), seek = $('seek');
  const line = $('caption').firstElementChild;
  const MISSING = {
    en: 'The animation isn\'t here yet. Hailey must have dozed off! You can read the story while she naps.',
    zh: '动画还没有准备好，Hailey大概又睡着了。先去读读故事吧！',
  };
  const POSTER = { en: 'Hailey and the Moonlight Zoo, the animation', zh: '动画：Hailey和月光动物园' };
  const ICON = {
    play: 'M16 9.5c0-2.6 2.8-4.1 5-2.8l19 14.5a3.4 3.4 0 0 1 0 5.6L21 41.300c-2.200 1.300-5-.2-5-2.800z',
    pause: 'M13 8h5a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3zM30 8h5a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z',
    replay: 'M24 7a17 17 0 1 1-16.300 12.100 3 3 0 0 1 5.800 1.700A11 11 0 1 0 24 13v4.500a2 2 0 0 1-3.300 1.500l-9-7.500a2 2 0 0 1 0-3l9-7.500A2 2 0 0 1 24 2.500z',
    soundOn: 'M6 18h7l10-8.500a2 2 0 0 1 3.300 1.500v26a2 2 0 0 1-3.300 1.500L13 30H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM32 16a2 2 0 0 1 3-2.500 16 16 0 0 1 0 21 2 2 0 0 1-3-2.500 12 12 0 0 0 0-16z',
    soundOff: 'M6 18h7l10-8.500a2 2 0 0 1 3.300 1.500v26a2 2 0 0 1-3.300 1.500L13 30H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM31.200 19.800l2.600-2.600 4.200 4.200 4.200-4.200 2.600 2.600-4.200 4.200 4.200 4.200-2.600 2.600-4.200-4.200-4.200 4.200-2.600-2.600 4.200-4.200z',
    captions: 'M9 9h30a5 5 0 0 1 5 5v18a5 5 0 0 1-5 5H27l-8 6a1.500 1.500 0 0 1-2.500-1.200V37H9a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5zM11 18v3.500h26V18zM11 25.500V29h17v-3.500z',
    full: 'M7 7h13v5h-8v8H7zM28 7h13v13h-5v-8h-8zM7 28h5v8h8v5H7zM36 28h5v13H28v-5h8z',
    small: 'M15 7h5v13H7v-5h8zM28 7h5v8h8v5H28zM7 28h13v13h-5v-8H7zM28 28h13v5h-8v8h-5z',
  };

  // Every caption with its time from the start of the film, and where each scene begins.
  let total = 0;
  const lines = [], scenes = [];
  WORDS.story.forEach(s => {
    scenes.push({ at: total, s });
    s.captions.forEach(c => lines.push({ at: total + c.at, c }));
    total += s.seconds;
  });
  const lastBefore = (list, t) => list.filter(x => x.at <= t + .02).pop() || list[0];

  let missing = false, dragging = false, resume = false;
  let captions = Site.read('captions') !== '0';
  const length = () => (isFinite(film.duration) && film.duration) || total;

  $('marks').innerHTML = scenes.slice(1).map(x => `<b style="left:${x.at / total * 100}%"></b>`).join('');

  /* ----- drawing ----- */
  function showTime() {
    const t = film.currentTime || 0, scene = lastBefore(scenes, t).s;
    if (!dragging) seek.value = t;
    seek.style.setProperty('--t', seek.value / seek.max);
    seek.parentElement.style.setProperty('--t', seek.value / seek.max);
    $('time').textContent = scene.watch;
    const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    seek.setAttribute('aria-valuetext', `${Site.t(scene.title)}, ${clock(t)} / ${clock(length())}`);
    const text = captions && !missing && player.dataset.state !== 'ready' ? Site.t(lastBefore(lines, t).c) : '';
    if (line.textContent !== text) line.textContent = text;
  }
  function key(id, icon, word) {
    const b = $(id);
    b.querySelector('path').setAttribute('d', ICON[icon]);
    b.querySelector('span').textContent = Site.t('ui.' + word);
  }
  function draw() {
    const state = missing ? 'missing' : film.ended ? 'ended' : !film.paused ? 'playing' : film.currentTime > 0 ? 'paused' : 'ready';
    player.dataset.state = state;
    const act = state === 'ended' ? 'replay' : state === 'playing' ? 'pause' : 'play';
    key('play', act, act);
    $('big-icon').setAttribute('d', ICON[act]);
    $('big').setAttribute('aria-label', Site.t('ui.' + act));
    film.muted = Site.muted;
    key('sound', Site.muted ? 'soundOff' : 'soundOn', Site.muted ? 'soundOn' : 'soundOff');
    key('captions', 'captions', captions ? 'captionsOff' : 'captionsOn');
    player.classList.toggle('no-captions', !captions);
    key('full', isFull() ? 'small' : 'full', isFull() ? 'exitFullscreen' : 'fullscreen');
    $('note').hidden = !missing;
    $('note').textContent = missing ? Site.t(MISSING) : '';
    [$('big'), $('play'), $('sound'), $('captions'), seek].forEach(e => { e.disabled = missing; });
    showTime();
  }

  /* ----- playing ----- */
  function toggle() {
    if (missing) return;
    if (film.paused || film.ended) { const p = film.play(); if (p) p.catch(() => {}); } else film.pause();
  }
  $('big').onclick = $('play').onclick = toggle;
  film.onclick = toggle;
  $('sound').onclick = () => Site.setMuted(!Site.muted);
  $('captions').onclick = () => { captions = !captions; Site.save('captions', captions ? '1' : '0'); draw(); };
  ['play', 'pause', 'ended', 'seeked', 'loadedmetadata'].forEach(e => film.addEventListener(e, () => {
    seek.max = length();
    draw();
    if (e === 'play') tick();
  }));
  film.addEventListener('timeupdate', showTime);
  function tick() { if (!film.paused) { showTime(); requestAnimationFrame(tick); } }

  seek.max = total;
  seek.oninput = () => {
    if (!dragging && !film.paused) { resume = true; film.pause(); }
    dragging = true;
    film.currentTime = +seek.value;
    showTime();
  };
  seek.onchange = () => { dragging = false; if (resume) { resume = false; toggle(); } draw(); };

  // The film not being there yet is fine: say so kindly.
  function gone() { missing = true; draw(); }
  film.addEventListener('error', gone);
  poster.onerror = () => {
    if (!poster.src.includes('zoo.jpg') && !poster.dataset.tried) { poster.dataset.tried = '1'; poster.src = 'assets/scenes/zoo.jpg'; }
    else poster.classList.add('missing');
  };

  /* ----- full screen: the whole player goes, so captions and buttons come along ----- */
  const native = () => document.fullscreenElement || document.webkitFullscreenElement;
  const isFull = () => !!native() || player.classList.contains('filling');
  function fill(on) { player.classList.toggle('filling', on); document.body.style.overflow = on ? 'hidden' : ''; draw(); }
  $('full').onclick = () => {
    if (native()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (player.classList.contains('filling')) fill(false);
    else {
      const ask = player.requestFullscreen || player.webkitRequestFullscreen;
      if (!ask) return fill(true);              // iPhone: fill the page instead
      const p = ask.call(player);
      if (p && p.catch) p.catch(() => fill(true));
    }
  };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(e => document.addEventListener(e, draw));

  // In full screen the buttons step aside while the film plays and nobody is moving.
  let idle;
  function awake() {
    player.classList.remove('quiet');
    clearTimeout(idle);
    idle = setTimeout(() => { if (isFull() && !film.paused) player.classList.add('quiet'); }, 3000);
  }
  ['pointermove', 'pointerdown', 'keydown'].forEach(e => document.addEventListener(e, awake));
  film.addEventListener('play', awake);
  film.addEventListener('pause', awake);

  addEventListener('keydown', e => {
    if (e.key === 'Escape' && player.classList.contains('filling')) fill(false);
    if (e.key === ' ' && !e.target.closest('button, a, input')) { e.preventDefault(); toggle(); }
  });

  Site.onChange(() => {
    document.title = `${Site.t('ui.animation')} | ${Site.t('ui.storyTitle')}`;
    poster.alt = Site.t(POSTER);
    seek.setAttribute('aria-label', Site.t('ui.animation'));
    draw();
  });
  // Both may have failed before this script ran.
  if (film.error || film.networkState === 3) gone();
  if (poster.complete && !poster.naturalWidth) poster.onerror();
})();
