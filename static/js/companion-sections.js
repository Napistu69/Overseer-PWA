/* Companions page disclosures. Grok Bot, Hermes Desktop, and DeepSeek
   Harness all start closed. A #hash that names a section, its heading, or
   its card panel opens that section. Expand all and Collapse all follow
   the same platform order as the page. */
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

  function platformIdsFrom(root) {
    return Array.prototype.map.call(
      root.querySelectorAll('details.companion-section'),
      function (el) {
        return (el.id || '').replace(/^platform-/, '');
      }
    ).filter(Boolean);
  }

  function currentOpen(root, platformIds) {
    var out = {};
    for (var i = 0; i < platformIds.length; i++) {
      var key = 'platform-' + platformIds[i];
      var el = root.querySelector('#' + key);
      out[key] = !!(el && el.open);
    }
    return out;
  }

  function applyOpen(root, openMap) {
    Object.keys(openMap).forEach(function (key) {
      var el = root.querySelector('#' + key);
      if (el) el.open = !!openMap[key];
    });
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

  function mount() {
    if (typeof document === 'undefined') return;
    var root = document.getElementById('companion-sections');
    if (!root || root.getAttribute('data-bound') === '1') return;
    root.setAttribute('data-bound', '1');

    function run(command) {
      var ids = platformIdsFrom(root);
      applyOpen(root, nextOpen(ids, currentOpen(root, ids), location.hash, command));
    }

    var expand = document.getElementById('companion-expand-all');
    var collapse = document.getElementById('companion-collapse-all');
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
      if (!target || !root.contains(target)) return;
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
