import assert from 'node:assert/strict';
import { test } from 'node:test';
import { older, recent } from './helpers/gitlab-pages.js';
import { loadScripts } from './helpers/load-scripts.js';

const FILES = [
  'shared/gitlab-selectors.js',
  'content/changed-part.js',
  'content/change-blocks.js',
  'content/changed-text.js',
];
const MARK_ALL = { enabled: true, markAdded: true, markRemoved: true, markWholeFiles: false };

function highlight(html, settings = {}) {
  const findChangedText = loadScripts(FILES, { html })('findChangedText');
  const { added, removed } = findChangedText({ ...MARK_ALL, ...settings });
  return { added: Array.from(added, String), removed: Array.from(removed, String) };
}

test('marks added text in recent GitLab', () => {
  const page = recent.file(recent.line('removed', 'Step 9.'), recent.line('added', 'Step 9. Go'));
  assert.deepEqual(highlight(page), { added: ['Go'], removed: [] });
});

test('marks added text in GitLab 16.11', () => {
  const page = older.file(older.line('old', 'foo(a)'), older.line('new', 'foo(a, b)'));
  assert.deepEqual(highlight(page), { added: [', b'], removed: [] });
});

test('marks text that syntax colours split into several elements', () => {
  const page = recent.file(
    recent.line('removed', 'let total = 1;'),
    recent.line('added', '<b>let</b> total = <i>1</i> + <i>2</i>;'),
  );
  assert.deepEqual(highlight(page).added, ['+ 2']);
});

test('starts a new block when a removed line follows an added one', () => {
  const page = recent.file(
    recent.line('removed', 'first'),
    recent.line('added', 'first one'),
    recent.line('removed', 'second'),
    recent.line('added', 'first'),
  );
  assert.deepEqual(highlight(page), { added: ['one', 'first'], removed: ['second'] });
});

test('compares all the rows of a side-by-side change', () => {
  const page = recent.file(
    recent.sideBySide('1. Read the file', '1. Something new'),
    recent.sideBySide('9. Unrelated', '2. Read the file'),
  );
  assert.deepEqual(highlight(page).added, ['1. Something new', '2']);
});

test('leaves the lines that GitLab already marks', () => {
  const page = recent.file(
    recent.line('', 'context'),
    recent.line('added', 'say <span class="idiff addition">hello</span>'),
  );
  assert.deepEqual(highlight(page).added, []);
});

test('marks entirely new files only when asked', () => {
  const page = older.file(older.header(), older.line('new', 'new file'));
  assert.deepEqual(highlight(page).added, []);
  assert.deepEqual(highlight(page, { markWholeFiles: true }).added, ['new file']);
});

test('marks only what the settings ask for', () => {
  const page = recent.file(recent.line('removed', 'abcd x'), recent.line('added', 'abcd y'));
  assert.deepEqual(highlight(page, { markRemoved: false }), { added: ['y'], removed: [] });
  assert.deepEqual(highlight(page, { markAdded: false }), { added: [], removed: ['x'] });
  assert.deepEqual(highlight(page, { enabled: false }), { added: [], removed: [] });
});
