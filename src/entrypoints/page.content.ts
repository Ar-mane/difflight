import { browser } from 'wxt/browser';
import { defineContentScript } from 'wxt/utils/define-content-script';
import { describeAddress, readChangeAddress } from '../lib/change-address';
import { askBackground } from '../lib/messages';
import { loadState, type Settings } from '../lib/settings';
import '../review/global';

// Both sites load a page bit by bit: wait a little to handle many changes at once
const UPDATE_DELAY_MS = 300;
// Kept for the tab, so that a reload stays in the review
const OPEN_REVIEW_KEY = 'difflight-review';

let openAddress: string | null = null;

function leaveReview() {
  sessionStorage.removeItem(OPEN_REVIEW_KEY);
  openAddress = null;
  globalThis.difflightReview?.close();
}

async function enterReview() {
  const address = readChangeAddress(window.location);
  if (!address || openAddress === describeAddress(address)) {
    return;
  }
  openAddress = describeAddress(address);
  sessionStorage.setItem(OPEN_REVIEW_KEY, openAddress);
  await askBackground({ type: 'load-review' });
  globalThis.difflightReview?.open({ address, onLeave: leaveReview });
}

const button = document.createElement('button');
button.id = 'difflight-review-button';
button.type = 'button';
button.textContent = 'Review mode';
button.style.cssText = `position: fixed; right: 40px; bottom: 32px; z-index: 250; height: 36px;
  padding: 0 16px; border: 0; border-radius: 8px; cursor: pointer; background: #0a64c9;
  color: #ffffff; font: 600 14px/36px system-ui;`;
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

export default defineContentScript({
  // The user chooses the sites, so background.ts registers this script
  registration: 'runtime',
  async main() {
    if (globalThis.difflightPage) {
      return;
    }
    globalThis.difflightPage = true;
    let { settings } = await loadState();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleUpdate = () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        updatePage(settings);
      }, UPDATE_DELAY_MS);
    };
    updatePage(settings);
    new MutationObserver(scheduleUpdate).observe(document, { childList: true, subtree: true });
    browser.storage.sync.onChanged.addListener(async () => {
      ({ settings } = await loadState());
      updatePage(settings);
    });
  },
});
