/* Mobile menu, copy-e-mail, contact form validation, reveal animation.
   Uses textContent only. Depends on js/i18n.js (window.PortfolioI18n). */
(function () {
  'use strict';

  var I = window.PortfolioI18n;
  function tr(key) { return I ? I.t(key) : key; }

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');

  function setMenu(open) {
    if (!toggle || !nav) { return; }
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) { setMenu(false); }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  /* ---------- Current page in navigation ---------- */
  var page = document.body.getAttribute('data-page');
  var navLinks = document.querySelectorAll('[data-nav]');
  for (var n = 0; n < navLinks.length; n++) {
    if (navLinks[n].getAttribute('data-nav') === page) { navLinks[n].setAttribute('aria-current', 'page'); }
  }

  /* ---------- Status messages (re-translated on language change) ---------- */
  function showStatus(el, key, kind) {
    el.setAttribute('data-key', key);
    el.textContent = tr(key);
    el.className = 'status ' + kind;
  }

  document.addEventListener('languagechange', function () {
    var els = document.querySelectorAll('[data-key]');
    for (var i = 0; i < els.length; i++) { els[i].textContent = tr(els[i].getAttribute('data-key')); }
  });

  /* ---------- Copy e-mail ---------- */
  var copyBtn = document.getElementById('copy-email');
  var copyStatus = document.getElementById('copy-status');
  var emailLink = document.getElementById('email-link');

  function fallbackCopy(text) {
    var previous = document.activeElement;
    try {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.className = 'sr-only';
      document.body.appendChild(area);
      area.select();
      var done = document.execCommand('copy');
      document.body.removeChild(area);
      if (previous && previous.focus) { previous.focus(); }  // keep the keyboard position
      return done;
    } catch (e) { return false; }
  }

  if (copyBtn && copyStatus && emailLink) {
    copyBtn.addEventListener('click', function () {
      var text = emailLink.textContent.trim();
      function ok() { showStatus(copyStatus, 'contact.copied', 'ok'); }
      function fail() { showStatus(copyStatus, 'contact.copyfail', 'err'); }
      function fallback() { if (fallbackCopy(text)) { ok(); } else { fail(); } }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ---------- Contact form (opens the visitor's own mail app) ---------- */
  var form = document.getElementById('contact-form');

  function clean(value, max) {
    // remove control characters (blocks header injection) and limit length
    return String(value).replace(/[\u0000-\u001F\u007F]+/g, ' ').trim().slice(0, max);
  }

  function setError(field, key) {
    var input = form.elements[field];
    var out = form.querySelector('[data-error-for="' + field + '"]');
    if (key) {
      input.setAttribute('aria-invalid', 'true');
      out.setAttribute('data-key', key);
      out.textContent = tr(key);
      out.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      out.removeAttribute('data-key');
      out.textContent = '';
      out.hidden = true;
    }
  }

  if (form) {
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var status = document.getElementById('form-status');
      var name = clean(form.elements.name.value, 60);
      var email = clean(form.elements.email.value, 120);
      var message = String(form.elements.message.value).replace(/\r\n?/g, '\n').trim().slice(0, 500);

      var errors = {
        name: name.length < 2 ? 'form.err.name' : null,
        email: emailPattern.test(email) ? null : 'form.err.email',
        message: message.length < 10 ? 'form.err.msg' : null
      };
      setError('name', errors.name);
      setError('email', errors.email);
      setError('message', errors.message);

      var firstBad = ['name', 'email', 'message'].filter(function (f) { return errors[f]; })[0];
      if (firstBad) {
        status.textContent = '';
        status.removeAttribute('data-key');
        form.elements[firstBad].focus();
        return;
      }

      var target = document.getElementById('email-link').textContent.trim();
      var subject = 'Portfolio message from ' + name;
      var body = message + '\n\n— ' + name + ' (' + email + ')';
      var href = 'mailto:' + target + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      form.setAttribute('data-last-mailto', href);
      showStatus(status, 'form.ok', 'ok');

      var opener = document.createElement('a');
      opener.setAttribute('href', href);
      opener.className = 'sr-only';
      document.body.appendChild(opener);
      opener.click();
      document.body.removeChild(opener);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    for (var r = 0; r < items.length; r++) { observer.observe(items[r]); }
  } else {
    for (var s = 0; s < items.length; s++) { items[s].classList.add('in'); }
  }
})();
