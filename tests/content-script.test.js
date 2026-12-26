import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFakeChrome, settle } from './helpers/fake-chrome.js';
import { recent } from './helpers/gitlab-pages.js';
import { loadScripts } from './helpers/load-scripts.js';

const CONTENT_SCRIPT_FILES = loadScripts(['background.js'], {
  globals: { chrome: createFakeChrome().chrome },
})('CONTENT_SCRIPT_FILES');

class FakeHighlight {
  constructor(...ranges) {
    this.texts = ranges.map(String);
  }
}

async function openDiffPage() {
  const browser = createFakeChrome();
  const highlights = new Map();
  const read = loadScripts(CONTENT_SCRIPT_FILES, {
    html: recent.file(recent.line('removed', 'Step 9.'), recent.line('added', 'Step 9. Go')),
    globals: { chrome: browser.chrome, CSS: { highlights }, Highlight: FakeHighlight },
  });
  await read('difflight');
  return { ...browser, highlights, style: read('document.querySelector("style")') };
}

test('recolours the page and highlights the added text', async () => {
  const { highlights, style } = await openDiffPage();
  assert.match(style.textContent, /::highlight\(difflight-added\)/);
  assert.deepEqual(highlights.get('difflight-added').texts, ['Go']);
});

test('follows the settings without a reload', async () => {
  const { chrome, stored, highlights, style } = await openDiffPage();
  stored['profile:Off'] = { enabled: false };
  chrome.storage.sync.onChanged.emit();
  await settle();
  assert.equal(style.textContent, '');
  assert.deepEqual(highlights.get('difflight-added').texts, []);
});
