import { expect, test, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { fakeHighlights, prepareBrowser, settle } from './browser';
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
  await fakeBrowser.storage.sync.set({ 'profile:Off': { enabled: false } });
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

test('tells the pop-up whether there is something to review', async () => {
  await openDiffPage();
  const answer = vi.fn();
  await fakeBrowser.runtime.onMessage.trigger('enter-review', {}, answer);
  expect(answer).toHaveBeenCalledWith(false);
});
