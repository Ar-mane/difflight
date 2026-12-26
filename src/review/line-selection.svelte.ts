import type { Line } from '../hosts/types';
import type { Row } from './diff-rows';
import { findRange } from './line-range';

/** Dragging from one "+" to another line chooses all the lines between them. */
export class LineSelection {
  #dragged = $state.raw<{ first: Line; last: Line; side: 0 | 1 } | null>(null);
  // Not from the first press: the buttons hide during a drag, and a hidden one gets no click
  isDragging = $derived(this.range.length > 1);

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
    this.#dragged = { first: line, last: line, side };
    window.addEventListener('pointerup', this.#finish, { once: true });
  }

  extendTo(row: Row) {
    const last = this.#dragged && (row[this.#dragged.side] ?? row[0]);
    if (this.#dragged && last) {
      this.#dragged = { ...this.#dragged, last };
    }
  }

  #finish = () => {
    const { range } = this;
    this.#dragged = null;
    // Only one line: this was a click on its button
    if (range.length > 1) {
      this.onChoose(range);
    }
  };
}
