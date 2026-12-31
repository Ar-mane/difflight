// Opens the build on two real pull requests, made for this: pnpm try
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { startChrome } from './chrome.js';

const PROJECT = 'https://github.com/Ar-mane/difflight-release-test/pull';
const PULL_REQUESTS = [
  { name: 'small', url: `${PROJECT}/1`, files: 84, deleted: 3, threads: 27 },
  { name: 'big', url: `${PROJECT}/2`, files: 100, deleted: 14, threads: 21 },
];
const TIMEOUT_MS = 20_000;
const SCREEN = `document.querySelector('difflight-review')?.shadowRoot`;

const folder = mkdtempSync(join(tmpdir(), 'difflight-'));
const extension = join(folder, 'extension');

// A copy that may read GitHub from the start: nobody is there to accept Chrome's question
function copyBuild() {
  cpSync('.output/chrome-mv3', extension, { recursive: true });
  const manifestPath = join(extension, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  writeFileSync(
    manifestPath,
    JSON.stringify({
      ...manifest,
      host_permissions: ['https://github.com/*', 'https://api.github.com/*'],
    }),
  );
}

async function waitFor(page, condition) {
  const end = Date.now() + TIMEOUT_MS;
  while (!(await page.run(`(async () => Boolean(${condition}))()`))) {
    if (Date.now() > end) {
      throw new Error(`Waited too long for ${condition}`);
    }
    await wait(100);
  }
}

const readScreen = `(() => {
  const count = (selector) => ${SCREEN}.querySelectorAll(selector).length;
  const badges = [...${SCREEN}.querySelectorAll('.row .threads')];
  return {
    error: ${SCREEN}.querySelector('.message.error')?.textContent.trim() ?? '',
    // Not the rows: a folded group hides some
    files: Number(${SCREEN}.querySelector('.progress').textContent.match(/of (\\d+)/)?.[1]),
    deleted: count('.row.is-deleted'),
    threads: badges.reduce((sum, badge) => sum + Number(badge.textContent), 0),
    brokenIcons: [...${SCREEN}.querySelectorAll('img.icon')].filter((icon) => !icon.naturalWidth)
      .length,
  };
})()`;

function findProblems(found, wanted) {
  return [
    found.error,
    found.files !== wanted.files && `${found.files} files instead of ${wanted.files}`,
    found.deleted !== wanted.deleted && `${found.deleted} deleted instead of ${wanted.deleted}`,
    found.threads < wanted.threads && `${found.threads} threads, less than ${wanted.threads}`,
    found.brokenIcons > 0 && `${found.brokenIcons} broken icons`,
  ].filter(Boolean);
}

async function tryPullRequest(chrome, wanted) {
  const page = await chrome.openPage(wanted.url);
  await waitFor(page, `document.querySelector('#difflight-review-button')`);
  await page.run(`document.querySelector('#difflight-review-button').click()`);
  await waitFor(page, `${SCREEN}?.querySelector('.hunk, .message.error')`);
  await page.run(`${SCREEN}.querySelector('.quick-look [aria-expanded=false]')?.click()`);
  await wait(500);
  const problems = findProblems(await page.run(readScreen), wanted);
  writeFileSync(`.output/${wanted.name}.png`, await page.takePicture());
  console.log(
    `${problems.length === 0 ? '✓' : '✗'} ${wanted.name}: ${problems.join(', ') || 'ok'}`,
  );
  return problems.length === 0;
}

copyBuild();
const chrome = startChrome(join(folder, 'profile'));
try {
  const { id } = await chrome.send('Extensions.loadUnpacked', { path: extension });
  const popup = await chrome.openPage(`chrome-extension://${id}/popup.html`);
  await waitFor(popup, `document.querySelector('button')`);
  await popup.run(`chrome.storage.sync.set({ sites: ['https://github.com'] })`);
  await waitFor(popup, `(await chrome.scripting.getRegisteredContentScripts()).length`);
  const results = await Promise.all(PULL_REQUESTS.map((wanted) => tryPullRequest(chrome, wanted)));
  process.exitCode = results.every(Boolean) ? 0 : 1;
} finally {
  await chrome.close();
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
