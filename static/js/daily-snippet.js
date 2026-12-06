/* Daily Compendium passage.
   The UTC day number picks one entry for every visitor. The JSON is a
   same-origin file precached by sw.js, so a controlled page reads it from
   cache and does not depend on a live API. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DailySnippet = api;
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { api.mount(); });
    } else {
      api.mount();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function utcDayNumber(nowMs) {
    return Math.floor(Number(nowMs) / 86400000);
  }

  function indexFor(nowMs, length) {
    var n = Number(length) || 0;
    if (n <= 0) return 0;
    var day = utcDayNumber(nowMs);
    return ((day % n) + n) % n;
  }

  function selectSnippet(snippets, nowMs) {
    if (!snippets || !snippets.length) return null;
    return snippets[indexFor(nowMs == null ? Date.now() : nowMs, snippets.length)];
  }

  function safeThreadUrl(url) {
    if (typeof url !== 'string' || url.charAt(0) !== '/' || url.charAt(1) === '/') return '/';
    return url;
  }

  function mount(options) {
    var opts = options || {};
    var rootEl = document.getElementById('daily-snippet');
    if (!rootEl) return Promise.resolve();
    var quoteEl = document.getElementById('daily-quote');
    var linkEl = document.getElementById('daily-link');
    var metaEl = document.getElementById('daily-meta');
    var url = opts.url || '/api/daily-snippets.json';
    var nowMs = opts.nowMs == null ? Date.now() : opts.nowMs;
    return fetch(url).then(function (response) {
      if (!response.ok) throw new Error('snippets unavailable');
      return response.json();
    }).then(function (snippets) {
      var entry = selectSnippet(snippets, nowMs);
      if (!entry || !quoteEl || !linkEl) throw new Error('snippets empty');
      quoteEl.textContent = entry.quote || '';
      linkEl.href = safeThreadUrl(entry.thread_url);
      linkEl.textContent = entry.thread_title || 'Read the thread';
      if (metaEl) metaEl.textContent = entry.part || '';
      rootEl.setAttribute('data-state', 'ready');
    }).catch(function () {
      rootEl.setAttribute('data-state', 'unavailable');
      if (quoteEl) {
        quoteEl.textContent = 'The daily passage is stored with the archive. It appears when this page can read the precached passage list.';
      }
    });
  }

  return {
    utcDayNumber: utcDayNumber,
    indexFor: indexFor,
    selectSnippet: selectSnippet,
    safeThreadUrl: safeThreadUrl,
    mount: mount
  };
});
