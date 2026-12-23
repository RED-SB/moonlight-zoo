// Shared by every page: language, sound preference and the top menu. Load words.js first. Works from file:// (no modules, no fetch).
// <body data-page="story|game|animation"> gets the menu in <header id="site-header"></header>.
// Any element with data-t="ui.playGame" (a path into WORDS) is filled in the current language and refreshed on a switch.
(() => {
  const read = k => { try { return localStorage.getItem('hailey.' + k); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem('hailey.' + k, v); } catch { /* private window: just don't remember */ } };
  const listeners = [];
  const Site = window.Site = {
    read, save,
    lang: read('lang') || ((navigator.language || 'en').startsWith('zh') ? 'zh' : 'en'),
    muted: read('muted') === '1',
    // Site.t('ui.play') or Site.t({ en, zh }); vars fill {n}-style blanks
    t(x, vars = {}) {
      const w = typeof x === 'string' ? x.split('.').reduce((o, k) => o && o[k], WORDS) : x;
      return ((w && w[Site.lang]) || '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
    },
    onChange(fn) { listeners.push(fn); },              // called after a language or sound change
    setLang(l) { Site.lang = l; save('lang', l); refresh(); },
    setMuted(m) { Site.muted = m; save('muted', m ? '1' : '0'); refresh(); },
  };
  function refresh() {
    document.documentElement.lang = Site.lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = Site.t(e.dataset.t); });
    header();
    listeners.forEach(fn => fn());
  }
  function header() {
    const h = document.getElementById('site-header');
    if (!h) return;
    const focus = document.activeElement && document.activeElement.id;
    const page = document.body.dataset.page;
    const link = (id, href, key) => `<a href="${href}"${id === page ? ' aria-current="page"' : ''}>${Site.t(key)}</a>`;
    h.innerHTML = `<a class="brand" href="index.html">Hailey</a>
      <nav>${link('story', 'index.html', 'ui.story')}${link('game', 'game.html', 'ui.game')}${link('animation', 'animation.html', 'ui.animation')}</nav>
      <div class="switches"><button id="sound-switch" type="button">${Site.t(Site.muted ? 'ui.soundOn' : 'ui.soundOff')}</button>
      <button id="lang-switch" type="button" lang="${Site.lang === 'zh' ? 'en' : 'zh-CN'}">${Site.t('ui.language')}</button></div>`;
    h.querySelector('#lang-switch').onclick = () => Site.setLang(Site.lang === 'zh' ? 'en' : 'zh');
    h.querySelector('#sound-switch').onclick = () => Site.setMuted(!Site.muted);
    if (focus === 'lang-switch' || focus === 'sound-switch') document.getElementById(focus).focus();
  }
  document.addEventListener('DOMContentLoaded', refresh);
})();
