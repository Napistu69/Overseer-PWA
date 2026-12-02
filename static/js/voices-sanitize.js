/* Tribe Voices markdown renderer.
   Every character of the submission is escaped before any markup is added.
   The only tags in the result are the ones this file writes. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TribeVoicesSanitize = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function escapeHtml(input) {
    return String(input == null ? '' : input)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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
    var clean = escapeHtml(input);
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

  return { sanitizeMarkdown: escapeHtml, renderMarkdown: renderMarkdown };
});
