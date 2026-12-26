import { beforeEach, expect, test } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { cleanSettings, DEFAULT_SETTINGS, loadState } from './settings';

beforeEach(() => fakeBrowser.reset());

test('replaces what is missing, unknown or not valid', () => {
  const settings = cleanSettings({
    addedBg: 'red; } body { display: none',
    zoom: 900,
    bold: 'yes',
    underline: true,
    unknown: 1,
  });
  expect(settings).toEqual({ ...DEFAULT_SETTINGS, underline: true });
});

test('starts with a default profile', async () => {
  const state = await loadState();
  expect(state).toMatchObject({ sites: [], activeProfile: 'Default', settings: DEFAULT_SETTINGS });
});

test('reads the profiles saved by the version in plain JavaScript', async () => {
  await fakeBrowser.storage.sync.set({
    sites: ['https://gitlab.test'],
    active: 'Team',
    'profile:Mine': {},
    'profile:Team': { zoom: 120 },
  });
  const state = await loadState();
  expect(state.sites).toEqual(['https://gitlab.test']);
  expect(Object.keys(state.profiles)).toEqual(['Mine', 'Team']);
  expect(state.settings.zoom).toBe(120);
});

test('uses the first profile when the active one is gone', async () => {
  await fakeBrowser.storage.sync.set({ active: 'Gone', 'profile:Team': { zoom: 120 } });
  const state = await loadState();
  expect(state).toMatchObject({ activeProfile: 'Team', settings: { zoom: 120 } });
});

test('accepts any profile name, even one with a meaning in JavaScript', async () => {
  await fakeBrowser.storage.sync.set({ active: '__proto__', 'profile:__proto__': { zoom: 120 } });
  const state = await loadState();
  expect(state).toMatchObject({ activeProfile: '__proto__', settings: { zoom: 120 } });
});
