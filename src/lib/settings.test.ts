import { beforeEach, expect, test } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { cleanSettings, DEFAULT_SETTINGS, loadState, saveSettings } from './settings';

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

test('starts with the default settings', async () => {
  expect(await loadState()).toEqual({ sites: [], githubs: [], settings: DEFAULT_SETTINGS });
});

test.each<object>([
  { active: 'Team', 'profile:Mine': {}, 'profile:Team': { zoom: 120 } },
  { 'profile:Default': { zoom: 120 } },
])('keeps the settings that version 1.0 had in a profile', async (stored) => {
  await fakeBrowser.storage.sync.set(stored);
  expect((await loadState()).settings.zoom).toBe(120);
  await saveSettings({ ...DEFAULT_SETTINGS, zoom: 90 });
  expect((await loadState()).settings.zoom).toBe(90);
});

test('keeps the files for a quick look, unless the list is too long to save', () => {
  expect(cleanSettings({ quickLook: '*.snap' }).quickLook).toBe('*.snap');
  expect(cleanSettings({ quickLook: 'a'.repeat(1001) }).quickLook).toBe('');
});
