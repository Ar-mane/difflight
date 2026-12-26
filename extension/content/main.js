// GitLab marks the changed words of an edited line, but nothing when a block adds or removes
// lines. Difflight recolours the first with CSS, and highlights the second itself.
/* global loadState, paintDiff, highlightChangedText, updateReviewLauncher */
/* global startReviewLauncher */

// GitLab loads a diff bit by bit: wait a little to handle many changes at once
const UPDATE_DELAY_MS = 300;

async function startDifflight() {
  let { settings } = await loadState();
  const style = document.createElement('style');
  let pendingUpdate = null;

  const scheduleUpdate = () => {
    pendingUpdate ??= setTimeout(() => {
      pendingUpdate = null;
      highlightChangedText(settings);
      updateReviewLauncher(settings);
    }, UPDATE_DELAY_MS);
  };

  document.documentElement.append(style);
  paintDiff(style, settings);
  updateReviewLauncher(settings);
  startReviewLauncher();
  new MutationObserver(scheduleUpdate).observe(document, { childList: true, subtree: true });
  chrome.storage.sync.onChanged.addListener(async () => {
    ({ settings } = await loadState());
    paintDiff(style, settings);
    updateReviewLauncher(settings);
  });
}

// background.js reads this to know that the page already runs Difflight
globalThis.difflight ??= startDifflight();
