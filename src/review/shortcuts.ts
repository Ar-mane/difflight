import type { Review } from './review.svelte';
import { changeZoom } from './zoom';

const SHORTCUTS = new Map<string, (review: Review) => void>([
  ['j', (review) => review.openNeighbour(1)],
  ['k', (review) => review.openNeighbour(-1)],
  ['v', (review) => review.finishFile()],
  ['n', (review) => review.openNextThread()],
  ['s', (review) => review.setLayout(review.layout === 'split' ? 'unified' : 'split')],
  ['+', () => changeZoom(1)],
  ['-', () => changeZoom(-1)],
]);

function isTyping(event: KeyboardEvent): boolean {
  const [target] = event.composedPath();
  return target instanceof Element && target.matches('input, textarea');
}

function findShortcut(event: KeyboardEvent) {
  const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
  return hasModifier || isTyping(event) ? undefined : SHORTCUTS.get(event.key.toLowerCase());
}

const stopPropagation = (event: Event) => event.stopPropagation();

/** GitLab and GitHub use the same keys: the page behind must never get them. */
export function takeKeyboard(review: Review, host: HTMLElement, signal: AbortSignal) {
  const runShortcut = (event: KeyboardEvent) => {
    const action = review.change ? findShortcut(event) : undefined;
    if (action || event.target !== host) {
      event.stopImmediatePropagation();
    }
    if (action) {
      event.preventDefault();
      action(review);
    }
  };
  window.addEventListener('keydown', runShortcut, { capture: true, signal });
  for (const eventName of ['keydown', 'keyup', 'keypress']) {
    host.addEventListener(eventName, stopPropagation, { signal });
  }
}
