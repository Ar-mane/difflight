import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFakeChrome } from './helpers/fake-chrome.js';
import { loadScripts } from './helpers/load-scripts.js';

const read = loadScripts(['shared/settings.js']);
const cleanSettings = read('cleanSettings');

function loadStateFrom(stored) {
  const { chrome } = createFakeChrome({ stored });
  return loadScripts(['shared/settings.js'], { globals: { chrome } })('loadState')();
}

test('gives the default settings when there are none', () => {
  assert.deepEqual({ ...cleanSettings() }, { ...read('DEFAULT_SETTINGS') });
});

test('keeps valid settings', () => {
  const settings = cleanSettings({ addedBg: '#010203', zoom: 120, underline: true });
  assert.equal(settings.addedBg, '#010203');
  assert.equal(settings.zoom, 120);
  assert.equal(settings.underline, true);
});

test('replaces invalid settings and drops unknown ones', () => {
  const settings = cleanSettings({
    addedBg: 'red;} body{display:none',
    bold: 'yes',
    zoom: 9000,
    extra: 1,
  });
  assert.equal(settings.addedBg, '#86e5a2');
  assert.equal(settings.bold, true);
  assert.equal(settings.zoom, 100);
  assert.equal('extra' in settings, false);
});

test('starts with one default profile', async () => {
  const state = await loadStateFrom({});
  assert.deepEqual(Object.keys(state.profiles), ['Par défaut']);
  assert.equal(state.activeProfile, 'Par défaut');
  assert.equal(state.sites.length, 0);
});

test('uses the first profile when the active one is gone', async () => {
  const state = await loadStateFrom({ active: 'Gone', 'profile:Team': { zoom: 120 } });
  assert.equal(state.activeProfile, 'Team');
  assert.equal(state.settings.zoom, 120);
});

test('accepts any profile name, even one with a meaning in JavaScript', async () => {
  const state = await loadStateFrom({ active: '__proto__', 'profile:__proto__': { zoom: 120 } });
  assert.equal(state.activeProfile, '__proto__');
  assert.equal(state.settings.zoom, 120);
});
