const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeMarkdown, renderMarkdown } = require('../../static/js/voices-sanitize.js');

test('strips script blocks and event-handler tags before render', () => {
  const html = renderMarkdown('Hello <script>alert(1)</script> **world**');
  assert.equal(html.includes('<script'), false);
  assert.equal(html.includes('alert(1)'), false);
  assert.match(html, /<strong>world<\/strong>/);
  assert.match(html, /Hello/);
});

test('strips image handlers, iframes, and javascript links', () => {
  const samples = [
    '<img src=x onerror=alert(1)>',
    '<iframe src="https://evil.example"></iframe>',
    '<a href="javascript:alert(1)">x</a>',
    '<div onclick="alert(1)">click</div>',
    '<svg onload=alert(1)>',
    '[click](javascript:alert(1))',
  ];
  for (const sample of samples) {
    const html = renderMarkdown(sample);
    assert.equal(/<script/i.test(html), false, sample);
    assert.equal(/\son\w+\s*=/i.test(html), false, sample);
    assert.equal(/javascript:/i.test(html), false, sample);
    assert.equal(/<iframe/i.test(html), false, sample);
    assert.equal(/<img/i.test(html), false, sample);
    assert.equal(/<svg/i.test(html), false, sample);
  }
});

test('unclosed tags are escaped instead of parsed', () => {
  const opened = renderMarkdown('see <script>alert(1)');
  assert.equal(opened.includes('<script'), false);
  const broken = renderMarkdown('see <script');
  assert.equal(broken.includes('<script'), false);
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

test('sanitizeMarkdown removes a raw handler even outside a tag', () => {
  const cleaned = sanitizeMarkdown('before onclick="alert(1)" after');
  assert.equal(/onclick/i.test(cleaned), false);
});
