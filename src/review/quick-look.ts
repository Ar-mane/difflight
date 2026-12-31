import type { ChangedFile, Line } from '../hosts/types';

// Files that rarely need a careful read. When in doubt a file stays out of these lists, because a
// change that nobody reads costs more than a file too many.
const QUICK_PATHS = [
  {
    reason: 'lock file',
    pattern:
      /(^|\/)([^/]+\.lock|package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|packages\.lock\.json|\.terraform\.lock\.hcl|gradle\.lockfile|Package\.resolved|bun\.lockb|go\.sum)$/i,
  },
  { reason: 'snapshot', pattern: /\.snap$|(^|\/)__snapshots__\/|-snapshots\// },
  {
    reason: 'generated',
    pattern:
      /\.min\.(js|css)$|\.(js|css)\.map$|\.pb\.(go|cc|h)$|_pb2(_grpc)?\.pyi?$|\.g\.(dart|cs)$|\.gen\.ts$|[._]generated\.\w+$|(^|\/)(zz_generated[^/]*|__generated__\/.+)$/i,
  },
  { reason: 'third-party', pattern: /(^|\/)(vendor|node_modules)\// },
];

const MEANINGFUL_INDENTATION =
  /\.(py|pyi|ya?ml|haml|slim|pug|sass|styl|coffee|nim|fs|fsx|hs|elm|md|rst|mk)$|(^|\/)makefile$/i;

export const isIndentationMeaningful = ({ path }: ChangedFile) => MEANINGFUL_INDENTATION.test(path);

const removeSpaces = (lines: Line[]) => lines.map(({ text }) => text.replace(/\s/g, '')).join('');

function isOnlyWhitespace(file: ChangedFile) {
  const { hunks } = file;
  if (hunks.length === 0 || isIndentationMeaningful(file)) {
    return false;
  }
  return hunks.every(({ lines }) => {
    const removed = lines.filter(({ kind }) => kind === 'removed');
    const added = lines.filter(({ kind }) => kind === 'added');
    return removeSpaces(removed) === removeSpaces(added);
  });
}

// Only `*` has a meaning. Not turned into a RegExp: a shared profile could make it very slow
function matchesPattern(text: string, pattern: string) {
  const [start = '', ...parts] = pattern.split('*');
  const end = parts.pop();
  if (end === undefined) {
    return text === pattern;
  }
  let position = start.length;
  for (const part of parts) {
    const found = text.indexOf(part, position);
    if (found < 0) {
      return false;
    }
    position = found + part.length;
  }
  return text.startsWith(start) && text.endsWith(end) && text.length - end.length >= position;
}

/** With a "/", a pattern is about the whole path. Without, only about the name of the file. */
export function isInPatterns({ path, name }: ChangedFile, patterns: string) {
  return patterns
    .toLowerCase()
    .split(/[,\n]/)
    .map((pattern) => pattern.trim())
    .filter(Boolean)
    .some((pattern) =>
      matchesPattern((pattern.includes('/') ? path : name).toLowerCase(), pattern),
    );
}

export function findQuickReason(file: ChangedFile): string | null {
  if (file.status === 'renamed' && file.hunks.length === 0 && !file.note) {
    return 'moved';
  }
  if (file.isGenerated) {
    return 'generated';
  }
  if (isOnlyWhitespace(file)) {
    return 'whitespace';
  }
  return QUICK_PATHS.find(({ pattern }) => pattern.test(file.path))?.reason ?? null;
}
