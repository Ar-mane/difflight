// Opens the review of a change, and keeps the screen in step with what the user does.
/* global createReviewScreen, createDiffView, createGitlabChange, createGithubChange, loadState */
/* global describeAddress, buildReviewTree, QUICK_LOOK_PATH, findQuickReason, changeZoom */
/* global readReviewedKeys, saveReviewed, reviewKeyOf */
/* exported openReview, closeReview */

const LAYOUT_STORAGE_KEY = 'difflight-layout';
const HOSTS = { gitlab: createGitlabChange, github: createGithubChange };

let review = null;

const findCurrentFile = () => review.files.find(({ path }) => path === review.currentPath);

// As on the screen: those of an older version come first
const compareThreads = (one, other) =>
  Number(other.isOutdated) - Number(one.isOutdated) || one.line - other.line;

function readFiles() {
  const reviewedKeys = readReviewedKeys();
  return review.change.files.map((file) => {
    const threads = review.threads.filter(({ path }) => path === file.path).sort(compareThreads);
    return {
      ...file,
      threads,
      threadCount: threads.filter(({ isResolved }) => !isResolved).length,
      // Someone had something to say about it: it deserves a real look
      quickReason: threads.length > 0 ? null : findQuickReason(file),
      isReviewed: reviewedKeys.has(reviewKeyOf(review.id, file)),
    };
  });
}

function showFiles() {
  review.files = readFiles();
  const { files, filter, foldedFolders, currentPath, screen } = review;
  screen.fileList.show({
    files,
    tree: buildReviewTree(files.filter(({ path }) => path.toLowerCase().includes(filter))),
    // A folded folder must not hide what the user searches
    foldedFolders: filter ? new Set() : foldedFolders,
    currentPath,
  });
  screen.bar.showFinish(findCurrentFile().isReviewed);
}

function showDiff() {
  const { screen, settings, layout, drafts, change } = review;
  const { scrollTop } = screen.diff;
  const file = findCurrentFile();
  screen.diff.replaceChildren(
    createDiffView(file, {
      settings,
      layout,
      drafts,
      threads: file.threads,
      canComment: change.canComment,
      actions: DIFF_ACTIONS,
    }),
  );
  screen.diff.scrollTop = scrollTop;
}

function unfoldFoldersOf({ path, quickReason }) {
  const { foldedFolders } = review;
  if (quickReason) {
    foldedFolders.delete(QUICK_LOOK_PATH);
  }
  for (const folder of foldedFolders) {
    if (path.startsWith(folder)) {
      foldedFolders.delete(folder);
    }
  }
}

function openFile(path) {
  review.currentPath = path;
  unfoldFoldersOf(findCurrentFile());
  showFiles();
  showDiff();
  review.screen.diff.scrollTop = 0;
  review.screen.fileList.showCurrentItem();
}

// J and K follow the order of the tree
function openNeighbour(step) {
  const { files } = buildReviewTree(review.files);
  const index = files.findIndex(({ path }) => path === review.currentPath) + step;
  if (files[index]) {
    openFile(files[index].path);
  }
}

const findFileToReview = (files) =>
  files.find((file) => !file.isReviewed && !file.quickReason) ??
  files.find((file) => !file.isReviewed);

function toggleReviewed(files) {
  const keys = files.map((file) => reviewKeyOf(review.id, file));
  saveReviewed(keys, !files.every((file) => file.isReviewed));
  showFiles();
}

function finishFile() {
  toggleReviewed([findCurrentFile()]);
  if (!findCurrentFile().isReviewed) {
    return;
  }
  const { files, currentPath } = review;
  const index = files.findIndex(({ path }) => path === currentPath);
  const nextFile = findFileToReview([...files.slice(index + 1), ...files.slice(0, index)]);
  if (nextFile) {
    openFile(nextFile.path);
  }
}

function openNextThread() {
  const threads = review.files
    .flatMap((file) => file.threads)
    .filter(({ isResolved }) => !isResolved);
  if (threads.length === 0) {
    return;
  }
  const index = threads.findIndex(({ id }) => id === review.currentThreadId);
  const thread = threads[(index + 1) % threads.length];
  review.currentThreadId = thread.id;
  if (thread.path !== review.currentPath) {
    openFile(thread.path);
  }
  const views = [...review.screen.diff.querySelectorAll('[data-thread]')];
  views.find(({ dataset }) => dataset.thread === thread.id)?.scrollIntoView({ block: 'start' });
}

