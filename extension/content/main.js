// GitLab marks the changed words of an edited line, but nothing when a block adds or removes
// lines. Difflight recolours the first with CSS, and highlights the second itself.
/* global loadState, buildDiffCss, findChangedText, ADDED_HIGHLIGHT, REMOVED_HIGHLIGHT */

// GitLab loads a diff bit by bit: wait a little to handle many changes at once
const UPDATE_DELAY_MS = 300;

async function startDifflight() {
  let { settings } = await loadState();
  const style = document.createElement('style');
  let pendingUpdate = null;

  const updateHighlights = () => {
    const { added, removed } = findChangedText(settings);
    CSS.highlights.set(ADDED_HIGHLIGHT, new Highlight(...added));
    CSS.highlights.set(REMOVED_HIGHLIGHT, new Highlight(...removed));
  };

  const applySettings = () => {
    style.textContent = settings.enabled ? buildDiffCss(settings) : '';
    updateHighlights();
  };

  const scheduleUpdate = () => {
    pendingUpdate ??= setTimeout(() => {
      pendingUpdate = null;
      updateHighlights();
    }, UPDATE_DELAY_MS);
  };

  document.documentElement.append(style);
  applySettings();
  new MutationObserver(scheduleUpdate).observe(document, { childList: true, subtree: true });
  chrome.storage.sync.onChanged.addListener(async () => {
    ({ settings } = await loadState());
    applySettings();
  });
}

// background.js reads this to know that the page already runs Difflight
globalThis.difflight ??= startDifflight();
