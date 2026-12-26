/* global GITLAB */
/* exported findQuickReason */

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

const isMoved = (element, { old_path: oldPath, new_path: path, viewer }) =>
  viewer === 'no_preview' &&
  oldPath !== path &&
  !element.querySelector(`${GITLAB.addedLineCount}, ${GITLAB.removedLineCount}`);

// GitLab removes its notice once the user asks to see the changes
const whitespaceFileIds = new Set();

function isOnlyWhitespace(element, path) {
  const notice = element.querySelector(GITLAB.noPreview)?.textContent ?? '';
  if (notice.includes(GITLAB.whitespaceNotice)) {
    whitespaceFileIds.add(element.id);
  }
  return whitespaceFileIds.has(element.id) && !MEANINGFUL_INDENTATION.test(path);
}

function findQuickReason(element, fileData) {
  const path = fileData.new_path;
  if (isMoved(element, fileData)) {
    return 'moved';
  }
  if (isOnlyWhitespace(element, path)) {
    return 'whitespace';
  }
  return QUICK_PATHS.find(({ pattern }) => pattern.test(path))?.reason ?? null;
}
