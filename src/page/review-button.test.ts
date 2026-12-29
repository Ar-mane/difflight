import { expect, test } from 'vitest';
import { resetPage, startPageScript } from '../test/review-page';
import { fakeHighlights, prepareBrowser } from '../test/browser';

const findPrevious = () =>
  document.querySelector('#difflight-review-button')?.previousElementSibling?.textContent;

async function openPage(url: string, html: string) {
  await resetPage(url, html);
  await prepareBrowser({ stored: { sites: [new URL(url).origin] } });
  fakeHighlights();
  await startPageScript();
}

test('sits right of the changes, on both sites', async () => {
  await openPage(
    'https://gitlab.test/team/shop/-/merge_requests/7',
    `<div class="merge-request-tabs-container"><ul>
      <li>Overview</li><li class="diffs-tab">Changes</li></ul></div>`,
  );
  expect(findPrevious()).toBe('Changes');
  await openPage(
    'https://github.com/team/shop/pull/7',
    '<nav><a href="/team/shop/pull/7">Talk</a><a href="/team/shop/pull/7/files">Files</a></nav>',
  );
  expect(findPrevious()).toBe('Files');
});

test('stays in a corner on a page without tabs', async () => {
  await openPage('https://gitlab.test/team/shop/-/commit/0a1b2c3d', '<main></main>');
  expect(document.querySelector('#difflight-review-button.in-tabs')).toBe(null);
  expect(document.querySelector('#difflight-review-button')).not.toBe(null);
});
