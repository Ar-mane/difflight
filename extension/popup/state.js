/* global loadState, profileKey, showStatus, showEverything, showSettings */
/* exported refresh, save, tryToWrite, changeSettings, savePendingSettings */

// Chrome limits the number of writes per minute: save once the user stops moving a slider
const SAVE_DELAY_MS = 300;

let state;
let pendingValues = null;
let saveTimer;

async function refresh() {
  state = await loadState();
  await showEverything();
}

// Chrome refuses to write when there are too many profiles or writes
async function tryToWrite(write) {
  try {
    await write();
    return true;
  } catch (error) {
    showStatus(`Non enregistré : ${error.message}`, 'error');
    return false;
  }
}

const save = (values) => tryToWrite(() => chrome.storage.sync.set(values));

async function savePendingSettings() {
  clearTimeout(saveTimer);
  if (!pendingValues) {
    return;
  }
  const values = pendingValues;
  pendingValues = null;
  if (await save(values)) {
    showStatus('Enregistré.');
  }
}

function changeSettings(changes) {
  Object.assign(state.settings, changes);
  showSettings();
  pendingValues = { [profileKey(state.activeProfile)]: state.settings };
  clearTimeout(saveTimer);
  saveTimer = setTimeout(savePendingSettings, SAVE_DELAY_MS);
}
