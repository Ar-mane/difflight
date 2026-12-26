import { GITLAB } from './gitlab-selectors';

interface Block {
  removed: Element[];
  added: Element[];
}

export function readRow(row: Element) {
  const removedCell = row.querySelector(GITLAB.removedCodeCell);
  const addedCell = row.querySelector(GITLAB.addedCodeCell);
  const changedCell = removedCell ?? addedCell;
  return {
    removedCell,
    addedCell,
    isChanged: changedCell !== null,
    isSideBySide:
      row.matches(GITLAB.sideBySideRow) || Boolean(changedCell?.matches(GITLAB.sideBySideCell)),
    isHunkHeader: row.querySelector(GITLAB.hunkHeader) !== null,
  };
}

type Row = ReturnType<typeof readRow>;

// Inline view lists removed lines, then added ones: a removed line after an added one is a new
// change. Side by side, both are on the same row, so the order says nothing.
function startsNewBlock(row: Row, currentBlock: Block | null): currentBlock is null {
  if (!currentBlock) {
    return true;
  }
  return !row.isSideBySide && row.removedCell !== null && currentBlock.added.length > 0;
}

export function groupIntoBlocks(rows: Row[]): Block[] {
  const blocks: Block[] = [];
  let currentBlock: Block | null = null;
  for (const row of rows) {
    if (!row.isChanged) {
      currentBlock = null;
      continue;
    }
    if (startsNewBlock(row, currentBlock)) {
      currentBlock = { removed: [], added: [] };
      blocks.push(currentBlock);
    }
    if (row.removedCell) {
      currentBlock.removed.push(row.removedCell);
    }
    if (row.addedCell) {
      currentBlock.added.push(row.addedCell);
    }
  }
  return blocks;
}

export function isPartlyChanged(rows: Row[]) {
  const hasUnchangedLine = rows.some((row) => !row.isChanged && !row.isHunkHeader);
  const hasAddedLine = rows.some((row) => row.addedCell);
  const hasRemovedLine = rows.some((row) => row.removedCell);
  return hasUnchangedLine || (hasAddedLine && hasRemovedLine);
}