async function refreshThreads() {
  const { source } = review;
  const threads = await source.readThreads();
  if (review?.source === source) {
    review.threads = threads;
    showFiles();
    showDiff();
  }
}

function openComposer(place) {
  const { drafts, screen } = review;
  if (!drafts.has(place)) {
    drafts.set(place, '');
  }
  showDiff();
  [...screen.diff.querySelectorAll('textarea')]
    .find((field) => field.dataset.place === place)
    ?.focus();
}

const DIFF_ACTIONS = {
  showDiff,
  openComposer,
  startThread: async (thread) => {
    await review.source.startThread({ ...thread, version: review.change.version });
    await refreshThreads();
  },
  reply: async (thread, text) => {
    await review.source.reply(thread, text);
    await refreshThreads();
  },
  setResolved: async (thread, isResolved) => {
    await review.source.setResolved(thread, isResolved);
    await refreshThreads();
  },
};

function setLayout(layout) {
  localStorage.setItem(LAYOUT_STORAGE_KEY, layout);
  review.layout = layout;
  review.screen.bar.showLayout(layout);
  showDiff();
}

function toggleFullScreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    document.documentElement.requestFullscreen();
  }
}

function toggleFolder(path) {
  if (!review.foldedFolders.delete(path)) {
    review.foldedFolders.add(path);
  }
  showFiles();
}

function filterFiles(text) {
  review.filter = text.trim().toLowerCase();
  showFiles();
}

const SHORTCUTS = new Map([
  ['j', () => openNeighbour(1)],
  ['k', () => openNeighbour(-1)],
  ['v', finishFile],
  ['n', openNextThread],
  ['s', () => setLayout(review.layout === 'split' ? 'unified' : 'split')],
  ['+', () => changeZoom(1)],
  ['-', () => changeZoom(-1)],
]);

const isTyping = (event) => event.composedPath()[0].matches?.('input, textarea');

function findShortcut(event) {
  const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
  return hasModifier || isTyping(event) ? null : SHORTCUTS.get(event.key.toLowerCase());
}

function runShortcut(event) {
  if (!review) {
    return;
  }
  const action = review.change && findShortcut(event);
  // GitLab and GitHub use the same keys, for the page behind
  if (action || event.target !== review.screen.host) {
    event.stopImmediatePropagation();
  }
  if (action) {
    event.preventDefault();
    action();
  }
}

async function followSettings() {
  const { settings } = await loadState();
  if (review) {
    review.settings = settings;
    review.screen.showColours(settings);
    if (review.change) {
      showDiff();
    }
  }
}

function closeReview() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  }
  review?.screen.close();
  review = null;
}

function showChange(change) {
  const { screen, source } = review;
  Object.assign(review, { change, threads: change.threads });
  screen.bar.showChange(change, source.decision);
  if (change.files.length === 0) {
    screen.showMessage('Nothing changed here.');
    return;
  }
  review.files = readFiles();
  openFile((findFileToReview(review.files) ?? review.files[0]).path);
}

async function openReview({ address, css, onLeave }) {
  closeReview();
  const actions = {
    open: openFile,
    toggleReviewed,
    toggleFolder,
    filter: filterFiles,
    finish: finishFile,
    setLayout,
    toggleFullScreen,
    leave: onLeave,
  };
  const { settings } = await loadState();
  const opened = {
    id: describeAddress(address),
    source: HOSTS[address.host](address),
    screen: createReviewScreen(actions, css),
    settings,
    layout: localStorage.getItem(LAYOUT_STORAGE_KEY) ?? 'unified',
    change: null,
    files: [],
    filter: '',
    foldedFolders: new Set([QUICK_LOOK_PATH]),
    drafts: new Map(),
  };
  review = opened;
  opened.screen.showColours(settings);
  opened.screen.bar.showLayout(opened.layout);
  opened.screen.showMessage('Loading the changes…');
  opened.screen.open();
  try {
    const change = await opened.source.load();
    // The user may have left while it was loading
    if (review === opened) {
      showChange(change);
    }
  } catch (error) {
    opened.screen.showMessage(error.message, 'error');
  }
}

window.addEventListener('keydown', runShortcut, { capture: true });
chrome.storage.sync.onChanged.addListener(followSettings);
