import { expect, test } from 'vitest';
import { parsePatch } from '../hosts/parse-patch';
import { findGap, hasHiddenLines, revealFile, revealLines } from './hidden-lines';

// Two lines were added at the top, so the old numbers are two behind
const PATCH = `@@ -1,3 +1,5 @@
+new 1
+new 2
 line 3
 line 4
 line 5
@@ -48,5 +50,5 @@ function end() {
 line 50
-old 51
+line 51
 line 52
 line 53
 line 54
`;
const TEXTS = Array.from({ length: 60 }, (_, index) => `line ${index + 1}`);
const hunks = parsePatch(PATCH);

const readNumbers = (lines: { oldLine: number | null; newLine: number | null }[] = []) => [
  [lines[0]?.oldLine, lines[0]?.newLine],
  [lines.at(-1)?.oldLine, lines.at(-1)?.newLine],
];

test('shows lines after a change or before the next one, with both numbers', () => {
  expect(findGap(hunks, 1).size).toBe(44);
  const [first, second] = revealLines(hunks, TEXTS, { index: 1, direction: 'down' });
  expect(first?.lines.at(-1)).toMatchObject({ text: 'line 25', oldLine: 23, newLine: 25 });
  expect(second).toBe(hunks[1]);
  const [, last] = revealLines(hunks, TEXTS, { index: 1, direction: 'up' });
  expect(last?.lines[0]).toMatchObject({ text: 'line 30', oldLine: 28, newLine: 30 });
});

test('joins two changes once nothing is hidden between them', () => {
  let shown = revealLines(hunks, TEXTS, { index: 1, direction: 'down' });
  shown = revealLines(shown, TEXTS, { index: 1, direction: 'up' });
  shown = revealLines(shown, TEXTS, { index: 1, direction: 'down' });
  expect(shown).toHaveLength(1);
  expect(readNumbers(shown[0]?.lines)).toEqual([
    [null, 1],
    [52, 54],
  ]);
  expect(shown[0]?.lines).toHaveLength(55);
});

test('stops at both ends of the file', () => {
  expect(findGap(hunks, 0).size).toBe(0);
  const shown = revealLines(hunks, TEXTS, { index: 2, direction: 'down' });
  expect(shown[1]?.lines.at(-1)?.text).toBe('line 60');
  expect(findGap(shown, 2, TEXTS.length).size).toBe(0);
  const untilEnd = parsePatch('@@ -7,3 +7,3 @@\n line 7\n-old\n+line 8\n line 9\n');
  expect(findGap(untilEnd, 1).size).toBe(0);
  expect(findGap(untilEnd, 0).size).toBe(6);
});

test('shows the whole file, with its changes in place', () => {
  expect(hasHiddenLines(hunks)).toBe(true);
  const shown = revealFile(hunks, TEXTS);
  expect(shown).toHaveLength(1);
  const lines = shown[0]?.lines ?? [];
  // 60 lines, and the one that was removed
  expect(lines).toHaveLength(61);
  expect(lines.filter(({ newLine }) => newLine).map(({ text }) => text)).toEqual([
    'new 1',
    'new 2',
    ...TEXTS.slice(2),
  ]);
  expect(readNumbers(lines)).toEqual([
    [null, 1],
    [58, 60],
  ]);
  expect(hasHiddenLines(shown, TEXTS.length)).toBe(false);
});

test('shows a file that only moved', () => {
  expect(hasHiddenLines([])).toBe(true);
  expect(readNumbers(revealFile([], TEXTS)[0]?.lines)).toEqual([
    [1, 1],
    [60, 60],
  ]);
});
