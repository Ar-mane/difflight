import { expect, test } from 'vitest';
import { older, recent } from '../test/gitlab-pages';
import { findChangedText } from './changed-text';

const MARK_ALL = { enabled: true, markAdded: true, markRemoved: true, markWholeFiles: false };

function highlight(html: string, settings = {}) {
  document.body.innerHTML = html;
  const { added, removed } = findChangedText({ ...MARK_ALL, ...settings });
  return { added: Array.from(added, String), removed: Array.from(removed, String) };
}

test('marks added text in recent GitLab', () => {
  const page = recent.file(recent.line('removed', 'Step 9.'), recent.line('added', 'Step 9. Go'));
  expect(highlight(page)).toEqual({ added: ['Go'], removed: [] });
});

test('marks added text in GitLab 16.11', () => {
  const page = older.file(older.line('old', 'foo(a)'), older.line('new', 'foo(a, b)'));
  expect(highlight(page)).toEqual({ added: [', b'], removed: [] });
});

test('marks text that syntax colours split into several elements', () => {
  const page = recent.file(
    recent.line('removed', 'let total = 1;'),
    recent.line('added', '<b>let</b> total = <i>1</i> + <i>2</i>;'),
  );
  expect(highlight(page).added).toEqual(['+ 2']);
});

test('starts a new block when a removed line follows an added one', () => {
  const page = recent.file(
    recent.line('removed', 'first'),
    recent.line('added', 'first one'),
    recent.line('removed', 'second'),
    recent.line('added', 'first'),
  );
  expect(highlight(page)).toEqual({ added: ['one', 'first'], removed: ['second'] });
});

test('compares all the rows of a side-by-side change', () => {
  const page = recent.file(
    recent.sideBySide('1. Read the file', '1. Something new'),
    recent.sideBySide('9. Unrelated', '2. Read the file'),
  );
  expect(highlight(page).added).toEqual(['1. Something new', '2']);
});

test('leaves the lines that GitLab already marks', () => {
  const page = recent.file(
    recent.line('', 'context'),
    recent.line('added', 'say <span class="idiff addition">hello</span>'),
  );
  expect(highlight(page).added).toEqual([]);
});

test('marks entirely new files only when asked', () => {
  const page = older.file(older.header(), older.line('new', 'new file'));
  expect(highlight(page).added).toEqual([]);
  expect(highlight(page, { markWholeFiles: true }).added).toEqual(['new file']);
});

test('marks only what the settings ask for', () => {
  const page = recent.file(recent.line('removed', 'abcd x'), recent.line('added', 'abcd y'));
  expect(highlight(page, { markRemoved: false })).toEqual({ added: ['y'], removed: [] });
  expect(highlight(page, { markAdded: false })).toEqual({ added: [], removed: ['x'] });
  expect(highlight(page, { enabled: false })).toEqual({ added: [], removed: [] });
});
