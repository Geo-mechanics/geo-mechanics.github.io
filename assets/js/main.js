/* Energy and Environmental Geomechanics Group — site script */

var LAST_UPDATED = '2026-12-23'; // YYYY-MM-DD, shown in every page footer

(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var lang = root.lang === 'fr' ? 'fr' : 'en';
  var MOBILE_MAX = 860;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasObserver = 'IntersectionObserver' in window;

  var TEXT = {
    en: { updated: 'Last updated: ', locale: 'en-GB', shown: 'publications shown', top: 'Back to top' },
    fr: { updated: 'Dernière mise à jour : ', locale: 'fr-CA', shown: 'publications affichées', top: 'Retour en haut de la page' }
  }[lang];

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function isMobile() { return window.innerWidth <= MOBILE_MAX; }
  function scrollY() { return window.pageYOffset || root.scrollTop; }
  function normalize(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  var scrollHandlers = [];
  function onScroll(fn) { scrollHandlers.push(fn); }
  function initScroll() {
    var ticking = false;
    function run() { scrollHandlers.forEach(function (fn) { fn(); }); ticking = false; }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(run); }
    }, { passive: true });
    run();
  }

  function lastUpdated() {
    var date = new Date(LAST_UPDATED + 'T12:00:00');
    var text = isNaN(date) ? LAST_UPDATED : date.toLocaleDateString(TEXT.locale, { day: 'numeric', month: 'long', year: 'numeric' });
    $$('[data-last-updated]').forEach(function (el) { el.textContent = TEXT.updated + text; });
  }

  function navHeight() {
    var nav = $('.nav');
    if (!nav) return;
    var bar = $('.nav__bar', nav);
    function set() {
      var h = isMobile() && bar ? bar.offsetHeight : nav.offsetHeight;
      root.style.setProperty('--nav-h', h + 'px');
    }
    set();
    if ('ResizeObserver' in window) new ResizeObserver(set).observe(nav);
    else window.addEventListener('resize', set);
  }

  function mobileMenu() {
    var toggle = $('.nav__toggle');
    var menu = doc.getElementById('nav-menu');
    if (!toggle || !menu) return;
    function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }
    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
    }
    toggle.addEventListener('click', function () { setOpen(!isOpen()); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    doc.addEventListener('click', function (e) { if (isOpen() && !e.target.closest('.nav')) setOpen(false); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { setOpen(false); toggle.focus(); }
    });
    window.addEventListener('resize', function () { if (!isMobile()) setOpen(false); });
  }

  function profileCard() {
    var card = $('.profile');
    var toggle = card && $('.profile__toggle', card);
    if (!toggle) return;
    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      card.classList.toggle('is-open', open);
    }
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    window.addEventListener('resize', function () { if (!isMobile()) setOpen(false); });
  }

  function photoFallback() {
    function swap(img) {
      if (!img.parentNode || img.dataset.swapped) return;
      img.dataset.swapped = '1';
      var box = doc.createElement('div');
      box.className = (img.className ? img.className + ' ' : '') + 'avatar';
      box.setAttribute('aria-hidden', 'true');
      box.textContent = img.getAttribute('data-initials') || '';
      img.parentNode.replaceChild(box, img);
    }
    $$('img[data-initials]').forEach(function (img) {
      img.addEventListener('error', function () { swap(img); });
      if (img.complete && img.naturalWidth === 0) swap(img);
    });
  }

  function protectGroupImages() {
    if (!doc.body.hasAttribute('data-protect-images')) return;
    function isGroupImage(target) {
      return target && target.closest && target.closest('.person img');
    }
    ['contextmenu', 'dragstart'].forEach(function (type) {
      doc.addEventListener(type, function (e) {
        if (isGroupImage(e.target)) e.preventDefault();
      });
    });
    doc.addEventListener('copy', function (e) {
      var selection = window.getSelection();
      if (!selection || selection.isCollapsed) return;
      var images = $$('.person img');
      for (var i = 0; i < selection.rangeCount; i++) {
        for (var j = 0; j < images.length; j++) {
          if (selection.getRangeAt(i).intersectsNode(images[j])) {
            e.preventDefault();
            return;
          }
        }
      }
    });
  }

  function reveal() {
    var items = $$('[data-reveal],[data-stagger],[data-pop]');
    if (!items.length) return;
    if (!hasObserver || reduceMotion) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    $$('[data-stagger]').forEach(function (list) {
      Array.prototype.forEach.call(list.children, function (child, i) {
        child.style.transitionDelay = Math.min(i, 8) * 70 + 'ms';
      });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  function timelines() {
    var lists = $$('.timeline');
    if (!lists.length) return;
    function showAll(list) {
      list.style.setProperty('--fill', '100%');
      $$('.timeline__item', list).forEach(function (i) { i.classList.add('is-on'); });
    }
    if (!hasObserver || reduceMotion) { lists.forEach(showAll); return; }
    var visible = [];
    function update(list) {
      var rect = list.getBoundingClientRect();
      var height = rect.height || 1;
      var seen = Math.min(Math.max(window.innerHeight - rect.top, 0), height);
      list.style.setProperty('--fill', (seen / height * 100) + '%');
      $$('.timeline__item', list).forEach(function (item) {
        if (item.getBoundingClientRect().top < window.innerHeight * 0.9) item.classList.add('is-on');
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = visible.indexOf(e.target);
        if (e.isIntersecting && i === -1) { visible.push(e.target); update(e.target); }
        else if (!e.isIntersecting && i !== -1) visible.splice(i, 1);
      });
    }, { threshold: 0.15 });
    lists.forEach(function (l) { io.observe(l); });
    onScroll(function () { visible.forEach(update); });
  }

  function publicationFilter() {
    var input = doc.getElementById('pub-filter');
    if (!input) return;
    var items = $$('.refs li');
    var groups = $$('.pub-year').map(function (g) { return { el: g, items: $$('.refs li', g) }; });
    var none = doc.getElementById('pub-none');
    var count = doc.getElementById('pub-count');
    var index = items.map(function (li) { return normalize(li.textContent); });

    function filter() {
      var q = normalize(input.value.trim());
      var shown = 0;
      items.forEach(function (li, i) {
        var match = !q || index[i].indexOf(q) !== -1;
        li.hidden = !match;
        if (match) shown++;
      });
      groups.forEach(function (g) {
        g.el.hidden = !g.items.some(function (li) { return !li.hidden; });
      });
      if (none) none.hidden = shown !== 0;
      if (count) {
        count.textContent = q ? shown + ' / ' + items.length + ' ' + TEXT.shown : '';
        count.hidden = !q;
      }
    }
    input.addEventListener('input', filter);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) { input.value = ''; filter(); }
    });
  }

  function scrollEffects() {
    if (reduceMotion) return;
    var nav = $('.nav');
    var bar = doc.createElement('div');
    bar.className = 'progress';
    bar.setAttribute('aria-hidden', 'true');
    doc.body.appendChild(bar);
    onScroll(function () {
      var y = scrollY();
      var max = root.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
      if (nav) nav.classList.toggle('is-scrolled', y > 10);
    });
  }

  function backToTop() {
    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'to-top';
    btn.setAttribute('aria-label', TEXT.top);
    btn.title = TEXT.top;
    doc.body.appendChild(btn);
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    onScroll(function () { btn.classList.toggle('is-visible', scrollY() > 600); });
  }

  lastUpdated();
  navHeight();
  mobileMenu();
  profileCard();
  photoFallback();
  protectGroupImages();
  reveal();
  timelines();
  publicationFilter();
  scrollEffects();
  backToTop();
  initScroll();
})();
