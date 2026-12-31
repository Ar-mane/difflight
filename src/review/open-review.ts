import { mount, unmount } from 'svelte';
import { browser } from 'wxt/browser';
import designCss from '../design.css?inline';
import { createSource } from '../hosts';
import { describeAddress } from '../lib/change-address';
import type { ReviewOptions } from './global';
import reviewCss from './review.css?inline';
import { Review } from './review.svelte';
import ReviewScreen from './ReviewScreen.svelte';
import { takeKeyboard } from './shortcuts';

const CHECK_DELAY_MS = 60_000;

let closeCurrent = () => {};

// The page behind stays as it is: it only stops scrolling and taking the keyboard
function setPageAside(isAside: boolean) {
  document.body.inert = isAside;
  document.documentElement.style.overflow = isAside ? 'hidden' : '';
}

// In a shadow root, so that no style of the page reaches the review
function createHost() {
  const host = document.createElement('difflight-review');
  const root = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = designCss + reviewCss;
  root.append(style);
  return { host, root };
}

export function openReview({ address, onLeave, onChoose }: ReviewOptions) {
  closeCurrent();
  const review = new Review(describeAddress(address), createSource(address));
  const { host, root } = createHost();
  const opened = new AbortController();
  const screen = mount(ReviewScreen, { target: root, props: { review, onLeave, onChoose } });

  document.documentElement.append(host);
  setPageAside(true);
  takeKeyboard(review, host, opened.signal);
  browser.storage.sync.onChanged.addListener(review.followSettings);
  review.followSettings();
  if (address.kind === 'list') {
    review.picker.open();
  } else {
    review.load();
  }

  // After an update of the extension, the screen is taken away without being closed
  const check = () => host.isConnected && review.check();
  // Without a token, GitHub only answers a few times an hour
  const timer = setInterval(() => review.change?.canComment && check(), CHECK_DELAY_MS);
  document.addEventListener('visibilitychange', check, { signal: opened.signal });

  closeCurrent = () => {
    closeCurrent = () => {};
    opened.abort();
    clearInterval(timer);
    browser.storage.sync.onChanged.removeListener(review.followSettings);
    unmount(screen);
    host.remove();
    setPageAside(false);
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  };
}

export const closeReview = () => closeCurrent();
