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
      /\.min\.(js|css)$|\.(js|css)\.map$|\.pb\.(go|cc|h)$|_pb2(_grpc)?\.pyi?$|\.g\.(dart|cs)$|[._]generated\.\w+$|(^|\/)(zz_generated[^/]*|__generated__\/.+)$/i,
  },
  { reason: 'third-party', pattern: /(^|\/)(vendor|node_modules)\// },
];

const MEANINGFUL_INDENTATION =
  /\.(py|pyi|ya?ml|haml|slim|pug|sass|styl|coffee|nim|fs|fsx|hs|elm|md|rst|mk)$|(^|\/)makefile$/i;

const removeSpaces = (lines: Line[]) => lines.map(({ text }) => text.replace(/\s/g, '')).join('');

function isOnlyWhitespace({ path, hunks }: ChangedFile) {
  if (hunks.length === 0 || MEANINGFUL_INDENTATION.test(path)) {
    return false;
  }
  return hunks.every(({ lines }) => {
    const removed = lines.filter(({ kind }) => kind === 'removed');
    const added = lines.filter(({ kind }) => kind === 'added');
    return removeSpaces(removed) === removeSpaces(added);
  });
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
