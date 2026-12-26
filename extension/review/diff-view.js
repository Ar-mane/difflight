// Draws the diff of one file. It knows nothing about GitLab or GitHub.
/* global createElement, findLanguage, colourLines, markSegments, findHunkChanges */
/* global splitIntoBlocks, createThreadView, createComposer */
/* exported createDiffView */

const MAX_DRAWN_LINES = 4000;
const COLUMNS = {
  unified: ['number', 'number', 'code'],
  split: ['number', 'code', 'number', 'code'],
};
const FILE_STATUSES = { added: 'New file', deleted: 'Deleted file', renamed: 'Renamed' };

const linePlaceOf = ({ path }, { oldLine, newLine }) => `line:${path}:${oldLine}:${newLine}`;

function colourHunk(lines, language) {
  const coloured = new Map();
  for (const hiddenKind of ['added', 'removed']) {
    const side = lines.filter(({ kind }) => kind !== hiddenKind);
    const texts = side.map(({ text }) => text);
    colourLines(texts, language).forEach((segments, index) => coloured.set(side[index], segments));
  }
  return coloured;
}

const createSegment = ({ text, className, isChanged }) =>
  createElement(isChanged ? 'mark' : 'span', { className }, text);

function createCodeCell(line, { coloured, changes }) {
  const segments = markSegments(coloured.get(line), changes.get(line));
  return createElement('td', { className: `code ${line.kind}` }, ...segments.map(createSegment));
}

function createNumberCell(line, number, { canComment, onComment }) {
  const cell = createElement('td', { className: `number ${line.kind}` }, String(number ?? ''));
  if (canComment && number !== null) {
    const label = `Comment on line ${number}`;
    const button = { className: 'add', title: label, ariaLabel: label, onclick: onComment };
    cell.append(createElement('button', button, '+'));
  }
  return cell;
}

const pairLines = (lines) =>
  splitIntoBlocks(lines).flatMap(({ same, removed, added }) => {
    if (same) {
      return [[same, same]];
    }
    const longest = removed.length > added.length ? removed : added;
    return longest.map((_, index) => [removed[index], added[index]]);
  });

const createEmptyCells = () => [
  createElement('td', { className: 'number empty' }),
  createElement('td', { className: 'code empty' }),
];

function createSplitRow([left, right], hunk) {
  const cells = [
    ...(left
      ? [hunk.numberCell(left, left.oldLine), createCodeCell(left, hunk)]
      : createEmptyCells()),
    ...(right
      ? [hunk.numberCell(right, right.newLine), createCodeCell(right, hunk)]
      : createEmptyCells()),
  ];
  return createElement('tr', {}, ...cells);
}

function createUnifiedRow(line, hunk) {
  const oldCell = hunk.numberCell(line, line.oldLine);
  const newCell = hunk.numberCell(line, line.newLine);
  // One button per line is enough
  if (line.oldLine && line.newLine) {
    oldCell.querySelector('button')?.remove();
  }
  return createElement('tr', {}, oldCell, newCell, createCodeCell(line, hunk));
}

const isThreadOnLine = ({ side, line: number, isOutdated }, line) => {
  if (isOutdated || !number) {
    return false;
  }
  return side === 'new' ? line.newLine === number : line.oldLine === number;
};

function createDiscussions(line, file, options) {
  const { threads, drafts, actions } = options;
  const place = linePlaceOf(file, line);
  const views = threads.map((thread) => createThreadView(thread, options));
  if (drafts.has(place)) {
    const composer = createComposer({
      place,
      label: 'Comment',
      drafts,
      onSend: (text) => actions.startThread({ file, line, text }),
      onClose: actions.showDiff,
    });
    views.push(createElement('div', { className: 'thread new' }, composer));
  }
  return views;
}

function createUnifiedDiscussions(line, file, options) {
  const threads = options.threads.filter((thread) => isThreadOnLine(thread, line));
  return [createDiscussions(line, file, { ...options, threads })];
}

// Side by side, a thread goes under its own side
function createSplitDiscussions([left, right], file, options) {
  const findThreads = (line, side) =>
    options.threads.filter((thread) => thread.side === side && isThreadOnLine(thread, line));
  const createSide = (line, side) =>
    line ? createDiscussions(line, file, { ...options, threads: findThreads(line, side) }) : [];
  if (left === right) {
    const threads = findThreads(left, 'old').map((thread) => createThreadView(thread, options));
    return [threads, createSide(right, 'new')];
  }
  return [createSide(left, 'old'), createSide(right, 'new')];
}

