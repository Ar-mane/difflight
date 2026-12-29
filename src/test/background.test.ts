import { expect, test, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { prepareBrowser, readStored, settle } from './browser';

const SITE = 'https://gitlab.test';
const ALLOWED = { stored: { sites: [SITE] }, allowedPatterns: [`${SITE}/*`] };

async function startBackground(options: Parameters<typeof prepareBrowser>[0]) {
  const browser = await prepareBrowser(options);
  vi.resetModules();
  const { default: background } = await import('../entrypoints/background');
  await background.main();
  return browser;
}

async function install(options: Parameters<typeof prepareBrowser>[0]) {
  const browser = await startBackground(options);
  await fakeBrowser.runtime.onInstalled.trigger({ reason: 'install' });
  await settle();
  return browser;
}

test('runs the page script only on the sites Chrome allows', async () => {
  const { registered } = await install({
    stored: { sites: ['https://allowed.test', 'https://refused.test'] },
    allowedPatterns: ['https://allowed.test/*'],
  });
  expect(registered).toHaveLength(1);
  expect(registered[0]).toMatchObject({
    matches: ['https://allowed.test/*'],
    runAt: 'document_start',
  });
});

test('starts in the open tabs, even after a tab that refuses scripts', async () => {
  const { tabs } = await install({ ...ALLOWED, tabs: [{ id: 1, isErrorPage: true }, { id: 2 }] });
  expect(tabs[1]?.isRunning).toBe(true);
});

test('stops running once the site is removed', async () => {
  const { registered } = await install(ALLOWED);
  await fakeBrowser.storage.sync.set({ sites: [] });
  await settle();
  expect(registered).toEqual([]);
});

test('handles events that come together', async () => {
  const { registered } = await startBackground({ allowedPatterns: [`${SITE}/*`] });
  await Promise.all([
    fakeBrowser.storage.sync.set({ sites: [SITE] }),
    fakeBrowser.runtime.onInstalled.trigger({ reason: 'update', previousVersion: '3.0' }),
  ]);
  await settle();
  expect(registered).toHaveLength(1);
});

test('moves the settings of version 2.0 to their new place', async () => {
  await install({ stored: { url: SITE, zoom: 120 } });
  const stored = await readStored();
  expect(Object.keys(stored).sort()).toEqual(['settings', 'sites']);
  expect(stored).toMatchObject({ sites: [SITE], settings: { zoom: 120 } });
});

test('opens the pop-up after the install only when there is no site', async () => {
  const empty = await install({});
  expect(empty.openPopup).toHaveBeenCalledOnce();
  const ready = await install(ALLOWED);
  expect(ready.openPopup).not.toHaveBeenCalled();
});

test('answers about GitHub to the pages of the GitHubs in the list only', async () => {
  await startBackground({ stored: { sites: [SITE, 'https://github.com'] } });
  const fetch = vi.fn(async () => new Response('[]'));
  vi.stubGlobal('fetch', fetch);
  const ask = async (origin: string) => {
    const question = { path: 'repos/a/b/pulls' };
    const sender = { origin, tab: { id: 1 } };
    await fakeBrowser.runtime.onMessage.trigger(
      { type: 'github-request', question },
      sender as never,
      () => {},
    );
    await settle();
    return fetch.mock.calls.length;
  };
  expect(await ask(SITE)).toBe(0);
  expect(await ask('https://git.acme.test')).toBe(0);
  expect(await ask('https://github.com')).toBe(1);
});

test('keeps the GitHub token out of reach of the pages', async () => {
  await startBackground({});
  expect(fakeBrowser.storage.local.setAccessLevel).toHaveBeenCalledWith({
    accessLevel: 'TRUSTED_CONTEXTS',
  });
});
