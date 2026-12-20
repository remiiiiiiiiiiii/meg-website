// Finding 3: Markdown from content must never reach the public site as live HTML.
import test from 'node:test';
import assert from 'node:assert/strict';
import { md, mdi } from '../src/templates/helpers.mjs';
import { render } from '../admin/md.js';
import { safeHref, decodeEntities, markdownProblems } from '../admin/rules.js';

const ATTACKS = [
  '<script>window.__x1=1</script>',
  '<img src=x onerror="window.__x2=1">',
  '[js link](javascript:alert(1))',
  '[js upper](JaVaScRiPt:alert(1))',
  '[js entity](javascript&#58;alert(1))',
  '[js entity hex](&#x6A;avascript:alert(1))',
  '[js colon entity](javascript&colon;alert(1))',
  '[data](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)',
  '[vb](vbscript:msgbox(1))',
  '[proto](//evil.example/x)',
  '<javascript:alert(1)>',
  '![pic](javascript:alert(1))',
  '![pic](https://evil.example/track.gif)',
  '<a href="javascript:void(0)" onclick="window.__x3=1">x</a>',
  '<iframe src="https://example.com"></iframe>',
  '<svg><script>alert(1)</script></svg>',
  '<style>body{display:none}</style>',
  '[t](https://ok.example "x\\" onmouseover=\\"alert(1))',
  '<div>block html</div>',
  '<!-- comment --><b>bold</b>',
  '[ref][1]\n\n[1]: javascript:alert(1)',
];

const ALLOWED_TAGS = new Set(['p', 'a', 'em', 'strong', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'br', 'code', 'pre', 'blockquote', 'hr', 'del']);

