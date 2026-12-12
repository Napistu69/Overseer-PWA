/* Desktop nav collapse. The same file is loaded twice in the nav partial:
   once before the markup, so a saved "collapsed" choice is on <html> before
   the bar paints, and once after, so the buttons can be wired immediately.
   Without this script the bar stays open. Mobile open/close is unchanged. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document !== 'undefined') api.mount();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var KEY = 'tektribe-nav';
  var CORE_KEY = 'tektribe-nav-core';
  var CHRONICLES_KEY = 'tektribe-nav-chronicles';

  function isCollapsedValue(value) {
    return value === 'collapsed';
  }

  /* Preamble and Parts I–X. Anything else is a Core page. */
  function chroniclesPath(path) {
    var p = String(path || '/');
    var cut = p.search(/[?#]/);
    if (cut !== -1) p = p.slice(0, cut);
    if (p.charAt(0) !== '/') p = '/' + p;
    return /^\/preamble(\/|$)/.test(p) || /^\/part([1-9]|10)(\/|$)/.test(p);
  }

  /* The section that holds the current page starts open, so its active link
     is on screen. A saved choice applies only to the other section. */
  function initialSectionOpen(storedValue, defaultOpen, pageInside) {
    if (pageInside) return true;
    if (storedValue === 'open') return true;
    if (storedValue === 'collapsed') return false;
    return !!defaultOpen;
  }

  function readStored(storage, key) {
    try {
      if (!storage) return null;
      return storage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function writeStored(storage, key, open) {
    try {
      if (!storage) return;
      storage.setItem(key, open ? 'open' : 'collapsed');
    } catch (err) {}
  }

  /* Desktop follows the saved choice. Mobile follows the .open class only. */
  function expanded(isDesktop, storedCollapsed, mobileOpen) {
    return isDesktop ? !storedCollapsed : !!mobileOpen;
  }

  /* Block hits only when the stylesheet actually folded the bar. A stale
     nav.css leaves the tiles on screen; inert would make them untappable
     and the bare arrow sits inside that same panel. */
  function trapPointerEvents(stylesReady, isDesktop, storedCollapsed, visuallyCollapsed) {
    return !!(stylesReady && isDesktop && storedCollapsed && visuallyCollapsed);
  }

  function stylesReady() {
    try {
      return getComputedStyle(document.documentElement).getPropertyValue('--nav-collapse').trim() === '1';
    } catch (err) {
      return false;
    }
  }

  function sectionsReady() {
    try {
      return getComputedStyle(document.documentElement).getPropertyValue('--nav-sections').trim() === '1';
    } catch (err) {
      return false;
    }
  }

  function storage() {
    try {
      return window.localStorage;
    } catch (err) {
      return null;
    }
  }

  function sectionPlan() {
    var path = '/';
    try { path = window.location.pathname; } catch (err) {}
    var inChronicles = chroniclesPath(path);
    var store = storage();
    var ready = sectionsReady();
    return {
      ready: ready,
      coreOpen: !ready || initialSectionOpen(readStored(store, CORE_KEY), true, !inChronicles),
      chroniclesOpen: !ready || initialSectionOpen(readStored(store, CHRONICLES_KEY), false, inChronicles)
    };
  }

  function sectionName(section) {
    return section && section.getAttribute('data-nav-section') === 'core'
      ? 'Compendium of The Collective'
      : 'TekTribe Chronicles';
  }

  function setSection(section, open, ready) {
    if (!section) return;
    var show = ready ? !!open : true;
    section.classList.toggle('is-collapsed', !show);
    var btn = section.querySelector('.nav-section-toggle');
    var panel = section.querySelector('.nav-section-panel');
    if (btn) {
      btn.setAttribute('aria-expanded', show ? 'true' : 'false');
      btn.setAttribute('aria-label', (show ? 'Collapse ' : 'Expand ') + sectionName(section));
    }
    if (panel) panel.inert = ready && !show;
    var flag = section.getAttribute('data-nav-section') === 'core'
      ? 'nav-core-collapsed'
      : 'nav-chronicles-collapsed';
    document.documentElement.classList.toggle(flag, ready && !show);
  }

  function applySections() {
    var plan = sectionPlan();
    setSection(document.querySelector('[data-nav-section="core"]'), plan.coreOpen, plan.ready);
    setSection(document.querySelector('[data-nav-section="chronicles"]'), plan.chroniclesOpen, plan.ready);
  }

  /* The fold rule sets --nav-folded the moment the class applies. The row
     height animates for 300ms, so the used grid-template-rows value stays
     large during that transition and cannot be used as the signal. */
  function foldRuleOn() {
    try {
      return getComputedStyle(document.documentElement).getPropertyValue('--nav-folded').trim() === '1';
    } catch (err) {
      return false;
    }
  }

  function barHasClosed() {
    var nav = document.getElementById('main-nav');
    if (!nav || !foldRuleOn()) return false;
    return nav.getBoundingClientRect().height < 2;
  }

  function readCollapsed() {
    try {
      return isCollapsedValue(window.localStorage.getItem(KEY));
    } catch (err) {
      return false;
    }
  }

  function writeCollapsed(collapsed) {
    try {
      window.localStorage.setItem(KEY, collapsed ? 'collapsed' : 'open');
    } catch (err) {}
  }

  function desktop() {
    return window.matchMedia('(min-width: 769px)').matches;
  }

  function ensureState() {
    var html = document.documentElement;
    if (html.getAttribute('data-nav-state') === '1') return;
    html.setAttribute('data-nav-state', '1');
    html.classList.add('nav-js');
    if (stylesReady() && readCollapsed()) html.classList.add('nav-collapsed');
    else html.classList.remove('nav-collapsed');
    var plan = sectionPlan();
    html.classList.toggle('nav-core-collapsed', plan.ready && !plan.coreOpen);
    html.classList.toggle('nav-chronicles-collapsed', plan.ready && !plan.chroniclesOpen);
  }

  function sync() {
    var html = document.documentElement;
    var nav = document.getElementById('main-nav');
    var openBtn = document.querySelector('.menu-toggle');
    var closeBtn = document.querySelector('.nav-collapse');
    var panel = document.querySelector('.nav-panel');
    if (!nav || !openBtn) return;
    var ready = stylesReady();
    var isDesktop = desktop();
    if (!ready) html.classList.remove('nav-collapsed');
    var storedCollapsed = html.classList.contains('nav-collapsed');
    var folded = storedCollapsed && barHasClosed();
    var isExpanded = expanded(isDesktop, storedCollapsed, nav.classList.contains('open'));
    openBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    if (closeBtn) {
      closeBtn.hidden = !ready;
      closeBtn.setAttribute('aria-expanded', isDesktop && ready && !storedCollapsed ? 'true' : 'false');
    }
    if (panel) panel.inert = trapPointerEvents(ready, isDesktop, storedCollapsed, folded);
  }

  function bind() {
    var html = document.documentElement;
    if (html.getAttribute('data-nav-bound') === '1') return true;
    var nav = document.getElementById('main-nav');
    var openBtn = document.querySelector('.menu-toggle');
    var closeBtn = document.querySelector('.nav-collapse');
    if (!nav || !openBtn || !closeBtn) return false;
    html.setAttribute('data-nav-bound', '1');
    applySections();
    sync();
    var toggles = nav.querySelectorAll('.nav-section-toggle');
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].addEventListener('click', function (event) {
        var section = event.currentTarget.closest('.nav-section');
        if (!section || !sectionsReady()) return;
        var open = section.classList.contains('is-collapsed');
        setSection(section, open, true);
        var key = section.getAttribute('data-nav-section') === 'core' ? CORE_KEY : CHRONICLES_KEY;
        writeStored(storage(), key, open);
      });
    }

    new MutationObserver(sync).observe(nav, { attributes: true, attributeFilter: ['class'] });
    nav.addEventListener('transitionend', sync);

    closeBtn.addEventListener('click', function () {
      if (!desktop() || !stylesReady()) return;
      html.classList.add('nav-collapsed');
      if (!foldRuleOn()) {
        html.classList.remove('nav-collapsed');
        sync();
        return;
      }
      writeCollapsed(true);
      sync();
      if (getComputedStyle(openBtn).display !== 'none') openBtn.focus();
    });

    openBtn.addEventListener('click', function () {
      if (desktop()) {
        html.classList.remove('nav-collapsed');
        writeCollapsed(false);
        sync();
        closeBtn.focus();
        return;
      }
      nav.classList.toggle('open');
      sync();
    });

    window.addEventListener('resize', sync);
    return true;
  }

  function mount() {
    if (typeof document === 'undefined') return;
    ensureState();
    if (!bind()) document.addEventListener('DOMContentLoaded', bind);
  }

  return {
    KEY: KEY,
    CORE_KEY: CORE_KEY,
    CHRONICLES_KEY: CHRONICLES_KEY,
    isCollapsedValue: isCollapsedValue,
    expanded: expanded,
    trapPointerEvents: trapPointerEvents,
    chroniclesPath: chroniclesPath,
    initialSectionOpen: initialSectionOpen,
    readStored: readStored,
    writeStored: writeStored,
    mount: mount
  };
});
