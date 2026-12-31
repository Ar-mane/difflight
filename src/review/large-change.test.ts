import { expect, test } from 'vitest';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_URL,
  gitlabFile,
  gitlabThread,
} from '../test/hosts';
import { openReview } from '../test/review-page';

const openGitlab = (options: Record<string, unknown> = {}) =>
  openReview(GITLAB_URL, createGitlabAnswers(options));
type Review = Awaited<ReturnType<typeof openGitlab>>;

const openFiles = (...files: object[]) =>
  openGitlab({ 'diffs?per_page=100&page=1': { body: files } });
const change = (removed: string, added: string) => ({
  diff: `@@ -1 +1 @@\n-${removed}\n+${added}\n`,
});
const readNames = ({ readTexts }: Review) => readTexts('.open strong');
const readCurrentFile = ({ readText }: Review) => readText('.file-header h2');

test('finds a text in the changed lines, and shows its line', async () => {
  const review = await openFiles(
    gitlabFile('a.js', change('one', 'getTotal()')),
    gitlabFile('b.js', { diff: '@@ -1,2 +1,2 @@\n getTotal();\n-old\n+await GetTotal(1);\n' }),
  );
  const field = review.find<HTMLInputElement>('.find input');
  const search = async (text: string) => {
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await review.press('Shift');
  };
  await search('ge');
  expect(review.has('.matches')).toBe(false);
  await search('gettotal');
  expect(review.readTexts('.matches span')).toEqual(['a.js:1', 'b.js:2']);
  await review.click('.matches button', 'b.js:2');
  expect(readCurrentFile(review)).toBe('b.js');
  expect(review.readTexts('.found .code')).toEqual(['await GetTotal(1);']);
});

test('groups the files with the same change, and ticks them together', async () => {
  const same = change('using Old;', 'using New;');
  const review = await openFiles(
    gitlabFile('a/One.cs', same),
    gitlabFile('b/Two.cs', same),
    gitlabFile('c/Three.cs', { diff: '@@ -9 +9 @@\n-  using Old;\n+  using New;\n' }),
    gitlabFile('d/Other.cs', change('x', 'y')),
  );
  expect(readCurrentFile(review)).toBe('d/Other.cs');
  expect(review.readTexts('.folder strong')).toEqual(['d', 'Same change']);
  await review.press('x');
  expect(readCurrentFile(review)).toBe('a/One.cs');
  expect(review.readTexts('.folder strong')).toContain('− using Old;');
  await review.click('.check', 'Same change reviewed');
  expect(review.readText('.progress')).toMatch(/4 of 4 reviewed/);
});

test.each([
  ['py', false],
  ['js', true],
])('groups .%s files with another indentation: %s', async (extension, isGrouped) => {
  const review = await openFiles(
    ...['', '  ', '    '].map((indentation, index) =>
      gitlabFile(`${index}.${extension}`, change('x = 1', `${indentation}x = 2`)),
    ),
  );
  expect(review.readTexts('.folder strong').includes('Same change')).toBe(isGrouped);
});

test('keeps a file with a comment out of the group of the same change', async () => {
  const same = change('old', 'new');
  const review = await openGitlab({
    threads: [gitlabThread({})],
    'diffs?per_page=100&page=1': {
      body: ['src/cart.js', 'b.js', 'c.js', 'd.js'].map((path) => gitlabFile(path, same)),
    },
  });
  expect(readNames(review)).toEqual(['cart.js']);
});

test('searches the code and groups the same changes on GitHub too', async () => {
  const patch = '@@ -1 +1 @@\n-using Old;\n+using New;';
  const files = ['a.cs', 'b.cs', 'c.cs'].map((filename) => ({
    filename,
    status: 'modified',
    changes: 2,
    patch,
  }));
  const review = await openReview(GITHUB_URL, {
    ...createGithubAnswers(),
    'pulls/7/files': { body: files },
    'pulls/7/comments': { body: [] },
  });
  expect(review.readTexts('.folder strong')).toContain('Same change');
  const field = review.find<HTMLInputElement>('.find input');
  field.value = 'using new';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await review.press('Shift');
  expect(review.readTexts('.matches span')).toEqual(['a.cs:1', 'b.cs:1', 'c.cs:1']);
});
