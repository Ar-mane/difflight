import { expect, test } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { fakeHighlights, prepareBrowser, settle, skipDelays } from './browser';
import { recent } from './gitlab-pages';
import { resetPage, startPageScript } from './review-page';

async function openDiffPage() {
  const lines = [recent.line('removed', 'Step 9.'), recent.line('added', 'Step 9. Go')];
  await resetPage('https://gitlab.test/team/shop', recent.file(...lines));
  await prepareBrowser();
  const highlights = fakeHighlights();
  await startPageScript();
  const readStyle = () =>
    [...document.querySelectorAll('html > style')].map((style) => style.textContent).join('');
  return { highlights, readStyle };
}

test('recolours the page and highlights the added text', async () => {
  const { highlights, readStyle } = await openDiffPage();
  expect(readStyle()).toMatch(/::highlight\(difflight-added\)/);
  expect([...(highlights.get('difflight-added') ?? [])]).toEqual(['Go']);
});

test('follows the settings without a reload', async () => {
  const { highlights, readStyle } = await openDiffPage();
  await fakeBrowser.storage.sync.set({ settings: { enabled: false } });
  await settle();
  expect(readStyle()).not.toMatch(/::highlight/);
  expect([...(highlights.get('difflight-added') ?? [])]).toEqual([]);
});

test('runs once, even when the background starts it again', async () => {
  const { readStyle } = await openDiffPage();
  const style = readStyle();
  await startPageScript();
  expect(readStyle()).toBe(style);
});

test('reads the lines again only when the diff changes', async () => {
  const { highlights } = await openDiffPage();
  const first = highlights.get('difflight-added');
  document.body.append(document.createElement('p'));
  await settle();
  await skipDelays();
  expect(highlights.get('difflight-added')).toBe(first);
  const file = recent.file(recent.line('removed', 'Old one'), recent.line('added', 'Old one, new'));
  document.body.insertAdjacentHTML('beforeend', `<div>${file}</div>`);
  await settle();
  await skipDelays();
  expect([...(highlights.get('difflight-added') ?? [])]).toEqual(['Go', ', new']);
});
