// Finds which words changed, by comparing each removed line with the added line that is closest.
/* exported findHunkChanges, splitIntoBlocks */

const MIN_SIMILARITY = 0.5;
// Comparing everything in a huge rewrite would freeze the page: then line 1 goes with line 1
const MAX_LINE_PAIRS = 900;
const MAX_WORDS = 300;

const splitWords = (text) => text.match(/\w+|\s+|[^\w\s]/g) ?? [];

/** Unchanged lines one by one, and each group of removed and added lines together. */
function splitIntoBlocks(lines) {
  const blocks = [];
  for (const line of lines) {
    const block = blocks.at(-1);
    if (line.kind === 'same') {
      blocks.push({ same: line });
    } else if (block?.[line.kind] && !(line.kind === 'removed' && block.added.length > 0)) {
      block[line.kind].push(line);
    } else {
      blocks.push({ removed: [], added: [], [line.kind]: [line] });
    }
  }
  return blocks;
}

function measureSharedWords(words, otherWords) {
  const lengths = Array.from(
    { length: words.length + 1 },
    () => new Uint32Array(otherWords.length + 1),
  );
  for (let row = words.length - 1; row >= 0; row--) {
    for (let column = otherWords.length - 1; column >= 0; column--) {
      lengths[row][column] =
        words[row] === otherWords[column]
          ? lengths[row + 1][column + 1] + words[row].trim().length
          : Math.max(lengths[row + 1][column], lengths[row][column + 1]);
    }
  }
  return lengths;
}

function findSharedWords(words, otherWords, lengths) {
  const shared = { own: new Set(), other: new Set() };
  let row = 0;
  let column = 0;
  while (row < words.length && column < otherWords.length) {
    if (words[row] === otherWords[column]) {
      shared.own.add(row++);
      shared.other.add(column++);
    } else if (lengths[row + 1][column] >= lengths[row][column + 1]) {
      row++;
    } else {
      column++;
    }
  }
  return shared;
}

const countInk = (text) => text.replace(/\s/g, '').length;

function compareLines(removed, added) {
  const words = splitWords(removed.text);
  const otherWords = splitWords(added.text);
  if (words.length > MAX_WORDS || otherWords.length > MAX_WORDS) {
    return null;
  }
  const lengths = measureSharedWords(words, otherWords);
  const longest = Math.max(countInk(removed.text), countInk(added.text), 1);
  const similarity = lengths[0][0] / longest;
  return similarity < MIN_SIMILARITY
    ? null
    : { removed, added, words, otherWords, lengths, similarity };
}

// In the order of the file, so that two pairs never cross
function pairClosestLines({ removed, added }) {
  const isHuge = removed.length * added.length > MAX_LINE_PAIRS;
  const pairs = [];
  let firstFree = 0;
  removed.forEach((line, index) => {
    const start = isHuge ? index : firstFree;
    const candidates = added.slice(start, isHuge ? index + 1 : undefined);
    const best = candidates
      .map((candidate) => compareLines(line, candidate))
      .reduce(
        (one, other) => ((other?.similarity ?? 0) > (one?.similarity ?? 0) ? other : one),
        null,
      );
    if (best) {
      pairs.push(best);
      firstFree = added.indexOf(best.added) + 1;
    }
  });
  return pairs;
}

// Spaces between two changed words are part of the change
function findChangedRanges(words, sharedIndexes) {
  const ranges = [];
  let position = 0;
  let canExtend = false;
  words.forEach((word, index) => {
    const end = position + word.length;
    const isSpace = word.trim() === '';
    if (!isSpace && !sharedIndexes.has(index)) {
      if (canExtend) {
        ranges.at(-1).end = end;
      } else {
        ranges.push({ start: position, end });
      }
      canExtend = true;
    } else if (!isSpace) {
      canExtend = false;
    }
    position = end;
  });
  return ranges;
}

function findWholeLine({ text }) {
  const start = text.length - text.trimStart().length;
  const end = text.trimEnd().length;
  return start < end ? [{ start, end }] : [];
}

/** The changed parts of each line: always inside an edited line, and by choice on whole lines. */
function findHunkChanges(lines, { added: marksAdded, removed: marksRemoved }) {
  const changes = new Map();
  for (const block of splitIntoBlocks(lines).filter(({ same }) => !same)) {
    for (const { removed, added, words, otherWords, lengths } of pairClosestLines(block)) {
      const shared = findSharedWords(words, otherWords, lengths);
      changes.set(removed, findChangedRanges(words, shared.own));
      changes.set(added, findChangedRanges(otherWords, shared.other));
    }
    const wholeLines = [
      ...(marksRemoved ? block.removed : []),
      ...(marksAdded ? block.added : []),
    ].filter((line) => !changes.has(line));
    wholeLines.forEach((line) => changes.set(line, findWholeLine(line)));
  }
  return changes;
}
