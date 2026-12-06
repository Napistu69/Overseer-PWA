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

  function isCollapsedValue(value) {
    return value === 'collapsed';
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
    sync();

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
    isCollapsedValue: isCollapsedValue,
    expanded: expanded,
    trapPointerEvents: trapPointerEvents,
    mount: mount
  };
});
