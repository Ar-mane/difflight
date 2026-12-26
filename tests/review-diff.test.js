import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadScripts } from './helpers/load-scripts.js';

const read = loadScripts([
  'vendor/highlight/highlight.min.js',
  'shared/create-element.js',
  'hosts/parse-patch.js',
  'review/quick-look.js',
  'review/syntax.js',
  'review/changed-words.js',
  'review/safe-html.js',
]);
const createFile = read('createFile');

const ALL_MARKS = { added: true, removed: true };
const NO_MARKS = { added: false, removed: false };

function readChanges(patch, marks) {
  const [{ lines }] = createFile({ path: 'a.js', patch: `@@ -1 +1 @@\n${patch}` }).hunks;
  const changes = read('findHunkChanges')(lines, marks);
  return lines.map((line) =>
    [...(changes.get(line) ?? [])].map(({ start, end }) => line.text.slice(start, end)),
  );
}
const plain = (value) => JSON.parse(JSON.stringify(value));

test('marks whole words, as many as there are', () => {
  const patch = '-  return request(items, kind);\n+  return Request(items, Kind);';
  assert.deepEqual(plain(readChanges(patch, NO_MARKS)), [
    ['request', 'kind'],
    ['Request', 'Kind'],
  ]);
});

test('compares a line with the closest one, not with the one in front', () => {
  const patch = '-const total = sum(items);\n+// All the prices\n+const total = sum(prices);';
  assert.deepEqual(plain(readChanges(patch, NO_MARKS)), [['items'], [], ['prices']]);
});

test('marks new and removed lines only when the profile wants it', () => {
  const patch = '-  gone();\n+Something else entirely';
  assert.deepEqual(plain(readChanges(patch, NO_MARKS)), [[], []]);
  assert.deepEqual(plain(readChanges(patch, ALL_MARKS)), [
    ['gone();'],
    ['Something else entirely'],
  ]);
});

test('stays quick on a rewrite of thousands of lines', () => {
  const lines = (sign) => Array.from({ length: 3000 }, (_, index) => `${sign}call(${index})`);
  const start = performance.now();
  readChanges([...lines('-'), ...lines('+')].join('\n'), ALL_MARKS);
  assert.ok(performance.now() - start < 3000);
});

test('colours a comment over several lines, and keeps every character', () => {
  const texts = ['', '  /* one', '   two */ const three = "<b>";'];
  const lines = plain(read('colourLines')(texts, 'js'));
  assert.deepEqual(
    lines.map((segments) => segments.map(({ text }) => text).join('')),
    texts,
  );
  assert.equal(lines[1].at(-1).className, 'hljs-comment');
  assert.equal(lines[2][0].className, 'hljs-comment');
});

test('cuts the coloured code around the changed words', () => {
  const segments = [
    { text: 'const', className: 'k' },
    { text: ' total', className: '' },
  ];
  const ranges = [
    { start: 0, end: 2 },
    { start: 4, end: 7 },
  ];
  assert.deepEqual(
    plain(read('markSegments')(segments, ranges)).map(({ text, isChanged }) => [text, isChanged]),
    [
      ['co', true],
      ['ns', false],
      ['t', true],
      [' t', true],
      ['otal', false],
    ],
  );
});

const readHtml = (html) => read('createSafeContent')(html).innerHTML;

test('drops everything that could act from a comment', () => {
  const html = `<p onclick="x()">Hi<script>x()</script><img src="javascript:x()" onerror="x()">
    <a href="javascript:x()">link</a><iframe src="https://x"></iframe><svg onload="x()"></svg></p>`;
  assert.doesNotMatch(readHtml(html), /script|onclick|onerror|onload|iframe|svg/);
  assert.match(readHtml(html), /<p>Hi/);
});

test('keeps links, late pictures and emojis', () => {
  const html = `<a href="https://a.test/">a</a><img data-src="https://a.test/i.png" src="data:x">
    <gl-emoji>👍</gl-emoji>`;
  assert.match(readHtml(html), /href="https:\/\/a\.test\/" target="_blank" rel="noopener/);
  assert.match(readHtml(html), /src="https:\/\/a\.test\/i\.png"/);
  assert.match(readHtml(html), /👍/);
});

test('shows a suggestion of GitHub as code', () => {
  const html = `<table><tr><td class="blob-num"></td>
    <td class="blob-code-inner blob-code-deletion">  old</td></tr>
    <tr><td class="blob-code-inner blob-code-addition">  new</td></tr></table>`;
  assert.match(
    readHtml(html),
    /<pre class="suggestion"><span class="removed"> {2}old<\/span><span class="added"> {2}new/,
  );
});

const PATCH = '@@ -1 +1 @@\n-a\n+b\n';
const findReason = (file) => read('findQuickReason')(createFile({ patch: PATCH, ...file }));

test('tells which files rarely need a careful read', () => {
  assert.equal(findReason({ path: 'package-lock.json' }), 'lock file');
  assert.equal(findReason({ path: 'vendor/a.js' }), 'third-party');
  assert.equal(findReason({ path: 'a.js', isGenerated: true }), 'generated');
  assert.equal(
    findReason({ path: 'b.js', oldPath: 'a.js', status: 'renamed', patch: '' }),
    'moved',
  );
  assert.equal(findReason({ path: 'a.js' }), null);
  assert.equal(findReason({ path: 'a.js', status: 'renamed' }), null);
});

test('sees changes of spaces, except where they have a meaning', () => {
  const patch = '@@ -1 +1 @@\n-a();\n+  a();\n';
  assert.equal(findReason({ path: 'a.js', patch }), 'whitespace');
  assert.equal(findReason({ path: 'a.py', patch }), null);
});
