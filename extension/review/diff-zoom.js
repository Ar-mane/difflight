/* global createElement, loadState, profileKey, DEFAULT_SETTINGS, NUMBER_LIMITS */
/* exported changeZoom, resetZoom, createZoomButtons */

const ZOOM_STEP = 10;

let lastZoomChange = Promise.resolve();

async function saveZoom(computeZoom) {
  const { settings, activeProfile } = await loadState();
  const { min, max } = NUMBER_LIMITS.zoom;
  const zoom = Math.min(max, Math.max(min, computeZoom(settings.zoom)));
  await chrome.storage.sync.set({ [profileKey(activeProfile)]: { ...settings, zoom } });
}

// One after the other, so that quick clicks all count. The page changes once the size is saved
function queueZoomChange(computeZoom) {
  const change = () => saveZoom(computeZoom);
  lastZoomChange = lastZoomChange.then(change, change);
}

const changeZoom = (direction) => queueZoomChange((zoom) => zoom + direction * ZOOM_STEP);
const resetZoom = () => queueZoomChange(() => DEFAULT_SETTINGS.zoom);

function createZoomButtons() {
  const smaller = createElement(
    'button',
    { title: 'Smaller code (−)', ariaLabel: 'Smaller code', onclick: () => changeZoom(-1) },
    '−',
  );
  const size = createElement('button', {
    className: 'size',
    title: 'Back to the normal size',
    onclick: resetZoom,
  });
  const larger = createElement(
    'button',
    { title: 'Larger code (+)', ariaLabel: 'Larger code', onclick: () => changeZoom(1) },
    '+',
  );
  const element = createElement(
    'div',
    { className: 'zoom', role: 'group', ariaLabel: 'Code size' },
    smaller,
    size,
    larger,
  );

  const show = ({ enabled, zoom }) => {
    // The size is part of the profile, which does nothing while Difflight is off
    element.hidden = !enabled;
    size.textContent = `${zoom}%`;
    smaller.disabled = zoom <= NUMBER_LIMITS.zoom.min;
    larger.disabled = zoom >= NUMBER_LIMITS.zoom.max;
  };
  return { element, show };
}
