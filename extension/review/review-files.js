/* global GITLAB, findQuickReason */
/* exported findReviewApp, readReviewFiles, setReviewed, findThreads */

const REVIEWED_STORAGE_KEY = 'difflight-reviewed';
const MAX_REMEMBERED_FILES = 3000;

function findReviewApp() {
  const app = document.querySelector(GITLAB.reviewApp);
  return app?.checkVisibility() ? app : null;
}

const readRememberedKeys = () => JSON.parse(localStorage.getItem(REVIEWED_STORAGE_KEY) ?? '[]');

function rememberReviewed(key, isReviewed) {
  const otherKeys = readRememberedKeys().filter((otherKey) => otherKey !== key);
  const keys = isReviewed ? [...otherKeys, key] : otherKeys;
  localStorage.setItem(REVIEWED_STORAGE_KEY, JSON.stringify(keys.slice(-MAX_REMEMBERED_FILES)));
}

// GitLab gives a new review id to a file when its content changes, so it has to be reviewed again
const reviewKey = (element) =>
  element.dataset.codeReviewId ?? `${window.location.pathname}#${element.id}`;

// Missing on commits, and disabled for visitors: Difflight then remembers the file itself
const findViewedCheckbox = (element) => element.querySelector(GITLAB.viewedCheckbox);

// For an image, GitLab shows its size there instead, such as "−2.4 KiB"
function readLineCount(element, selector) {
  const text = element.querySelector(selector)?.textContent.trim() ?? '';
  return /^[+−-]?[\d\s.,]+$/.test(text) ? Number(text.replace(/\D/g, '')) : 0;
}

function readReviewFile(element, rememberedKeys) {
  const fileData = JSON.parse(element.dataset.fileData);
  const path = fileData.new_path;
  const threadCount = findThreads(element).length;
  const nameStart = path.lastIndexOf('/') + 1;
  return {
    id: element.id,
    element,
    path,
    name: path.slice(nameStart),
    folder: path.slice(0, nameStart),
    added: readLineCount(element, GITLAB.addedLineCount),
    removed: readLineCount(element, GITLAB.removedLineCount),
    threadCount,
    // Someone had something to say about it: it deserves a real look
    quickReason: threadCount > 0 ? null : findQuickReason(element, fileData),
    isReviewed: findViewedCheckbox(element)?.checked ?? rememberedKeys.includes(reviewKey(element)),
  };
}

function readReviewFiles(app) {
  const rememberedKeys = readRememberedKeys();
  return [...app.querySelectorAll(GITLAB.reviewFile)].map((element) =>
    readReviewFile(element, rememberedKeys),
  );
}

function setReviewed({ element }, isReviewed) {
  const checkbox = findViewedCheckbox(element);
  if (!checkbox) {
    rememberReviewed(reviewKey(element), isReviewed);
  } else if (checkbox.checked !== isReviewed) {
    checkbox.click();
  }
}

const findThreads = (element) => [...element.querySelectorAll(GITLAB.thread)];
