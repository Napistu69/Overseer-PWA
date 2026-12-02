/* Tribe Voices markdown renderer.
   Raw HTML, scripts, and event handlers are stripped before any markup we
   generate is inserted. The only tags in the result are ones this file writes. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TribeVoicesSanitize = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function sanitizeMarkdown(input) {
    var s = String(input == null ? '' : input);
    s = s.replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '');
    s = s.replace(/<\s*style\b[^>]*>[\s\S]*?<\s*\/\s*style\s*>/gi, '');
    s = s.replace(/<\/?[a-zA-Z!][^>]*>/g, '');
    s = s.replace(/\bon[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|\S+)/gi, '');
    s = s.replace(/javascript\s*:/gi, '');
    return s;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderInline(s) {
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/\[([^\]<]+)\]\((https?:\/\/[^\s)]+)\)/g, function (_m, text, href) {
      return '<a href="' + href + '" rel="noopener noreferrer">' + text + '</a>';
    });
    return s;
  }

  function renderMarkdown(input) {
    var clean = escapeHtml(sanitizeMarkdown(input));
    var lines = clean.split(/\r?\n/);
    var html = [];
    var inList = false;
    function closeList() {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
    }
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var heading = /^(#{1,3})\s+(.*)$/.exec(line);
      if (heading) {
        closeList();
        var level = heading[1].length;
        html.push('<h' + level + '>' + renderInline(heading[2]) + '</h' + level + '>');
        continue;
      }
      var item = /^[-*]\s+(.*)$/.exec(line);
      if (item) {
        if (!inList) {
          html.push('<ul>');
          inList = true;
        }
        html.push('<li>' + renderInline(item[1]) + '</li>');
        continue;
      }
      closeList();
      if (line.trim() === '') continue;
      html.push('<p>' + renderInline(line) + '</p>');
    }
    closeList();
    return html.join('');
  }

  return { sanitizeMarkdown: sanitizeMarkdown, renderMarkdown: renderMarkdown };
});
