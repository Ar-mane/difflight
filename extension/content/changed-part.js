/* exported findChangedPart */

function countSharedEdges(line, otherLine) {
  const shortest = Math.min(line.length, otherLine.length);
  let start = 0;
  while (start < shortest && line[start] === otherLine[start]) {
    start++;
  }
  let end = 0;
  while (end < shortest - start && line.at(-1 - end) === otherLine.at(-1 - end)) {
    end++;
  }
  return { start, end };
}

function findClosestEdges(line, otherLines) {
  let closest = { start: 0, end: 0 };
  let closestSize = 0;
  for (const otherLine of otherLines) {
    const edges = countSharedEdges(line, otherLine);
    const size = edges.start + edges.end;
    // Under half in common, it is another line and not an edit of this one
    const isSameLineEdited = size * 2 >= Math.min(line.length, otherLine.length);
    if (isSameLineEdited && size > closestSize) {
      closest = edges;
      closestSize = size;
    }
  }
  return closest;
}

// There is one part per line, so a line with two edits gives one wide part
function findChangedPart(text, otherTexts) {
  const line = text.trimEnd();
  const edges = findClosestEdges(
    line,
    otherTexts.map((otherText) => otherText.trimEnd()),
  );

  const end = line.length - edges.end;
  let { start } = edges;
  while (start < end && /\s/.test(line[start])) {
    start++;
  }
  return start < end ? { start, end } : null;
}
