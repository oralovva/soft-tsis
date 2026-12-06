/* Language detection, switching, persistence and page metadata.
   Uses textContent / setAttribute only (no innerHTML). */
(function () {
  'use strict';

  var SUPPORTED = ['kk', 'ru', 'en'];
  var DEFAULT_LANG = 'en';
  var STORAGE_KEY = 'lang';
  var dict = window.I18N || {};
  var current = DEFAULT_LANG;

  document.documentElement.classList.add('js');

  function isSupported(code) {
    return typeof code === 'string' && SUPPORTED.indexOf(code) !== -1;
  }

  function readStored() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function writeStored(code) {
    try { window.localStorage.setItem(STORAGE_KEY, code); } catch (e) { /* storage blocked: ignore */ }
  }

  function readUrl() {
    try { return new URLSearchParams(window.location.search).get('lang'); } catch (e) { return null; }
  }

  function readBrowser() {
    var code = String(navigator.language || '').slice(0, 2).toLowerCase();
    return isSupported(code) ? code : null;
  }

  function detect() {
    var candidates = [readUrl(), readStored(), readBrowser()];
    for (var i = 0; i < candidates.length; i++) {
      if (isSupported(candidates[i])) { return candidates[i]; }
    }
    return DEFAULT_LANG;
  }

  function t(key, lang) {
    var l = dict[lang || current] || {};
    if (Object.prototype.hasOwnProperty.call(l, key)) { return l[key]; }
    var en = dict[DEFAULT_LANG] || {};
    return Object.prototype.hasOwnProperty.call(en, key) ? en[key] : key;
  }

  function applyAttributes(el) {
    var spec = el.getAttribute('data-i18n-attr');
    if (!spec) { return; }
    spec.split(';').forEach(function (pair) {
      var parts = pair.split(':');
      if (parts.length === 2) { el.setAttribute(parts[0].trim(), t(parts[1].trim())); }
    });
  }

  function updateInternalLinks() {
    var links = document.querySelectorAll('a[data-internal]');
    for (var i = 0; i < links.length; i++) {
      var original = links[i].getAttribute('data-href');
      if (original === null) {
        original = links[i].getAttribute('href');
        links[i].setAttribute('data-href', original);
      }
      var hashIndex = original.indexOf('#');
      var base = hashIndex === -1 ? original : original.slice(0, hashIndex);
      var hash = hashIndex === -1 ? '' : original.slice(hashIndex);
      links[i].setAttribute('href', base + '?lang=' + current + hash);
    }
  }

  function updateUrl() {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('lang', current);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* ignore */ }
  }

  function apply() {
    document.documentElement.setAttribute('lang', current);

    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute('data-i18n'));
    }
    var attrNodes = document.querySelectorAll('[data-i18n-attr]');
    for (var j = 0; j < attrNodes.length; j++) { applyAttributes(attrNodes[j]); }

    var page = document.body.getAttribute('data-page');
    if (page) {
      document.title = t('meta.' + page + '.title');
      var meta = document.querySelector('meta[name="description"]');
      if (meta) { meta.setAttribute('content', t('meta.' + page + '.desc')); }
    }

    var buttons = document.querySelectorAll('.lang-switch button[data-lang]');
    for (var k = 0; k < buttons.length; k++) {
      buttons[k].setAttribute('aria-pressed', String(buttons[k].getAttribute('data-lang') === current));
    }

    updateInternalLinks();
    document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: current } }));
  }

  function setLang(code) {
    if (!isSupported(code)) { return; }
    current = code;
    writeStored(code);
    updateUrl();
    apply();
  }

  function init() {
    current = detect();
    var buttons = document.querySelectorAll('.lang-switch button[data-lang]');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function (event) {
        setLang(event.currentTarget.getAttribute('data-lang'));
      });
    }
    updateUrl();
    apply();
  }

  window.PortfolioI18n = { t: t };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
