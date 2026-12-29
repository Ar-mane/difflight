import type { ChangedFile, Line, Thread } from '../hosts/types';
import { hashText } from './hash-text';

export const filePlaceOf = ({ path }: Pick<ChangedFile, 'path'>) => `file:${path}`;

/** With its text: after a new commit, another line can have the same numbers. */
export const linePlaceOf = (
  { path }: Pick<ChangedFile, 'path'>,
  { oldLine, newLine, text }: Line,
) => `line:${path}:${oldLine}:${newLine}:${hashText(text)}`;

/** The lines between two others, whichever comes first. Without a first one, only the last. */
export function findRange(lines: Line[], last: Line, first = last): Line[] {
  const indexes = [lines.indexOf(first), lines.indexOf(last)];
  return lines.slice(Math.min(...indexes), Math.max(...indexes) + 1);
}

export const findFirstLine = (lines: Line[], { first }: Thread) =>
  first ? lines.find((line) => line[`${first.side}Line`] === first.line) : undefined;

const SIGNS = { added: '+', removed: '−', same: '' };
const describeLine = ({ kind, oldLine, newLine }: Line) => `${SIGNS[kind]}${newLine ?? oldLine}`;

// With their signs, because a removed line and an added one often have the same number
export const describeRange = (first: Line, last: Line) =>
  `Lines ${describeLine(first)} to ${describeLine(last)}`;

/** What a suggestion would replace. A site can only replace lines of the new version. */
export function readNewTexts(range: Line[]): string[] | undefined {
  return range.at(-1)?.newLine
    ? range.filter(({ newLine }) => newLine !== null).map(({ text }) => text)
    : undefined;
}
