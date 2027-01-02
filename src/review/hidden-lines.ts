import type { Hunk, Line } from '../hosts/types';

export const REVEALED_LINES = 20;
// Both sites show three unchanged lines after a change, unless the file ends before
const CONTEXT_LINES = 3;

export type Direction = 'up' | 'down' | 'all';

interface Gap {
  start: Line['position'];
  size: number;
}

const findNext = ({ kind, position }: Line): Line['position'] => ({
  old: position.old + (kind === 'added' ? 0 : 1),
  new: position.new + (kind === 'removed' ? 0 : 1),
});

function reachesEndOfFile({ lines }: Hunk) {
  const context = lines.slice(-CONTEXT_LINES);
  return context.length < CONTEXT_LINES || context.some(({ kind }) => kind !== 'same');
}

/** The hidden lines before a hunk, or after the last one: their number is then only known once
    the file was read. */
export function findGap(hunks: Hunk[], index: number, lineCount = Infinity): Gap {
  const previous = hunks[index - 1];
  const last = previous?.lines.at(-1);
  const next = hunks[index]?.lines[0];
  const start = last ? findNext(last) : { old: 1, new: 1 };
  if (next) {
    return { start, size: next.position.new - start.new };
  }
  const isEnd = !previous || reachesEndOfFile(previous);
  return { start, size: isEnd ? 0 : lineCount - start.new + 1 };
}

const createLines = (texts: string[], start: Gap['start'], numbers: number[]) =>
  numbers.map((newLine): Line => {
    const oldLine = newLine - start.new + start.old;
    const text = texts[newLine - 1] ?? '';
    return { kind: 'same', text, oldLine, newLine, position: { old: oldLine, new: newLine } };
  });

/** Whether the file has more than what its changes show. Before it was read, its end is a guess. */
export const hasHiddenLines = (hunks: Hunk[], lineCount?: number) =>
  hunks.length === 0 ||
  [...hunks.keys(), hunks.length].some((index) => findGap(hunks, index, lineCount).size > 0);

/** Shows more lines of the gap, next to the hunk before it (down) or after it (up). */
export function revealLines(
  hunks: Hunk[],
  texts: string[],
  { index, direction }: { index: number; direction: Direction },
): Hunk[] {
  const { start, size } = findGap(hunks, index, texts.length);
  const count = direction === 'all' ? size : Math.min(size, REVEALED_LINES);
  const from = direction === 'up' ? start.new + size - count : start.new;
  const numbers = Array.from({ length: count }, (_, offset) => from + offset);

  // Without a gap left, both neighbours become one
  const joins = (side: Direction) => count === size || direction === side;
  const before = joins('down') ? hunks.slice(0, index).slice(-1) : [];
  const after = joins('up') ? hunks.slice(index, index + 1) : [];
  const readLines = (neighbours: Hunk[]) => neighbours.flatMap(({ lines }) => lines);
  return hunks.toSpliced(index - before.length, before.length + after.length, {
    context: before[0]?.context ?? '',
    lines: [...readLines(before), ...createLines(texts, start, numbers), ...readLines(after)],
  });
}

/** Shows the whole file, with its changes in place. A file that only moved has none. */
export function revealFile(hunks: Hunk[], texts: string[]): Hunk[] {
  if (hunks.length === 0) {
    const numbers = texts.map((_, index) => index + 1);
    return [{ context: '', lines: createLines(texts, { old: 1, new: 1 }, numbers) }];
  }
  // From the end, so that the places of the gaps before stay the same
  return [...hunks.keys(), hunks.length].reduceRight(
    (shown, index) =>
      findGap(shown, index, texts.length).size > 0
        ? revealLines(shown, texts, { index, direction: 'all' })
        : shown,
    hunks,
  );
}
