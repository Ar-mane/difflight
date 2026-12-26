import { browser } from 'wxt/browser';
import { DEFAULT_SETTINGS, loadState, NUMBER_LIMITS, profileKey } from '../lib/settings';

const STEP = 10;

let lastChange = Promise.resolve();

async function saveZoom(computeZoom: (zoom: number) => number) {
  const { settings, activeProfile } = await loadState();
  const { min, max } = NUMBER_LIMITS.zoom;
  const zoom = Math.min(max, Math.max(min, computeZoom(settings.zoom)));
  await browser.storage.sync.set({ [profileKey(activeProfile)]: { ...settings, zoom } });
}

// One after the other, so that quick clicks all count. The page changes once the size is saved
function queueChange(computeZoom: (zoom: number) => number) {
  const change = () => saveZoom(computeZoom);
  lastChange = lastChange.then(change, change);
}

export const changeZoom = (direction: 1 | -1) => queueChange((zoom) => zoom + direction * STEP);
export const resetZoom = () => queueChange(() => DEFAULT_SETTINGS.zoom);
