import type { Line } from '../hosts/types';

export interface Range {
  start: number;
  end: number;
}

export type Block =
  | { same: Line; removed?: undefined; added?: undefined }
  | { same?: undefined; removed: Line[]; added: Line[] };

type ChangedLines = Pick<Exclude<Block, { same: Line }>, 'removed' | 'added'>;

// Finds which words changed, by comparing each removed line with the added line that is closest.

const MIN_SIMILARITY = 0.5;
// Comparing everything in a huge rewrite would freeze the page: then line 1 goes with line 1
const MAX_LINE_PAIRS = 900;
const MAX_WORDS = 300;

const splitWords = (text: string) => text.match(/\w+|\s+|[^\w\s]/g) ?? [];
// A name is often several words together, as in findRoute or find_route
const splitName = (name: string) => name.match(/\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+|\d+|./gu) ?? [];

/** Unchanged lines one by one, and each group of removed and added lines together. */
export function splitIntoBlocks(lines: Line[]): Block[] {
  const blocks: Block[] = [];
  for (const line of lines) {
    const block = blocks.at(-1);
    if (line.kind === 'same') {
      blocks.push({ same: line });
    } else if (block?.removed && !(line.kind === 'removed' && block.added.length > 0)) {
      block[line.kind].push(line);
    } else {
      blocks.push({ removed: [], added: [], [line.kind]: [line] });
    }
  }
  return blocks;
}

// For each pair of positions, how many characters the words after them can share
function measureSharedWords(words: string[], otherWords: string[]) {
  const width = otherWords.length + 1;
  const lengths = new Uint32Array((words.length + 1) * width);
  const read = (row: number, column: number) => lengths[row * width + column] ?? 0;
  for (let row = words.length - 1; row >= 0; row--) {
    for (let column = otherWords.length - 1; column >= 0; column--) {
      const word = words[row] ?? '';
      lengths[row * width + column] =
        word === otherWords[column]
          ? read(row + 1, column + 1) + word.trim().length
          : Math.max(read(row + 1, column), read(row, column + 1));
    }
  }
  return read;
}

function findSharedWords({
  words,
  otherWords,
  readLength,
}: Pick<Comparison, 'words' | 'otherWords' | 'readLength'>) {
  const own = new Set<number>();
  const other = new Set<number>();
  let row = 0;
  let column = 0;
  while (row < words.length && column < otherWords.length) {
    if (words[row] === otherWords[column]) {
      own.add(row++);
      other.add(column++);
    } else if (readLength(row + 1, column) >= readLength(row, column + 1)) {
      row++;
    } else {
      column++;
    }
  }
  return { own, other };
}

interface Comparison {
  removed: Line;
  added: Line;
  words: string[];
  otherWords: string[];
  readLength: ReturnType<typeof measureSharedWords>;
  similarity: number;
}

const countInk = (text: string) => text.replace(/\s/g, '').length;

function compareLines(removed: Line, added: Line): Comparison | null {
  const words = splitWords(removed.text);
  const otherWords = splitWords(added.text);
  if (words.length > MAX_WORDS || otherWords.length > MAX_WORDS) {
    return null;
  }
  const readLength = measureSharedWords(words, otherWords);
  const longest = Math.max(countInk(removed.text), countInk(added.text), 1);
  const similarity = readLength(0, 0) / longest;
  return similarity < MIN_SIMILARITY
    ? null
    : { removed, added, words, otherWords, readLength, similarity };
}

// In the order of the file, so that two pairs never cross
function pairClosestLines({ removed, added }: ChangedLines): Comparison[] {
  const isHuge = removed.length * added.length > MAX_LINE_PAIRS;
  const pairs: Comparison[] = [];
  let firstFree = 0;
  removed.forEach((line, index) => {
    const candidates = isHuge ? added.slice(index, index + 1) : added.slice(firstFree);
    const [best] = candidates
      .flatMap((candidate) => compareLines(line, candidate) ?? [])
      .sort((one, other) => other.similarity - one.similarity);
    if (best) {
      pairs.push(best);
      firstFree = added.indexOf(best.added) + 1;
    }
  });
  return pairs;
}

// Spaces between two changed words are part of the change
function findChangedRanges(words: string[], sharedIndexes: Set<number>): Range[] {
  const ranges: Range[] = [];
  let openRange: Range | null = null;
  let position = 0;
  words.forEach((word, index) => {
    const end = position + word.length;
    const isSpace = word.trim() === '';
    if (!isSpace && sharedIndexes.has(index)) {
      openRange = null;
    } else if (!isSpace && openRange) {
      openRange.end = end;
    } else if (!isSpace) {
      openRange = { start: position, end };
      ranges.push(openRange);
    }
    position = end;
  });
  return ranges;
}

/** The folders that both paths start with. */
export function findSharedFolder(oldPath: string, path: string): string {
  const folders = path.split('/').slice(0, -1);
  const oldFolders = oldPath.split('/').slice(0, -1);
  const firstChange = folders.findIndex((folder, index) => folder !== oldFolders[index]);
  const shared = firstChange === -1 ? folders : folders.slice(0, firstChange);
  return shared.map((folder) => `${folder}/`).join('');
}

/** The words of a file name that went away, and those that came. */
export function findNameChanges(
  oldName: string,
  name: string,
): { removed: Range[]; added: Range[] } {
  const words = splitName(oldName);
  const otherWords = splitName(name);
  const readLength = measureSharedWords(words, otherWords);
  const shared = findSharedWords({ words, otherWords, readLength });
  return {
    removed: findChangedRanges(words, shared.own),
    added: findChangedRanges(otherWords, shared.other),
  };
}

function findWholeLine({ text }: Line): Range[] {
  const start = text.length - text.trimStart().length;
  const end = text.trimEnd().length;
  return start < end ? [{ start, end }] : [];
}

/** The changed parts of each line: always inside an edited line, and by choice on whole lines. */
export function findHunkChanges(
  lines: Line[],
  marks: { added: boolean; removed: boolean },
): Map<Line, Range[]> {
  const changes = new Map<Line, Range[]>();
  for (const block of splitIntoBlocks(lines)) {
    if (block.same) {
      continue;
    }
    for (const pair of pairClosestLines(block)) {
      const shared = findSharedWords(pair);
      changes.set(pair.removed, findChangedRanges(pair.words, shared.own));
      changes.set(pair.added, findChangedRanges(pair.otherWords, shared.other));
    }
    [...(marks.removed ? block.removed : []), ...(marks.added ? block.added : [])]
      .filter((line) => !changes.has(line))
      .forEach((line) => changes.set(line, findWholeLine(line)));
  }
  return changes;
}
