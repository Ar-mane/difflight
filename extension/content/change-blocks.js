/* global GITLAB */
/* exported readRow, groupIntoBlocks, isPartlyChanged */

function readRow(row) {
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

// Inline view lists removed lines, then added ones: a removed line after an added one is a new
// change. Side by side, both are on the same row, so the order says nothing.
function startsNewBlock(row, currentBlock) {
  if (!currentBlock) {
    return true;
  }
  return !row.isSideBySide && row.removedCell !== null && currentBlock.added.length > 0;
}

function groupIntoBlocks(rows) {
  const blocks = [];
  let currentBlock = null;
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

function isPartlyChanged(rows) {
  const hasUnchangedLine = rows.some((row) => !row.isChanged && !row.isHunkHeader);
  const hasAddedLine = rows.some((row) => row.addedCell);
  const hasRemovedLine = rows.some((row) => row.removedCell);
  return hasUnchangedLine || (hasAddedLine && hasRemovedLine);
}
