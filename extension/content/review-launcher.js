// The "Review mode" button. The review itself is only loaded when the user opens it.
/* global createElement, readChangeAddress, describeAddress, openReview, closeReview */
/* exported updateReviewLauncher, startReviewLauncher */

// Kept for the tab, so that a reload stays in the review
const OPEN_REVIEW_KEY = 'difflight-review';
const LAUNCHER_ID = 'difflight-review-button';
const LAUNCHER_STYLE = `position: fixed; right: 40px; bottom: 32px; z-index: 250; height: 36px;
  padding: 0 16px; border: 0; border-radius: 8px; cursor: pointer;
  background: var(--difflight-accent); color: var(--difflight-on-accent);
  box-shadow: var(--difflight-popup-shadow); font: 600 14px/36px var(--difflight-font);`;

let openAddress = null;

function leaveReview() {
  sessionStorage.removeItem(OPEN_REVIEW_KEY);
  openAddress = null;
  closeReview();
}

async function enterReview() {
  const address = readChangeAddress(window.location);
  if (!address) {
    return false;
  }
  const id = describeAddress(address);
  if (openAddress !== id) {
    openAddress = id;
    sessionStorage.setItem(OPEN_REVIEW_KEY, id);
    const css = await chrome.runtime.sendMessage({ type: 'load-review' });
    openReview({ address, css, onLeave: leaveReview });
  }
  return true;
}

function showLauncher() {
  if (!document.getElementById(LAUNCHER_ID)) {
    const button = createElement(
      'button',
      { id: LAUNCHER_ID, type: 'button', style: LAUNCHER_STYLE, onclick: enterReview },
      'Review mode',
    );
    document.body?.append(button);
  }
}

// Both sites change page without loading a new one
function followPage(id) {
  if (openAddress && openAddress !== id) {
    leaveReview();
  }
  const isWanted = id && sessionStorage.getItem(OPEN_REVIEW_KEY) === id;
  if (isWanted && document.body) {
    enterReview();
  }
}

function updateReviewLauncher({ reviewButton }) {
  const address = readChangeAddress(window.location);
  if (address && reviewButton) {
    showLauncher();
  } else {
    document.getElementById(LAUNCHER_ID)?.remove();
  }
  followPage(address && describeAddress(address));
}

function startReviewLauncher() {
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message === 'enter-review') {
      sendResponse(readChangeAddress(window.location) !== null);
      enterReview();
    }
  });
}
