/* global GITLAB, REVIEW_PAGE_CSS, REVIEW_COMMENT_CSS, createElement, createReviewPanel */
/* global addCommentEmojis, removeCommentEmojis, changeZoom */
/* global buildReviewTree, QUICK_LOOK_PATH, findReviewApp, readReviewFiles, setReviewed, findThreads */
/* exported updateReview, startReview */

// Kept for the tab, so that a reload or the next commit stays in review mode
const REVIEW_STORAGE_KEY = 'difflight-review';
const REVIEW_BUTTON_ID = 'difflight-review-button';
const BAR_PADDING = 8;

// Always in view, however far the user scrolled in the diff
const REVIEW_BUTTON_STYLE = 'position: fixed; right: 40px; bottom: 32px; z-index: 250';

let reviewPanel = null;
let reviewFiles = [];
let currentFileId = null;
let currentThread = null;
let fileFilter = '';
let shownState = '';
let pageSettings = null;
const foldedFolders = new Set([QUICK_LOOK_PATH]);

const isReviewWanted = () => sessionStorage.getItem(REVIEW_STORAGE_KEY) !== null;
const isReviewing = () => document.documentElement.hasAttribute('data-difflight-review');
const findCurrentFile = () => reviewFiles.find((file) => file.id === currentFileId);

function showReviewFiles() {
  const searchedFiles = reviewFiles.filter(({ path }) => path.toLowerCase().includes(fileFilter));
  // Drawing again under the mouse would lose clicks: only do it when something changed
  const state = JSON.stringify([
    currentFileId,
    fileFilter,
    [...foldedFolders],
    reviewFiles.map((file) => ({ ...file, element: undefined })),
  ]);
  if (state !== shownState) {
    shownState = state;
    reviewPanel.showFiles({
      files: reviewFiles,
      tree: buildReviewTree(searchedFiles),
      // A folded folder must not hide what the user searches
      foldedFolders: fileFilter ? new Set() : foldedFolders,
      currentId: currentFileId,
    });
  }
}

function markCurrentFile() {
  for (const { id, element } of reviewFiles) {
    element.toggleAttribute('data-difflight-current', id === currentFileId);
  }
}

function unfoldFoldersOf({ path, quickReason }) {
  if (quickReason) {
    foldedFolders.delete(QUICK_LOOK_PATH);
    return;
  }
  for (const folder of foldedFolders) {
    if (path.startsWith(folder)) {
      foldedFolders.delete(folder);
    }
  }
}

function toggleFolder(path) {
  if (!foldedFolders.delete(path)) {
    foldedFolders.add(path);
  }
  showReviewFiles();
}

// GitLab folds the files that are marked as viewed, but only unfolded lines can be commented
function unfoldCurrentFile() {
  findCurrentFile().element.querySelector(GITLAB.unfoldButton)?.click();
}

function openFile(id) {
  currentFileId = id;
  unfoldFoldersOf(findCurrentFile());
  markCurrentFile();
  unfoldCurrentFile();
  document.querySelector(GITLAB.reviewApp).scrollIntoView();
  showReviewFiles();
  reviewPanel.showCurrentItem();
}

// J and K follow the order of the tree
function openNeighbour(step) {
  const { files: listedFiles } = buildReviewTree(reviewFiles);
  const index = listedFiles.findIndex((file) => file.id === currentFileId) + step;
  if (listedFiles[index]) {
    openFile(listedFiles[index].id);
  }
}

const findFileToReview = (files) =>
  files.find((file) => !file.isReviewed && !file.quickReason) ??
  files.find((file) => !file.isReviewed);

function findNextFileToReview() {
  const index = reviewFiles.findIndex((file) => file.id === currentFileId);
  return findFileToReview([...reviewFiles.slice(index + 1), ...reviewFiles.slice(0, index)]);
}

function readReviewedFilesAgain() {
  if (isReviewing()) {
    reviewFiles = readReviewFiles(document);
    showReviewFiles();
    unfoldCurrentFile();
  }
}

function toggleReviewed(files) {
  const areReviewed = files.every((file) => file.isReviewed);
  files.forEach((file) => setReviewed(file, !areReviewed));
  readReviewedFilesAgain();
}

function finishFile() {
  toggleReviewed([findCurrentFile()]);
  const nextFile = findNextFileToReview();
  if (findCurrentFile().isReviewed && nextFile) {
    openFile(nextFile.id);
  }
}

function unfoldThread(thread) {
  if (thread.matches(GITLAB.folded)) {
    thread.querySelector(GITLAB.foldThreadButton)?.click();
  }
}

