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
