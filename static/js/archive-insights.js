/* Insights from the Archive.
   Six threads, the same six for every visitor on a given UTC date.
   The day number is DailySnippet.utcDayNumber — floor(now / 86400000) —
   so this section and the Daily Compendium roll over together at UTC
   midnight. The day is read when the page runs. A precached copy still
   changes days; generate_sw.py stamps CACHE_VERSION on each build so a
   new thread pool is not left behind an old service worker.
   The pool is the anchors Hugo already rendered. This script clones
   those nodes. It does not read DOM text and write it back as HTML
   or as an href. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.ArchiveInsights = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { api.mount(); });
    } else {
      api.mount();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var COUNT = 6;

  function utcDayNumber(nowMs) {
    var shared = globalThis.DailySnippet && globalThis.DailySnippet.utcDayNumber;
    if (typeof shared === 'function' && shared !== utcDayNumber) return shared(nowMs);
    return Math.floor(Number(nowMs) / 86400000);
  }

  function safeThreadUrl(url) {
    if (typeof url !== 'string' || url.charAt(0) !== '/' || url.charAt(1) === '/' || url.charAt(1) === '\\') return '/';
    return url;
  }

  /* Numerical Recipes LCG. The seed is the UTC day, so the shuffle is
     fixed for that day and independent of who loads the page. */
  function lcg(seed) {
    var s = seed >>> 0;
    return function () {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s;
    };
  }

  function selectThreads(threads, nowMs, count) {
    var source = Array.isArray(threads) ? threads : [];
    var want = count == null ? COUNT : count;
    if (want <= 0 || !source.length) return [];
    var seen = Object.create(null);
    var pool = [];
    for (var i = 0; i < source.length; i++) {
      var item = source[i];
      var url = item && item.url;
      if (typeof url !== 'string' || !url || seen[url]) continue;
      seen[url] = true;
      pool.push(item);
    }
    pool.sort(function (a, b) {
      if (a.url < b.url) return -1;
      if (a.url > b.url) return 1;
      return 0;
    });
    var n = pool.length;
    var take = Math.min(want, n);
    if (!take) return [];
    var day = utcDayNumber(nowMs == null ? Date.now() : nowMs);
    var seed = (day + 1) >>> 0;
    if (seed === 0) seed = 1;
    var next = lcg(seed);
    for (var k = 0; k < take; k++) {
      var j = k + (next() % (n - k));
      var tmp = pool[k];
      pool[k] = pool[j];
      pool[j] = tmp;
    }
    return pool.slice(0, take);
  }

  function render(grid, picked) {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < picked.length; i++) {
      var node = picked[i] && picked[i].node;
      if (!node || typeof node.cloneNode !== 'function') return false;
      frag.appendChild(node.cloneNode(true));
    }
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    grid.appendChild(frag);
    return true;
  }

  function mount(options) {
    var opts = options || {};
    var grid = document.getElementById('archive-insights');
    if (!grid) return;
    var poolEl = document.getElementById('archive-thread-pool');
    if (!poolEl) return;
    var anchors = poolEl.querySelectorAll('a.card-link');
    var threads = [];
    for (var i = 0; i < anchors.length; i++) {
      var href = anchors[i].getAttribute('href');
      if (safeThreadUrl(href) !== href) continue;
      threads.push({ url: href, node: anchors[i] });
    }
    var picked = selectThreads(threads, opts.nowMs == null ? Date.now() : opts.nowMs, COUNT);
    if (picked.length !== COUNT) return;
    if (!render(grid, picked)) return;
    grid.setAttribute('data-state', 'ready');
    grid.setAttribute('data-utc-day', String(utcDayNumber(opts.nowMs == null ? Date.now() : opts.nowMs)));
  }

  return {
    utcDayNumber: utcDayNumber,
    selectThreads: selectThreads,
    safeThreadUrl: safeThreadUrl,
    mount: mount
  };
});