function openNextThread() {
  const threads = reviewFiles.flatMap(({ id, element }) =>
    findThreads(element).map((thread) => ({ id, thread })),
  );
  if (threads.length === 0) {
    return;
  }
  const index = threads.findIndex(({ thread }) => thread === currentThread);
  const next = threads[(index + 1) % threads.length];
  currentThread = next.thread;
  openFile(next.id);
  unfoldThread(currentThread);
  currentThread.scrollIntoView({ block: 'start' });
}

function toggleFullScreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    document.documentElement.requestFullscreen();
  }
}

function leaveReview() {
  sessionStorage.removeItem(REVIEW_STORAGE_KEY);
  if (document.fullscreenElement) {
    document.exitFullscreen();
  }
  hideReview();
}

function createPanel() {
  const panel = createReviewPanel({
    open: openFile,
    toggleReviewed,
    finish: finishFile,
    leave: leaveReview,
    toggleFullScreen,
    toggleFolder,
    filter: (text) => {
      fileFilter = text.trim().toLowerCase();
      showReviewFiles();
    },
  });
  document.head.append(createElement('style', {}, REVIEW_PAGE_CSS + REVIEW_COMMENT_CSS));
  return panel;
}

function hideReview() {
  document.documentElement.removeAttribute('data-difflight-review');
  reviewPanel?.host.remove();
  removeCommentEmojis();
}

function findFirstFile() {
  // A link to a line contains the start of the id of its file
  const isLinked = ({ id }) => window.location.hash.includes(id.slice(0, 9));
  return reviewFiles.find(isLinked) ?? findFileToReview(reviewFiles) ?? reviewFiles[0];
}

function showReview(app) {
  reviewFiles = readReviewFiles(app);
  if (reviewFiles.length === 0) {
    return;
  }
  reviewPanel ??= createPanel();
  if (!reviewPanel.host.isConnected) {
    // First in the page, so that GitLab's own buttons and windows stay above it
    document.body.prepend(reviewPanel.host);
    document.documentElement.setAttribute('data-difflight-review', '');
    reviewPanel.loadDecision(app);
  }
  reviewPanel.showZoom(pageSettings);
  addCommentEmojis(app);
  const gitlabActions = document.querySelector(GITLAB.reviewActions);
  const reservedWidth = (gitlabActions?.offsetWidth ?? 0) + BAR_PADDING * 2;
  reviewPanel.showTitle(document.title.split(' · ')[0], reservedWidth);
  if (findCurrentFile()) {
    // GitLab draws the files again when the view changes, and folds them late when the page loads
    markCurrentFile();
    showReviewFiles();
    unfoldCurrentFile();
  } else {
    openFile(findFirstFile().id);
  }
}

function enterReview() {
  const app = findReviewApp();
  if (app) {
    sessionStorage.setItem(REVIEW_STORAGE_KEY, 'on');
    showReview(app);
  }
  return isReviewing();
}

function showReviewButton() {
  if (document.getElementById(REVIEW_BUTTON_ID)) {
    return;
  }
  const button = createElement(
    'button',
    {
      id: REVIEW_BUTTON_ID,
      type: 'button',
      className: 'gl-button btn btn-confirm btn-md',
      style: REVIEW_BUTTON_STYLE,
      onclick: enterReview,
    },
    'Review mode',
  );
  document.body.append(button);
}

function updateReview(settings) {
  pageSettings = settings;
  const app = findReviewApp();
  if (app && settings.reviewButton) {
    showReviewButton();
  } else {
    document.getElementById(REVIEW_BUTTON_ID)?.remove();
  }
  if (app && isReviewWanted()) {
    showReview(app);
  } else {
    hideReview();
  }
}

const REVIEW_SHORTCUTS = new Map([
  ['j', () => openNeighbour(1)],
  ['k', () => openNeighbour(-1)],
  ['v', finishFile],
  ['n', openNextThread],
  ['+', () => changeZoom(1)],
  ['-', () => changeZoom(-1)],
]);

function runShortcut(event) {
  const action = REVIEW_SHORTCUTS.get(event.key.toLowerCase());
  const isTyping = event.composedPath()[0].closest?.('input, textarea, select, [contenteditable]');
  const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
  if (isReviewing() && action && !isTyping && !hasModifier) {
    // GitLab uses the same keys, for a page that shows every file
    event.stopImmediatePropagation();
    event.preventDefault();
    action();
  }
}

function startReview() {
  window.addEventListener('keydown', runShortcut, { capture: true });
  // The user can also use GitLab's own "Viewed" checkbox
  document.addEventListener('change', readReviewedFilesAgain);
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message === 'enter-review') {
      sendResponse(enterReview());
    }
  });
}
