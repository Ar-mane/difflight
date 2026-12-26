/* global createElement */
/* exported createResizer */

const WIDTH_STORAGE_KEY = 'difflight-files-width';
const FILES_WIDTH = { default: 320, min: 240, max: 900, step: 20 };
// From the edge of the window to the middle of the resizer, without the list itself
const RESIZER_OFFSET = 15;

const readFilesWidth = () => Number(localStorage.getItem(WIDTH_STORAGE_KEY)) || FILES_WIDTH.default;

function setFilesWidth(resizer, wantedWidth) {
  const width = Math.min(Math.max(Math.round(wantedWidth), FILES_WIDTH.min), FILES_WIDTH.max);
  // On the page itself, because GitLab's diff starts where the list ends
  document.documentElement.style.setProperty('--difflight-files-width', `${width}px`);
  resizer.ariaValueNow = String(width);
  return width;
}

function saveFilesWidth(resizer, wantedWidth) {
  localStorage.setItem(WIDTH_STORAGE_KEY, setFilesWidth(resizer, wantedWidth));
}

function resizeWithKeys(event) {
  const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (direction) {
    event.preventDefault();
    saveFilesWidth(event.target, readFilesWidth() + direction * FILES_WIDTH.step);
  }
}

function createResizer() {
  const resizer = createElement('div', {
    className: 'resizer',
    role: 'separator',
    tabIndex: 0,
    title: 'Drag to resize the list, double-click to reset it',
    ariaLabel: 'Width of the file list',
    ariaOrientation: 'vertical',
    ariaValueMin: String(FILES_WIDTH.min),
    ariaValueMax: String(FILES_WIDTH.max),
    onpointerdown: ({ pointerId }) => resizer.setPointerCapture(pointerId),
    onpointermove: ({ pointerId, clientX }) => {
      if (resizer.hasPointerCapture(pointerId)) {
        saveFilesWidth(resizer, clientX - RESIZER_OFFSET);
      }
    },
    ondblclick: () => saveFilesWidth(resizer, FILES_WIDTH.default),
    onkeydown: resizeWithKeys,
  });
  setFilesWidth(resizer, readFilesWidth());
  return resizer;
}
