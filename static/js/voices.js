/* Tribe Voices page. Posts to the configurable intake and renders only the
   approved feed. Markdown is sanitized before it touches the DOM. */
(function () {
  var DEFAULT_API = 'https://api.overseer.ae/v1';
  var FALLBACK = 'Tribemember Voices intake is not reachable from this browser yet. This page stays readable, and the form opens once the review service is configured. Nothing here is written into the Record or the Readings.';

  function rootEl() {
    return document.getElementById('voices-root');
  }

  function apiBase() {
    var root = rootEl();
    var configured = root && root.getAttribute('data-api');
    return (configured || DEFAULT_API).replace(/\/$/, '');
  }

  function showFallback(message) {
    var panel = document.getElementById('voices-fallback');
    if (!panel) return;
    panel.hidden = false;
    panel.textContent = message || FALLBACK;
  }

  function hideFallback() {
    var panel = document.getElementById('voices-fallback');
    if (panel) panel.hidden = true;
  }

  function renderVoices(voices) {
    var feed = document.getElementById('voices-feed');
    if (!feed) return;
    feed.textContent = '';
    if (!voices.length) {
      var empty = document.createElement('p');
      empty.className = 'voices-empty';
      empty.textContent = 'No approved testimony is published yet. Submissions stay in review until the Weaver releases them.';
      feed.appendChild(empty);
      return;
    }
    var render = (window.TribeVoicesSanitize && window.TribeVoicesSanitize.renderMarkdown) || function () { return ''; };
    voices.forEach(function (voice) {
      var card = document.createElement('article');
      card.className = 'voice-card';
      var kicker = document.createElement('p');
      kicker.className = 'voice-kicker';
      var category = voice.category || 'tribe_voices';
      kicker.textContent = category.replace(/_/g, ' ') + ' · tribe_voices';
      var title = document.createElement('h3');
      title.textContent = voice.title || 'Untitled';
      var by = document.createElement('p');
      by.className = 'voice-by';
      by.textContent = voice.author_handle ? voice.author_handle : 'Pseudonymous';
      var body = document.createElement('div');
      body.className = 'voice-body';
      body.innerHTML = render(voice.body_md || '');
      card.appendChild(kicker);
      card.appendChild(title);
      card.appendChild(by);
      card.appendChild(body);
      feed.appendChild(card);
    });
  }

  function loadFeed() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showFallback(FALLBACK);
      return;
    }
    var signal = (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(8000) : undefined;
    fetch(apiBase() + '/voices', { signal: signal }).then(function (response) {
      if (!response.ok) throw new Error('feed unavailable');
      return response.json();
    }).then(function (payload) {
      var voices = payload && Array.isArray(payload.voices) ? payload.voices : null;
      if (!voices) throw new Error('feed malformed');
      hideFallback();
      renderVoices(voices);
    }).catch(function () {
      showFallback(FALLBACK);
    });
  }

  function bindForm() {
    var form = document.getElementById('voices-form');
    var body = document.getElementById('voices-body');
    var counter = document.getElementById('voices-count');
    var status = document.getElementById('voices-status');
    if (!form || !body) return;

    function updateCount() {
      if (counter) counter.textContent = body.value.length + ' / 5000';
    }
    body.addEventListener('input', updateCount);
    updateCount();

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (status) status.textContent = '';
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        showFallback(FALLBACK);
        if (status) status.textContent = FALLBACK;
        return;
      }
      var payload = {
        category: form.category.value,
        author_handle: form.author_handle.value,
        title: form.title.value,
        body_md: body.value,
        contact_url: form.contact_url.value
      };
      if (payload.body_md.length > 5000) {
        if (status) status.textContent = 'The passage is over the 5,000 character cap.';
        return;
      }
      var signal = (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(8000) : undefined;
      fetch(apiBase() + '/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: signal
      }).then(function (response) {
        if (!response.ok) throw new Error('not accepted');
        return response.json();
      }).then(function () {
        form.reset();
        updateCount();
        if (status) status.textContent = 'Received. It stays pending until the Weaver reviews it.';
      }).catch(function () {
        showFallback(FALLBACK);
        if (status) status.textContent = FALLBACK;
      });
    });
  }

  function mount() {
    if (!rootEl()) return;
    bindForm();
    loadFeed();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
