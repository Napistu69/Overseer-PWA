const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeMarkdown, renderMarkdown } = require('../../static/js/voices-sanitize.js');

function assertNoActiveHtml(html, sample) {
  const leftover = html.replace(/<\/?(?:p|h[1-3]|ul|li|strong|em|code|a)\b[^>]*>/g, '');
  assert.equal(leftover.includes('<'), false, sample + ' -> ' + html);
  assert.equal(/<a\b[^>]*href="javascript:/i.test(html), false, sample);
}

test('escapes script blocks so they cannot parse as HTML', () => {
  const html = renderMarkdown('Hello <script>alert(1)</script> **world**');
  assertNoActiveHtml(html, 'script');
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /<strong>world<\/strong>/);
  assert.match(html, /Hello/);
});

test('escapes tags, handlers, and non-http links', () => {
  const samples = [
    '<img src=x onerror=alert(1)>',
    '<iframe src="https://evil.example"></iframe>',
    '<a href="javascript:alert(1)">x</a>',
    '<div onclick="alert(1)">click</div>',
    '<svg onload=alert(1)>',
    '[click](javascript:alert(1))',
    '<scr<script>ipt>alert(1)</script>',
    '</script\t\n bar>',
    '<style>body{background:url("javascript:alert(1)")}</style>',
  ];
  for (const sample of samples) {
    assertNoActiveHtml(renderMarkdown(sample), sample);
  }
});

test('unclosed tags are escaped', () => {
  const opened = renderMarkdown('see <script>alert(1)');
  assertNoActiveHtml(opened, 'opened');
  assert.match(opened, /&lt;script&gt;/);
  const broken = renderMarkdown('see <script');
  assert.match(broken, /&lt;script/);
});

test('renders a small markdown subset after escaping', () => {
  const html = renderMarkdown('# Title\n\n- one\n- *two*\n\nSee [archive](https://overseer.ae/voices/) and `code`.');
  assert.match(html, /<h1>Title<\/h1>/);
  assert.match(html, /<li>one<\/li>/);
  assert.match(html, /<em>two<\/em>/);
  assert.match(html, /<a href="https:\/\/overseer.ae\/voices\/" rel="noopener noreferrer">archive<\/a>/);
  assert.match(html, /<code>code<\/code>/);
});

test('sanitizeMarkdown escapes angle brackets and quotes', () => {
  const cleaned = sanitizeMarkdown('before <div onclick="alert(1)"> after');
  assert.equal(cleaned.includes('<'), false);
  assert.equal(cleaned.includes('"'), false);
  assert.match(cleaned, /&lt;div onclick=&quot;alert\(1\)&quot;&gt;/);
});