// Every tag in the output must be a plain text tag; the only attributes are a safe href (and title, target, rel).
function assertInert(html, source) {
  for (const m of html.matchAll(/<\s*\/?\s*([a-zA-Z][\w-]*)([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    assert.ok(ALLOWED_TAGS.has(tag), `tag <${tag}> from ${JSON.stringify(source)} in ${html}`);
    const attrs = [...m[2].matchAll(/([^\s=]+)\s*=\s*"([^"]*)"/g)];
    const bare = m[2].replace(/([^\s=]+)\s*=\s*"[^"]*"/g, '').trim();
    assert.equal(bare, '', `unquoted attribute text "${bare}" from ${JSON.stringify(source)}`);
    for (const [, name, value] of attrs) {
      assert.ok(['href', 'title', 'target', 'rel'].includes(name), `attribute ${name} from ${JSON.stringify(source)}`);
      if (name === 'href') {
        // What the browser reads after decoding the attribute must itself be a safe address.
        const read = decodeEntities(value);
        assert.equal(safeHref(read), read, `href ${value} from ${JSON.stringify(source)}`);
        assert.doesNotMatch(read, /^\s*(javascript|data|vbscript):/i);
        assert.doesNotMatch(read, /^\/\//);
      }
    }
  }
  assert.doesNotMatch(html, /<\s*(script|iframe|img|svg|style|object|embed)/i, `live HTML from ${JSON.stringify(source)}: ${html}`);
}

test('finding 3: the build renders attack Markdown as inert text, block and inline', () => {
  for (const src of ATTACKS) {
    assertInert(md(src), src);
    assertInert(mdi(src), src);
  }
  const all = ATTACKS.join('\n\n');
  assertInert(md(all), 'all');
});

test('finding 3: raw HTML shows as text, unsafe links keep only their words', () => {
  assert.equal(md('<script>window.__x1=1</script>'), '<p>&lt;script&gt;window.__x1=1&lt;/script&gt;</p>\n');
  assert.equal(mdi('[js link](javascript:alert(1))'), 'js link');
  assert.equal(mdi('[x](javascript&#58;alert(1))'), 'x');
  assert.equal(mdi('![a photo](https://evil.example/t.gif)'), 'a photo');
});

test('finding 3: good links still work and match what the site had before', () => {
  assert.equal(mdi('[HK Phil](https://www.hkphil.org)'), '<a href="https://www.hkphil.org">HK Phil</a>');
  assert.equal(mdi('[get in touch](contact.html)'), '<a href="contact.html">get in touch</a>');
  assert.equal(mdi('[mail](mailto:a@b.co) [call](tel:+85212345678) [top](#top)'),
    '<a href="mailto:a@b.co">mail</a> <a href="tel:+85212345678">call</a> <a href="#top">top</a>');
  assert.equal(mdi('[q](https://a.example/?x=1&y=2)'), '<a href="https://a.example/?x=1&amp;y=2">q</a>');
  assert.equal(md('*Italic* and **bold**'), '<p><em>Italic</em> and <strong>bold</strong></p>\n');
});

test('finding 3: the admin preview follows the same rules', () => {
  for (const src of ATTACKS) assertInert(render(src), src);
  for (const href of ['javascript:alert(1)', 'javascript&#58;alert(1)', 'data:text/html,x', '//evil.example', 'vbscript:x']) {
    assert.doesNotMatch(render(`[x](${href})`), /<a /, href);
    assert.doesNotMatch(mdi(`[x](${href})`), /<a /, href);
  }
  for (const href of ['https://www.hkphil.org', 'contact.html', 'mailto:a@b.co', '#top']) {
    assert.match(render(`[x](${href})`), new RegExp(`href="${href}"`));
    assert.match(mdi(`[x](${href})`), new RegExp(`href="${href}"`));
  }
});

test('finding 3: the validator names HTML and bad links in Markdown', () => {
  assert.equal(markdownProblems('Plain text with [a link](https://ok.example) and <https://auto.example>.').length, 0);
  assert.match(markdownProblems('<script>x</script>')[0], /HTML code/);
  assert.match(markdownProblems('[x](javascript:alert(1))')[0], /won't work/);
  assert.match(markdownProblems('<javascript:alert(1)>')[0], /won't work/);
  assert.match(markdownProblems('[x](schedule)')[0], /won't work/);
  assert.equal(markdownProblems('3 < 4 and 5 > 2').length, 0);
  assert.match(markdownProblems('[ref][1]\n\n[1]: javascript:alert(1)')[0], /won't work/);
  assert.equal(markdownProblems('[ref][1]\n\n[1]: https://ok.example').length, 0);
});

// Review item 1: after an inline <pre, <code, <kbd or <script, marked hands the rest of the text over
// raw. The site build must escape it anyway, and the check before saving must call it HTML.
import fs from 'node:fs';
import { checkContent } from '../api/_lib/content.js';

const RAW_OPENERS = ['pre', 'code', 'kbd', 'script'];
const RAW_ATTACKS = [
  'x <pre> <img/src=x onerror=alert(1)>',
  'Hello <pre title="<https://a.com/"> <img src=x onerror=alert(document.domain) x',
  'Hello <kbd title="<mailto:a@b.co"> <img src=x onerror=alert(document.domain) x',
  'x <script> \\<img/src=x onerror=1> & "q" a > b',
  '- item <kbd> <img src=x onerror=1>\n- two',
  ...RAW_OPENERS.flatMap((tag) => [
    `x <${tag}> <img src=x onerror=1>`,
    `*em <${tag}>* <img src=x onerror=1>`,
    `**strong <${tag}>** <img src=x onerror=1>`,
    `~~del <${tag}>~~ <img src=x onerror=1>`,
    `[label <${tag}>](https://a.example) <img src=x onerror=1>`,
    `[label *em <${tag}>*](contact.html) <svg onload=alert(1)>`,
  ]),
];

test('review 1: text after an inline <pre>, <code>, <kbd> or <script> is escaped on the site', () => {
  for (const src of RAW_ATTACKS) {
    for (const html of [md(src), mdi(src), render(src)]) {
      assertInert(html, src);
      assert.doesNotMatch(html, /<(img|svg)\b/i, `live tag from ${JSON.stringify(src)}: ${html}`);
    }
  }
  assert.equal(md('x <pre> <img/src=x onerror=alert(1)>'), '<p>x &lt;pre&gt; &lt;img/src=x onerror=alert(1)&gt;</p>\n');
  // Escaped text still reads the same as anywhere else: &amp; and &#39; stay as they were typed.
  assert.equal(mdi('<code> it&#39;s Tom &amp; Jerry & "q"'), '&lt;code&gt; it&#39;s Tom &amp; Jerry &amp; &quot;q&quot;');
});

test('review 1: the check before saving finds HTML the way the site build reads it', () => {
  for (const src of RAW_ATTACKS) {
    assert.match(markdownProblems(src).join('\n'), /HTML code/, src);
    assert.match(markdownProblems(src, { inline: true }).join('\n'), /HTML code/, src);
  }
  const bio = JSON.parse(fs.readFileSync('content/biography.json', 'utf8'));
  const bad = { ...bio, body: 'Hello <pre title="<https://a.com/"> <img src=x onerror=alert(document.domain) x' };
  assert.match(checkContent('biography', bad).join('\n'), /biography\.body: has HTML code/);
  const concerts = JSON.parse(fs.readFileSync('content/concerts.json', 'utf8'));
  const intro = { ...concerts, intro: 'See you <kbd title="<mailto:a@b.co"> <img src=x onerror=alert(document.domain) x' };
  assert.match(checkContent('concerts', intro).join('\n'), /concerts\.intro: has HTML code/);
  for (const src of RAW_ATTACKS.filter((s) => !s.includes('\n'))) {
    assert.match(checkContent('concerts', { ...concerts, intro: src }).join('\n'), /concerts\.intro: has HTML code/, src);
    assert.match(checkContent('biography', { ...bio, body: src }).join('\n'), /biography\.body: has HTML code/, src);
  }
  // The content on the site today passes.
  assert.deepEqual(checkContent('biography', bio), []);
  assert.deepEqual(checkContent('concerts', concerts), []);
});

// Review item 3: a link the check accepts is a link on the site, and the other way round.
test('review 3: the check before saving and the site agree on every link', () => {
  const hrefs = [
    'https:///evil.com', 'https:////evil.com', 'http:/evil.com', './a:b', 'a:b', '/contact.html', '../x',
    'https://www.hkphil.org', 'HTTPS://EXAMPLE.COM', 'contact.html', 'album.html#tracks', '#top', 'mailto:a@b.co',
    'tel:+85212345678', 'assets/docs/cv.pdf', 'javascript:alert(1)', 'javascript&#58;alert(1)', '//evil.example',
    'schedule', 'https://a.example/?x=1&amp;y=2',
  ];
  for (const href of hrefs) {
    const src = `[x](${href})`;
    const accepted = markdownProblems(src).length === 0;
    assert.equal(/<a href=/.test(md(src)), accepted, `site and check disagree on ${href}`);
    assert.equal(/<a href=/.test(render(src)), accepted, `preview and check disagree on ${href}`);
  }
  assert.match(markdownProblems('[x](https:///evil.com)')[0], /won't work/);
  assert.equal(safeHref('https:///evil.com'), null);
  assert.match(markdownProblems('[x](./a:b)')[0], /won't work/);
  assert.equal(safeHref('./a:b'), null);
});

test('review 3: harmless text with angle brackets is accepted', () => {
  for (const src of ['Write to <megan@example.com>', 'Sonata in <Bb> major', 'Type `<b>` for bold', '```\n<b>code</b>\n```', '3 < 4 and 5 > 2', 'I <3 Bach']) {
    assert.deepEqual(markdownProblems(src), [], src);
  }
  assert.equal(mdi('Write to <megan@example.com>'), 'Write to <a href="mailto:megan@example.com">megan@example.com</a>');
  assert.equal(mdi('Sonata in <Bb> major'), 'Sonata in &lt;Bb&gt; major');
  assert.equal(mdi('Type `<b>` for bold'), 'Type <code>&lt;b&gt;</code> for bold');
  // Real HTML is still named, wherever it is.
  for (const src of ['in <b>B</b> flat', '<div>x</div>', '<!-- note -->', '*a <span>b</span>*', '<my-widget>', '<Bb class=x>']) {
    assert.match(markdownProblems(src).join('\n'), /HTML code/, src);
  }
});

test('the admin and the site build read Markdown with the same copy of marked', () => {
  const vendored = fs.readFileSync('admin/vendor/marked.esm.js');
  const installed = fs.readFileSync('node_modules/marked/lib/marked.esm.js');
  assert.ok(vendored.equals(installed), 'admin/vendor/marked.esm.js is not node_modules/marked/lib/marked.esm.js: run npm run vendor');
  assert.match(fs.readFileSync('src/templates/helpers.mjs', 'utf8'), /from '\.\.\/\.\.\/admin\/vendor\/marked\.esm\.js'/);
});
