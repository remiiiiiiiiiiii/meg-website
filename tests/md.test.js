import test from 'node:test';
import assert from 'node:assert/strict';
import { render, wrap, link, safeHref } from '../admin/md.js';
import { fitSize } from '../admin/image.js';
import { to24, from24 } from '../admin/time.js';

test('preview escapes HTML and refuses script links', () => {
  assert.equal(render('<img src=x onerror=alert(1)>'), '<p>&lt;img src=x onerror=alert(1)&gt;</p>');
  assert.doesNotMatch(render('[x](javascript:alert(1))'), /<a /);
  assert.equal(safeHref('javascript:alert(1)'), null);
  assert.equal(safeHref('https://a.b/c?d=1'), 'https://a.b/c?d=1');
  assert.equal(safeHref('contact.html'), 'contact.html');
});

test('preview makes paragraphs, bold, italic and links', () => {
  assert.equal(render('One **two** *three*\n\n[four](https://x.y)'), '<p>One <strong>two</strong> <em>three</em></p><p><a href="https://x.y" target="_blank" rel="noopener">four</a></p>');
  assert.equal(render('a *b*', { inlineOnly: true }), 'a <em>b</em>');
});

test('toolbar helpers wrap the selection', () => {
  assert.deepEqual(wrap('hello world', 6, 11, '**', 'x'), { value: 'hello **world**', start: 8, end: 13 });
  assert.equal(wrap('hi', 2, 2, '*', 'text').value, 'hi*text*');
  assert.equal(link('see here', 4, 8, 'https://a.b').value, 'see [here](https://a.b)');
});

test('photos are fitted to 2400 px on the long edge, never enlarged', () => {
  assert.deepEqual(fitSize(4800, 3200), { width: 2400, height: 1600 });
  assert.deepEqual(fitSize(1000, 500), { width: 1000, height: 500 });
  assert.deepEqual(fitSize(3000, 6000), { width: 1200, height: 2400 });
});

test('time conversion round trips', () => {
  assert.equal(to24('7:30 pm'), '19:30');
  assert.equal(to24('12:00 am'), '00:00');
  assert.equal(from24('19:30'), '7:30 pm');
  assert.equal(from24('00:05'), '12:05 am');
  assert.equal(from24('12:00'), '12:00 pm');
});