function createDiscussionRow(sides, layout) {
  if (sides.every((views) => views.length === 0)) {
    return [];
  }
  const colSpan = COLUMNS[layout].length / sides.length;
  const cells = sides.map((views) => createElement('td', { colSpan }, ...views));
  return [createElement('tr', { className: 'discussions' }, ...cells)];
}

function createRows(lines, hunk, { file, options }) {
  if (options.layout === 'split') {
    return pairLines(lines).flatMap((pair) => [
      createSplitRow(pair, hunk),
      ...createDiscussionRow(createSplitDiscussions(pair, file, options), 'split'),
    ]);
  }
  return lines.flatMap((line) => [
    createUnifiedRow(line, hunk),
    ...createDiscussionRow(createUnifiedDiscussions(line, file, options), 'unified'),
  ]);
}

function readHunk(lines, file, { settings, canComment, actions }) {
  const marks = { added: settings.markAdded, removed: settings.markRemoved };
  const isWholeFile = file.status === 'added' || file.status === 'deleted';
  return {
    coloured: colourHunk(lines, settings.plainText ? null : findLanguage(file.name)),
    changes: isWholeFile && !settings.markWholeFiles ? new Map() : findHunkChanges(lines, marks),
    numberCell: (line, number) =>
      createNumberCell(line, number, {
        canComment,
        onComment: () => actions.openComposer(linePlaceOf(file, line)),
      }),
  };
}

function describeHunk({ context, lines: [first] }) {
  const start = first.newLine ?? first.oldLine;
  return context || (start > 1 ? `From line ${start}` : '');
}

function createHunk(hunk, file, options) {
  const title = describeHunk(hunk);
  const columns = COLUMNS[options.layout].map((className) => createElement('col', { className }));
  const rows = createRows(hunk.lines, readHunk(hunk.lines, file, options), { file, options });
  return createElement(
    'section',
    { className: 'hunk' },
    createElement('h3', { hidden: !title }, title),
    createElement(
      'table',
      { className: options.layout },
      createElement('colgroup', {}, ...columns),
      createElement('tbody', {}, ...rows),
    ),
  );
}

// Threads on an older version, on the whole file, or on lines that the diff does not show
function findUnplacedThreads({ hunks }, threads) {
  const lines = hunks.flatMap((hunk) => hunk.lines);
  return threads.filter((thread) => !lines.some((line) => isThreadOnLine(thread, line)));
}

function createFileHeader(file) {
  const { path, oldPath, status, added, removed } = file;
  const facts = status === 'renamed' ? `Renamed from ${oldPath}` : FILE_STATUSES[status];
  return createElement(
    'header',
    { className: 'file-header' },
    createElement('h2', {}, path),
    createElement('span', {}, facts ?? ''),
    createElement('span', { className: 'added' }, `+${added}`),
    createElement('span', { className: 'removed' }, `−${removed}`),
  );
}

function limitHunks(hunks, isWhole) {
  if (isWhole) {
    return hunks;
  }
  let left = MAX_DRAWN_LINES;
  return hunks.flatMap((hunk) => {
    const lines = hunk.lines.slice(0, Math.max(left, 0));
    left -= hunk.lines.length;
    return lines.length > 0 ? [{ ...hunk, lines }] : [];
  });
}

function createDiffView(file, options) {
  const view = createElement('div', { className: 'file' });
  const draw = (isWhole) => {
    const lineCount = file.hunks.reduce((sum, { lines }) => sum + lines.length, 0);
    const isCut = !isWhole && lineCount > MAX_DRAWN_LINES;
    const note = file.note || (file.hunks.length === 0 ? 'No text changed in this file.' : '');
    view.replaceChildren(
      createFileHeader(file),
      createElement('p', { className: 'note', hidden: !note }, note),
      ...findUnplacedThreads(file, options.threads).map((thread) =>
        createThreadView(thread, options),
      ),
      ...limitHunks(file.hunks, isWhole).map((hunk) => createHunk(hunk, file, options)),
      createElement(
        'button',
        { className: 'show-all', hidden: !isCut, onclick: () => draw(true) },
        `Show all ${lineCount} lines`,
      ),
    );
  };
  draw(false);
  return view;
}
