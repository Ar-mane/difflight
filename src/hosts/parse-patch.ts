import type { ChangedFile, Hunk, Line } from './types';

const HUNK_HEADER = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@ ?(.*)$/;
const LINE_KINDS: Record<string, Line['kind']> = { '+': 'added', '-': 'removed', ' ': 'same' };

function parseHunk([header = '', ...rows]: string[]): Hunk {
  const [, oldStart, newStart, context = ''] = HUNK_HEADER.exec(header) ?? [];
  const next = { old: Number(oldStart), new: Number(newStart) };
  const lines: Line[] = [];
  for (const row of rows) {
    const kind = LINE_KINDS[row.charAt(0)];
    // "\ No newline at end of file", and what follows the last line
    if (!kind) {
      continue;
    }
    const position = { ...next };
    lines.push({
      kind,
      text: row.slice(1).replace(/\r$/, ''),
      oldLine: kind === 'added' ? null : next.old++,
      newLine: kind === 'removed' ? null : next.new++,
      position,
    });
  }
  return { context, lines };
}

export function parsePatch(patch: string): Hunk[] {
  const hunks: string[][] = [];
  for (const row of patch.split('\n')) {
    if (HUNK_HEADER.test(row)) {
      hunks.push([]);
    }
    hunks.at(-1)?.push(row);
  }
  return hunks.map(parseHunk);
}

const countLines = (hunks: Hunk[], kind: Line['kind']) =>
  hunks.flatMap(({ lines }) => lines).filter((line) => line.kind === kind).length;

type FileFacts = Pick<ChangedFile, 'path' | 'patch'> &
  Partial<Pick<ChangedFile, 'oldPath' | 'status' | 'note' | 'isGenerated'>>;

export function createFile(facts: FileFacts): ChangedFile {
  const { path, patch } = facts;
  const hunks = parsePatch(patch);
  const nameStart = path.lastIndexOf('/') + 1;
  return {
    oldPath: path,
    status: 'modified',
    note: '',
    isGenerated: false,
    ...facts,
    name: path.slice(nameStart),
    folder: path.slice(0, nameStart),
    hunks,
    added: countLines(hunks, 'added'),
    removed: countLines(hunks, 'removed'),
  };
}
