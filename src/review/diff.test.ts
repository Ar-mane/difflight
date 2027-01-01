import { expect, test } from 'vitest';
import type { ChangedFile } from '../hosts/types';
import { createFile } from '../hosts/parse-patch';
import { findHunkChanges, findNameChanges, findSharedFolder } from './changed-words';
import { findQuickReason } from './quick-look';
import { createSafeContent } from './safe-html';
import { colourLines, markSegments } from './syntax';

const ALL_MARKS = { added: true, removed: true };
const NO_MARKS = { added: false, removed: false };

function readChanges(patch: string, marks: { added: boolean; removed: boolean }) {
  const lines = createFile({ path: 'a.js', patch: `@@ -1 +1 @@\n${patch}` }).hunks.flatMap(
    (hunk) => hunk.lines,
  );
  const changes = findHunkChanges(lines, marks);
  return lines.map((line) =>
    [...(changes.get(line) ?? [])].map(({ start, end }) => line.text.slice(start, end)),
  );
}

test('marks whole words, as many as there are', () => {
  const patch = '-  return request(items, kind);\n+  return Request(items, Kind);';
  expect(readChanges(patch, NO_MARKS)).toEqual([
    ['request', 'kind'],
    ['Request', 'Kind'],
  ]);
});

test('marks only the words that changed in the name of a file', () => {
  const readNameChanges = (oldName: string, name: string) => {
    const { removed, added } = findNameChanges(oldName, name);
    return [
      removed.map(({ start, end }) => oldName.slice(start, end)),
      added.map(({ start, end }) => name.slice(start, end)),
    ];
  };
  expect(readNameChanges('order.test.ts', 'invoice.test.ts')).toEqual([['order'], ['invoice']]);
  expect(readNameChanges('findRoute.ts', 'findNewRoute.ts')).toEqual([[], ['New']]);
  expect(readNameChanges('find_route.js', 'find_path.ts')).toEqual([
    ['route', 'js'],
    ['path', 'ts'],
  ]);
  expect(readNameChanges('cart/a.ts', 'a.ts')).toEqual([['cart/'], []]);
});

test('finds the folders that a renamed file did not leave', () => {
  expect(findSharedFolder('src/shop/a.ts', 'src/shop/b.ts')).toBe('src/shop/');
  expect(findSharedFolder('src/shop/a.ts', 'src/shopping/a.ts')).toBe('src/');
  expect(findSharedFolder('src/a.ts', 'src/shop/a.ts')).toBe('src/');
  expect(findSharedFolder('src/shop/a.ts', 'src/a.ts')).toBe('src/');
  expect(findSharedFolder('a.ts', 'b.ts')).toBe('');
});

test('compares a line with the closest one, not with the one in front', () => {
  const patch = '-const total = sum(items);\n+// All the prices\n+const total = sum(prices);';
  expect(readChanges(patch, NO_MARKS)).toEqual([['items'], [], ['prices']]);
});

test('marks new and removed lines only when the settings say so', () => {
  const patch = '-  gone();\n+Something else entirely';
  expect(readChanges(patch, NO_MARKS)).toEqual([[], []]);
  expect(readChanges(patch, ALL_MARKS)).toEqual([['gone();'], ['Something else entirely']]);
});

test('stays quick on a rewrite of thousands of lines', () => {
  const lines = (sign: string) =>
    Array.from({ length: 3000 }, (_, index) => `${sign}call(${index})`);
  const start = performance.now();
  readChanges([...lines('-'), ...lines('+')].join('\n'), ALL_MARKS);
  expect(performance.now() - start < 3000).toBe(true);
});

test('colours a comment over several lines, and keeps every character', () => {
  const texts = ['', '  /* one', '   two */ const three = "<b>";'];
  const lines = colourLines(texts, 'js');
  expect(lines.map((segments) => segments.map(({ text }) => text).join(''))).toEqual(texts);
  expect(lines[1]?.at(-1)?.className).toBe('hljs-comment');
  expect(lines[2]?.[0]?.className).toBe('hljs-comment');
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
  expect(markSegments(segments, ranges).map(({ text, isChanged }) => [text, isChanged])).toEqual([
    ['co', true],
    ['ns', false],
    ['t', true],
    [' t', true],
    ['otal', false],
  ]);
});

function readHtml(html: string) {
  const element = document.createElement('div');
  element.append(createSafeContent(html));
  return element.innerHTML;
}

test('drops everything that could act from a comment', () => {
  const html = `<p onclick="x()">Hi<script>x()</script><img src="javascript:x()" onerror="x()">
    <a href="javascript:x()">link</a><iframe src="https://x"></iframe><svg onload="x()"></svg></p>`;
  expect(readHtml(html)).not.toMatch(/script|onclick|onerror|onload|iframe|svg/);
  expect(readHtml(html)).toMatch(/<p>Hi/);
});

test('keeps links, late pictures and emojis', () => {
  const html = `<a href="https://a.test/">a</a><img data-src="https://a.test/i.png" src="data:x">
    <gl-emoji>👍</gl-emoji>`;
  expect(readHtml(html)).toMatch(/href="https:\/\/a\.test\/" target="_blank" rel="noopener/);
  expect(readHtml(html)).toMatch(/src="https:\/\/a\.test\/i\.png"/);
  expect(readHtml(html)).toMatch(/👍/);
});

test('shows a suggestion of GitHub as code', () => {
  const html = `<table><tr><td class="blob-num"></td>
    <td class="blob-code-inner blob-code-deletion">  old</td></tr>
    <tr><td class="blob-code-inner blob-code-addition">  new</td></tr></table>`;
  expect(readHtml(html)).toMatch(
    /<pre class="suggestion"><span class="removed"> {2}old<\/span><span class="added"> {2}new/,
  );
});

const PATCH = '@@ -1 +1 @@\n-a\n+b\n';
const findReason = (file: Partial<ChangedFile> & { path: string }) =>
  findQuickReason(createFile({ patch: PATCH, ...file }));

test('tells which files rarely need a careful read', () => {
  expect(findReason({ path: 'package-lock.json' })).toBe('lock file');
  expect(findReason({ path: 'vendor/a.js' })).toBe('third-party');
  expect(findReason({ path: 'a.js', isGenerated: true })).toBe('generated');
  expect(findReason({ path: 'b.js', oldPath: 'a.js', status: 'renamed', patch: '' })).toBe('moved');
  expect(findReason({ path: 'a.js' })).toBe(null);
  expect(findReason({ path: 'a.js', status: 'renamed' })).toBe(null);
});

test('sees changes of spaces, except where they have a meaning', () => {
  const patch = '@@ -1 +1 @@\n-a();\n+  a();\n';
  expect(findReason({ path: 'a.js', patch })).toBe('whitespace');
  expect(findReason({ path: 'a.py', patch })).toBe(null);
});
