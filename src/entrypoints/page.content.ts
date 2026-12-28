import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import designCss from '../design.css?inline';
import { describeAddress, readChangeAddress } from '../lib/change-address';
import { askBackground } from '../lib/messages';
import { loadState, type Settings } from '../lib/settings';
import { highlightChangedText, paintDiff } from '../page/paint-diff';
import '../review/global';

// Both sites load a page bit by bit: wait a little to handle many changes at once
const UPDATE_DELAY_MS = 300;
const STYLE_CLASS = 'difflight-style';
// Kept for the tab, so that a reload stays in the review
const OPEN_REVIEW_KEY = 'difflight-review';

let openAddress: string | null = null;

function leaveReview() {
  sessionStorage.removeItem(OPEN_REVIEW_KEY);
  openAddress = null;
  globalThis.difflightReview?.close();
}

function rememberReview(id: string) {
  try {
    sessionStorage.setItem(OPEN_REVIEW_KEY, id);
  } catch {
    // The storage of the site is full: a reload then closes the review
  }
}

async function enterReview(): Promise<void> {
  const address = readChangeAddress(window.location);
  if (!address || openAddress === describeAddress(address)) {
    return;
  }
  const wantedAddress = describeAddress(address);
  openAddress = wantedAddress;
  rememberReview(wantedAddress);
  await askBackground({ type: 'load-review' });
  if (openAddress !== wantedAddress) {
    return;
  }
  if (globalThis.difflightReview) {
    globalThis.difflightReview.open({ address, onLeave: leaveReview });
  } else {
    leaveReview();
    button.textContent = 'Reload the page to review';
  }
}

const button = document.createElement('button');
button.id = 'difflight-review-button';
button.type = 'button';
button.textContent = 'Review mode';
button.style.cssText = `position: fixed; right: 40px; bottom: 32px; z-index: 250; height: 36px;
  padding: 0 16px; border: 0; border-radius: 8px; cursor: pointer;
  background: var(--difflight-accent); color: var(--difflight-on-accent);
  box-shadow: var(--difflight-popup-shadow); font: 600 14px/36px var(--difflight-font);`;
button.addEventListener('click', enterReview);

function updateButton(isWanted: boolean) {
  if (!isWanted) {
    button.remove();
  } else if (!button.isConnected) {
    document.body.append(button);
  }
}

// Both sites change page without loading a new one
function followPage(id: string | null) {
  if (openAddress && openAddress !== id) {
    leaveReview();
  }
  if (id && sessionStorage.getItem(OPEN_REVIEW_KEY) === id) {
    enterReview();
  }
}

function updatePage({ reviewButton }: Settings) {
  if (document.body) {
    const address = readChangeAddress(window.location);
    updateButton(address !== null && reviewButton);
    followPage(address && describeAddress(address));
  }
}

// The pop-up asks for a review, and wants to know if there is something to review here
function answerPopup(message: unknown, _sender: unknown, sendResponse: (answer: boolean) => void) {
  if (message === 'enter-review') {
    sendResponse(readChangeAddress(window.location) !== null);
    enterReview();
  }
}

function addStyle(css = '') {
  const style = document.createElement('style');
  style.className = STYLE_CLASS;
  style.textContent = css;
  document.documentElement.append(style);
  return style;
}

// Chrome cuts this script off when it updates or removes the extension
const isCutOff = () => !browser.runtime?.id;

// After an update, the new script takes over from the old one in the open tabs
function removeOldParts() {
  document
    .querySelectorAll(`#difflight-review-button, difflight-review, .${STYLE_CLASS}`)
    .forEach((part) => part.remove());
}

async function start() {
  let { settings } = await loadState();
  let timer: ReturnType<typeof setTimeout> | undefined;
  removeOldParts();
  addStyle(designCss);
  const diffStyle = addStyle();

  const showSettings = () => {
    paintDiff(diffStyle, settings);
    updatePage(settings);
  };
  const scheduleUpdate = () => {
    timer ??= setTimeout(() => {
      timer = undefined;
      if (isCutOff()) {
        observer.disconnect();
        return;
      }
      highlightChangedText(settings);
      updatePage(settings);
    }, UPDATE_DELAY_MS);
  };

  const observer = new MutationObserver(scheduleUpdate);

  showSettings();
  observer.observe(document, { childList: true, subtree: true });
  browser.runtime.onMessage.addListener(answerPopup);
  browser.storage.sync.onChanged.addListener(async () => {
    ({ settings } = await loadState());
    showSettings();
  });
}

export default defineContentScript({
  // The user chooses the sites, so background.ts registers this script
  registration: 'runtime',
  async main() {
    // It also runs again in the open tabs each time the user adds a site
    if (!globalThis.difflightPage) {
      globalThis.difflightPage = true;
      await start();
    }
  },
});
