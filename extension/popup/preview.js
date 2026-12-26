/* global GITLAB, ADDED_HIGHLIGHT, REMOVED_HIGHLIGHT, paintDiff, page, state, editColor */
/* exported showPreview, connectPreview */

const showPreview = () => paintDiff(page.diffStyle, state.settings);

function isInHighlight(name, { clientX, clientY }) {
  const areas = [...CSS.highlights.get(name)].flatMap((range) => [...range.getClientRects()]);
  return areas.some(
    ({ left, right, top, bottom }) =>
      clientX >= left && clientX <= right && clientY >= top && clientY <= bottom,
  );
}

function findClickedColor(click) {
  const isIn = (selector) => click.target.closest(selector) !== null;
  const colors = [
    ['addedBg', () => isIn(GITLAB.addedWord)],
    ['removedBg', () => isIn(GITLAB.removedWord)],
    ['addedBg', () => isInHighlight(ADDED_HIGHLIGHT, click)],
    ['removedBg', () => isInHighlight(REMOVED_HIGHLIGHT, click)],
    ['addedLine', () => isIn(GITLAB.addedLine)],
    ['removedLine', () => isIn(GITLAB.removedLine)],
  ];
  return colors.find(([, isClicked]) => isClicked())?.[0];
}

function connectPreview() {
  page.preview.addEventListener('click', (click) => {
    const color = findClickedColor(click);
    if (color) {
      editColor(color);
    }
  });
}
