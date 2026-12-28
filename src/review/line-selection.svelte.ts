import type { Line } from '../hosts/types';
import type { Row } from './diff-rows';
import { findRange } from './line-range';

/** Pressing "+" chooses its line, and dragging to another line chooses all those between. */
export class LineSelection {
  #dragged = $state.raw<{ first: Line; last: Line; side: 0 | 1 } | null>(null);
  #listeners = new AbortController();
  isDragging = $derived(this.#dragged !== null);

  constructor(
    readonly readLines: () => Line[],
    readonly onChoose: (range: Line[]) => void,
  ) {}

  /** From the top to the bottom, whichever way the user goes. */
  get range(): Line[] {
    return this.#dragged
      ? findRange(this.readLines(), this.#dragged.last, this.#dragged.first)
      : [];
  }

  start(line: Line, side: 0 | 1) {
    this.stop();
    this.#dragged = { first: line, last: line, side };
    this.#listeners = new AbortController();
    const { signal } = this.#listeners;
    // On the window: the mouse can be released anywhere
    window.addEventListener('pointerup', this.#finish, { signal });
    window.addEventListener('pointercancel', this.stop, { signal });
    window.addEventListener('keydown', this.#stopOnEscape, { signal, capture: true });
  }

  extendTo(row: Row, { buttons }: PointerEvent) {
    // The button was released where the browser could not see it
    if (buttons === 0) {
      this.stop();
    }
    const last = this.#dragged && (row[this.#dragged.side] ?? row[0]);
    if (this.#dragged && last) {
      this.#dragged = { ...this.#dragged, last };
    }
  }

  stop = () => {
    this.#listeners.abort();
    this.#dragged = null;
  };

  #stopOnEscape = ({ key }: KeyboardEvent) => {
    if (key === 'Escape') {
      this.stop();
    }
  };

  #finish = () => {
    const { range } = this;
    this.stop();
    this.onChoose(range);
  };
}
