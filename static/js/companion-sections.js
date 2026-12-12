/* Folding sections. Companions: Grok Bot, Hermes Desktop, and DeepSeek
   Harness all start closed. TekTools categories start closed too. A #hash
   that names a section, its heading, its panel, or a card inside it opens
   that section. Expand all and Collapse all follow the section order. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document !== 'undefined') api.mount();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function hashId(hash) {
    var raw = String(hash || '');
    if (raw.charAt(0) === '#') raw = raw.slice(1);
    var cut = raw.search(/[?&]/);
    if (cut !== -1) raw = raw.slice(0, cut);
    if (!raw) return '';
    try {
      return decodeURIComponent(raw);
    } catch (err) {
      return raw;
    }
  }

  function memberIds(platformId) {
    return [
      'platform-' + platformId,
      'platform-' + platformId + '-heading',
      'platform-' + platformId + '-panel',
    ];
  }

  /* Every platform starts closed, whatever its place in the data order. */
  function defaultOpen(index) {
    if (typeof index !== 'number') return false;
    return false;
  }

  function sectionIdForHash(hash, platformIds) {
    var id = hashId(hash);
    if (!id) return null;
    var ids = platformIds || [];
    for (var i = 0; i < ids.length; i++) {
      if (memberIds(ids[i]).indexOf(id) !== -1) return 'platform-' + ids[i];
    }
    return null;
  }

  /* command is 'expand', 'collapse', or 'hash'. A hash opens its section
     and leaves every other section as it already is. */
  function nextOpen(platformIds, current, hash, command) {
    var ids = platformIds || [];
    var target = sectionIdForHash(hash, ids);
    var out = {};
    for (var i = 0; i < ids.length; i++) {
      var key = 'platform-' + ids[i];
      var open = current && Object.prototype.hasOwnProperty.call(current, key)
        ? !!current[key]
        : defaultOpen(i);
      if (command === 'expand') open = true;
      else if (command === 'collapse') open = false;
      else if (command === 'hash' && target === key) open = true;
      out[key] = open;
    }
    return out;
  }

  function sectionIdsFrom(root, sectionClass, prefix) {
    var lead = new RegExp('^' + prefix);
    return Array.prototype.map.call(
      root.querySelectorAll('details.' + sectionClass),
      function (el) {
        return (el.id || '').replace(lead, '');
      }
    ).filter(Boolean);
  }

  function currentOpen(foldRoot, sectionIds, prefix) {
    var out = {};
    for (var i = 0; i < sectionIds.length; i++) {
      var key = prefix + sectionIds[i];
      var el = foldRoot.querySelector('#' + key);
      out[key] = !!(el && el.open);
    }
    return out;
  }

  function applyOpen(foldRoot, openState) {
    Object.keys(openState).forEach(function (key) {
      var el = foldRoot.querySelector('#' + key);
      if (el) el.open = !!openState[key];
    });
  }

  /* Tools use the same expand and collapse rules as companions. The hash
     path opens a section with revealTarget, including a #tool- card. */
  function foldOpen(sectionIds, current, command, prefix) {
    if (prefix === 'platform-') return nextOpen(sectionIds, current, '', command);
    var out = {};
    for (var i = 0; i < sectionIds.length; i++) {
      var key = prefix + sectionIds[i];
      var open = current && Object.prototype.hasOwnProperty.call(current, key)
        ? !!current[key]
        : defaultOpen(i);
      if (command === 'expand') open = true;
      else if (command === 'collapse') open = false;
      out[key] = open;
    }
    return out;
  }

  /* Open every details ancestor, including the target when it is a details. */
  function revealTarget(target) {
    var opened = false;
    var node = target;
    while (node) {
      if (node.tagName === 'DETAILS' && !node.open) {
        node.open = true;
        opened = true;
      }
      node = node.parentElement;
    }
    return opened;
  }

  /* Desktop nav is sticky and tall. A hidden mobile drawer reports a
     bottom at or above the viewport, so the offset stays a small gap. */
  function scrollOffset(navBottom) {
    if (typeof navBottom !== 'number' || !(navBottom > 16)) return 16;
    return Math.round(navBottom) + 12;
  }

  function bindFold(opts) {
    var foldRoot = document.getElementById(opts.rootId);
    if (!foldRoot || foldRoot.getAttribute('data-bound') === '1') return;
    foldRoot.setAttribute('data-bound', '1');

    function run(command) {
      var ids = sectionIdsFrom(foldRoot, opts.sectionClass, opts.prefix);
      applyOpen(foldRoot, foldOpen(ids, currentOpen(foldRoot, ids, opts.prefix), command, opts.prefix));
    }

    var expand = document.getElementById(opts.expandId);
    var collapse = document.getElementById(opts.collapseId);
    if (expand) expand.addEventListener('click', function () { run('expand'); });
    if (collapse) collapse.addEventListener('click', function () { run('collapse'); });

    function navBottom() {
      var nav = document.getElementById('main-nav');
      if (!nav || typeof nav.getBoundingClientRect !== 'function') return 0;
      return nav.getBoundingClientRect().bottom;
    }

    function scrollToTarget(target) {
      if (!target || typeof target.getBoundingClientRect !== 'function') return;
      if (typeof window.scrollTo !== 'function') return;
      var y = target.getBoundingClientRect().top + window.pageYOffset - scrollOffset(navBottom());
      window.scrollTo(0, y < 0 ? 0 : y);
    }

    function revealHash() {
      var id = hashId(location.hash);
      if (!id) return;
      var target = document.getElementById(id);
      if (!target || !foldRoot.contains(target)) return;
      revealTarget(target);
      scrollToTarget(target);
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(function () {
          if (hashId(location.hash) !== id) return;
          var again = document.getElementById(id);
          if (again) scrollToTarget(again);
        });
      }
    }

    revealHash();
    window.addEventListener('hashchange', revealHash);
  }

  function mount() {
    if (typeof document === 'undefined') return;
    bindFold({
      rootId: 'companion-sections',
      expandId: 'companion-expand-all',
      collapseId: 'companion-collapse-all',
      sectionClass: 'companion-section',
      prefix: 'platform-',
    });
    bindFold({
      rootId: 'tool-sections',
      expandId: 'tool-expand-all',
      collapseId: 'tool-collapse-all',
      sectionClass: 'tool-section',
      prefix: 'section-',
    });
  }

  return {
    hashId: hashId,
    memberIds: memberIds,
    defaultOpen: defaultOpen,
    sectionIdForHash: sectionIdForHash,
    nextOpen: nextOpen,
    revealTarget: revealTarget,
    scrollOffset: scrollOffset,
    mount: mount,
  };
});
