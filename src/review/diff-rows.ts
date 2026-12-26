import type { Hunk, Line, Thread } from '../hosts/types';
import { splitIntoBlocks } from './changed-words';
import type { Layout } from './review.svelte';
import { colourLines, type Segment } from './syntax';

/** One line, or both sides of it when they are side by side. An empty side is `undefined`. */
export type Row = [Line] | [Line | undefined, Line | undefined];

/** The threads under one side of a row, and the line that a new one would be about. */
export interface Discussion {
  threads: Thread[];
  line?: Line;
}

/** Each side is coloured alone, because removed and added lines do not form one text. */
export function colourHunk(lines: Line[], language: string | null): Map<Line, Segment[]> {
  const coloured = new Map<Line, Segment[]>();
  for (const hiddenKind of ['added', 'removed']) {
    const side = lines.filter(({ kind }) => kind !== hiddenKind);
    const segments = colourLines(
      side.map(({ text }) => text),
      language,
    );
    side.forEach((line, index) => coloured.set(line, segments[index] ?? []));
  }
  return coloured;
}

function pairLines(lines: Line[]): Row[] {
  return splitIntoBlocks(lines).flatMap(({ same, removed, added }): Row[] => {
    if (same) {
      return [[same, same]];
    }
    const longest = removed.length > added.length ? removed : added;
    return longest.map((_, index) => [removed[index], added[index]]);
  });
}

export const createRows = (lines: Line[], layout: Layout): Row[] =>
  layout === 'split' ? pairLines(lines) : lines.map((line) => [line]);

function isThreadOnLine({ side, line: number, isOutdated }: Thread, line?: Line): boolean {
  if (isOutdated || !number) {
    return false;
  }
  return number === (side === 'new' ? line?.newLine : line?.oldLine);
}

/** Side by side, a thread goes under its own side. */
export function findDiscussions(row: Row, threads: Thread[]): Discussion[] {
  const threadsOn = (line?: Line) => threads.filter((thread) => isThreadOnLine(thread, line));
  if (row.length === 1) {
    const [line] = row;
    return [{ threads: threadsOn(line), line }];
  }
  const [left, right] = row;
  return [
    {
      threads: threadsOn(left).filter(({ side }) => side === 'old'),
      // On an unchanged line, a new thread is about the new version
      line: left === right ? undefined : left,
    },
    { threads: threadsOn(right).filter(({ side }) => side === 'new'), line: right },
  ];
}

/** Threads on an older version, on the whole file, or on lines that the diff does not show. */
export function findUnplacedThreads(hunks: Hunk[], threads: Thread[]): Thread[] {
  const lines = hunks.flatMap((hunk) => hunk.lines);
  return threads.filter((thread) => !lines.some((line) => isThreadOnLine(thread, line)));
}

export const MAX_DRAWN_LINES = 4000;

export const countLines = (hunks: Hunk[]) =>
  hunks.reduce((sum, { lines }) => sum + lines.length, 0);

export function limitHunks(hunks: Hunk[], maxLines: number): Hunk[] {
  let left = maxLines;
  return hunks.flatMap((hunk) => {
    const isWhole = hunk.lines.length <= left;
    const lines = hunk.lines.slice(0, Math.max(left, 0));
    left -= hunk.lines.length;
    if (isWhole) {
      return [hunk];
    }
    return lines.length > 0 ? [{ ...hunk, lines }] : [];
  });
}

export function describeHunk({ context, lines: [first] }: Hunk): string {
  const start = first?.newLine ?? first?.oldLine ?? 0;
  return context || (start > 1 ? `From line ${start}` : '');
}
