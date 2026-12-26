import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFakeChrome, settle } from './helpers/fake-chrome.js';
import { loadScripts } from './helpers/load-scripts.js';

function startBackground(options) {
  const browser = createFakeChrome(options);
  loadScripts(['background.js'], { globals: { chrome: browser.chrome } });
  return browser;
}

async function install(options) {
  const browser = startBackground(options);
  browser.chrome.runtime.onInstalled.emit();
  await settle();
  return browser;
}

test('runs the content script only on the sites Chrome allows', async () => {
  const { registeredScripts } = await install({
    stored: { sites: ['https://allowed.test', 'https://refused.test'] },
    allowedPatterns: ['https://allowed.test/*'],
  });
  assert.equal(registeredScripts.length, 1);
  assert.deepEqual(registeredScripts[0].matches, ['https://allowed.test/*']);
  assert.equal(registeredScripts[0].runAt, 'document_start');
});

test('starts in the open tabs, even after a tab that refuses scripts', async () => {
  const { tabs } = await install({
    stored: { sites: ['https://gitlab.test'] },
    allowedPatterns: ['https://gitlab.test/*'],
    tabs: [{ id: 1, isErrorPage: true }, { id: 2 }],
  });
  assert.equal(tabs[1].isRunning, true);
});

test('stops running once the permission is removed', async () => {
  const { chrome, allowed, registeredScripts } = await install({
    stored: { sites: ['https://gitlab.test'] },
    allowedPatterns: ['https://gitlab.test/*'],
  });
  allowed.clear();
  chrome.permissions.onRemoved.emit();
  await settle();
  assert.deepEqual(registeredScripts, []);
});

test('handles permission and storage events that come together', async () => {
  const { chrome, registeredScripts } = startBackground({
    stored: { sites: ['https://gitlab.test'] },
    allowedPatterns: ['https://gitlab.test/*'],
  });
  chrome.permissions.onAdded.emit();
  chrome.storage.sync.onChanged.emit({ sites: {} });
  await settle();
  assert.equal(registeredScripts.length, 1);
});

test('moves the settings of version 2.0 into a profile', async () => {
  const { stored } = await install({ stored: { url: 'https://gitlab.test', zoom: 120 } });
  assert.deepEqual(stored.sites, ['https://gitlab.test']);
  assert.equal(stored['profile:Par défaut'].zoom, 120);
  assert.deepEqual(Object.keys(stored).sort(), ['profile:Par défaut', 'sites']);
});

test('opens the settings after the install only when there is no site', async () => {
  assert.deepEqual((await install()).openedPages, ['options']);
  assert.deepEqual((await install({ stored: { sites: ['https://a.test'] } })).openedPages, []);
});

test('offers the site of the current tab when the icon is clicked', () => {
  const { chrome, openedPages } = startBackground();
  chrome.action.onClicked.emit({ url: 'https://gitlab.test/a/b' });
  chrome.action.onClicked.emit({ url: 'chrome://extensions' });
  const optionsPage = 'chrome-extension://difflight/options/options.html';
  assert.deepEqual(openedPages, [`${optionsPage}?site=https%3A%2F%2Fgitlab.test`, optionsPage]);
});
