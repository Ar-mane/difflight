/* exported parsePatch, createFile */

const HUNK_HEADER = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@ ?(.*)$/;
const LINE_KINDS = { '+': 'added', '-': 'removed', ' ': 'same' };

function parseHunk([header, ...rows]) {
  const [, oldStart, newStart, context] = HUNK_HEADER.exec(header);
  let oldLine = Number(oldStart);
  let newLine = Number(newStart);
  const lines = [];
  for (const row of rows) {
    const kind = LINE_KINDS[row[0]];
    // "\ No newline at end of file", and what follows the last line
    if (!kind) {
      continue;
    }
    lines.push({
      kind,
      text: row.slice(1).replace(/\r$/, ''),
      oldLine: kind === 'added' ? null : oldLine++,
      newLine: kind === 'removed' ? null : newLine++,
    });
  }
  return { context, lines };
}

function parsePatch(patch) {
  const hunks = [];
  for (const row of patch.split('\n')) {
    if (HUNK_HEADER.test(row)) {
      hunks.push([]);
    }
    hunks.at(-1)?.push(row);
  }
  return hunks.map(parseHunk);
}

const countLines = (hunks, kind) =>
  hunks.flatMap(({ lines }) => lines).filter((line) => line.kind === kind).length;

/** The same shape for every host: this is all that the review screen knows about a file. */
function createFile({ path, oldPath = path, status, patch, note = '', isGenerated = false }) {
  const hunks = parsePatch(patch);
  const nameStart = path.lastIndexOf('/') + 1;
  return {
    path,
    oldPath,
    name: path.slice(nameStart),
    folder: path.slice(0, nameStart),
    status,
    patch,
    hunks,
    note,
    isGenerated,
    added: countLines(hunks, 'added'),
    removed: countLines(hunks, 'removed'),
  };
}
