import type { Settings } from '../lib/settings';
import { groupIntoBlocks, isPartlyChanged, readRow } from './change-blocks';
import { findChangedPart } from './changed-part';
import { GITLAB } from './gitlab-selectors';

// Comparing every pair of lines in a huge rewrite would slow the page down
const MAX_COMPARISONS = 40_000;

const codeElement = (cell: Element) => cell.querySelector('pre') ?? cell;

// Syntax colours split a line into many text nodes, so a part can start in one and end in another
function createTextRange(element: Element, { start, end }: { start: number; end: number }) {
  const range = new Range();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let nodeStart = 0;
  let hasStart = false;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const nodeEnd = nodeStart + node.length;
    if (!hasStart && start < nodeEnd) {
      range.setStart(node, start - nodeStart);
      hasStart = true;
    }
    if (hasStart && end <= nodeEnd) {
      range.setEnd(node, end - nodeStart);
      return range;
    }
    nodeStart = nodeEnd;
  }
  return null;
}

function findRanges(cells: Element[], oppositeCells: Element[]): Range[] {
  const oppositeTexts = oppositeCells.map((cell) => codeElement(cell).textContent ?? '');
  const isHugeBlock = cells.length * oppositeTexts.length > MAX_COMPARISONS;

  const ranges: Range[] = [];
  cells.forEach((cell, index) => {
    const isMarkedByGitlab = cell.querySelector(GITLAB.changedWord) !== null;
    if (isMarkedByGitlab) {
      return;
    }
    const element = codeElement(cell);
    const candidates = isHugeBlock ? oppositeTexts.slice(index, index + 1) : oppositeTexts;
    const changedPart = findChangedPart(element.textContent ?? '', candidates);
    const range = changedPart && createTextRange(element, changedPart);
    if (range) {
      ranges.push(range);
    }
  });
  return ranges;
}

function readRowsOfEachFile() {
  const rowsByFile = Map.groupBy(
    document.querySelectorAll(GITLAB.row),
    (row) => row.closest(GITLAB.file) ?? row.parentElement,
  );
  return [...rowsByFile.values()].map((rows) => rows.map(readRow));
}

export function findChangedText({
  enabled,
  markAdded,
  markRemoved,
  markWholeFiles,
}: Pick<Settings, 'enabled' | 'markAdded' | 'markRemoved' | 'markWholeFiles'>) {
  if (!enabled || !(markAdded || markRemoved)) {
    return { added: [], removed: [] };
  }
  const blocks = readRowsOfEachFile()
    .filter((rows) => markWholeFiles || isPartlyChanged(rows))
    .flatMap(groupIntoBlocks);

  return {
    added: markAdded ? blocks.flatMap((block) => findRanges(block.added, block.removed)) : [],
    removed: markRemoved ? blocks.flatMap((block) => findRanges(block.removed, block.added)) : [],
  };
}
