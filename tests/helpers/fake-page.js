// What Chrome gives to a page and jsdom does not.

class FakeHighlight {
  constructor(...ranges) {
    this.texts = ranges.map(String);
  }
}

export function createHighlightGlobals() {
  const highlights = new Map();
  return { highlights, globals: { CSS: { highlights }, Highlight: FakeHighlight } };
}

/** Answers every `<dialog>` of the page as soon as it opens. */
export function answerDialogs(window, answer) {
  window.HTMLDialogElement.prototype.showModal = function showModal() {
    setImmediate(() => {
      this.returnValue = answer;
      this.dispatchEvent(new window.Event('close'));
    });
  };
}
