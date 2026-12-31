import type { ChangedFile, Line } from '../hosts/types';

export const MAX_CODE_MATCHES = 100;
// Shorter texts are almost everywhere
const MIN_LENGTH = 3;

/** The added and removed lines that hold a text, whatever its case. */
export function findCode<File extends ChangedFile>(files: File[], text: string) {
  const wanted = text.trim().toLowerCase();
  const matches: { file: File; line: Line }[] = [];
  if (wanted.length < MIN_LENGTH) {
    return matches;
  }
  for (const file of files) {
    const lines = file.hunks.flatMap((hunk) => hunk.lines);
    const found = lines.filter(
      ({ kind, text: code }) => kind !== 'same' && code.toLowerCase().includes(wanted),
    );
    matches.push(...found.map((line) => ({ file, line })));
    if (matches.length >= MAX_CODE_MATCHES) {
      return matches.slice(0, MAX_CODE_MATCHES);
    }
  }
  return matches;
}
