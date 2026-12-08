/* Three companions and three tools, the same three for every visitor on a
   given UTC date. The pick is ArchiveInsights.selectThreads, the same day
   seed and shuffle as Insights from the Archive, with a count of three.
   That swap is an instant replace. It has no animation, so
   prefers-reduced-motion does not change the set, matching the archive
   section. The pool is the anchors Hugo already rendered. This script
   clones those nodes. It does not read DOM text and write it back as HTML
   or as an href. */
(function (root) {
  var COUNT = 3;

  function mountOne(gridId, poolId, nowMs) {
    var insights = root.ArchiveInsights;
    if (!insights || typeof insights.selectThreads !== 'function') return;
    var grid = document.getElementById(gridId);
    var poolEl = document.getElementById(poolId);
    if (!grid || !poolEl) return;
    var anchors = poolEl.querySelectorAll('a.showcase-link');
    var items = [];
    for (var i = 0; i < anchors.length; i++) {
      var href = anchors[i].getAttribute('href');
      if (typeof href !== 'string' || !href) continue;
      items.push({ url: href, node: anchors[i] });
    }
    var picked = insights.selectThreads(items, nowMs == null ? Date.now() : nowMs, COUNT);
    if (picked.length !== COUNT) return;
    var frag = document.createDocumentFragment();
    for (var k = 0; k < picked.length; k++) {
      var node = picked[k] && picked[k].node;
      if (!node || typeof node.cloneNode !== 'function') return;
      frag.appendChild(node.cloneNode(true));
    }
    while (grid.firstChild) grid.removeChild(grid.firstChild);
    grid.appendChild(frag);
    grid.setAttribute('data-state', 'ready');
    grid.setAttribute('data-utc-day', String(insights.utcDayNumber(nowMs == null ? Date.now() : nowMs)));
  }

  function mount(options) {
    var nowMs = options && options.nowMs;
    mountOne('companion-showcase', 'companion-showcase-pool', nowMs);
    mountOne('tools-showcase', 'tools-showcase-pool', nowMs);
  }

  root.VillageShowcase = { mount: mount, count: COUNT };
  if (typeof document === 'undefined') return;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mount(); });
  } else {
    mount();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
