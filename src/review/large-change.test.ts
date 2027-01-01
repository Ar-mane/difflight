import { expect, test } from 'vitest';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_URL,
  gitlabFile,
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

test('searches the code on GitHub too', async () => {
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
  const field = review.find<HTMLInputElement>('.find input');
  field.value = 'using new';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await review.press('Shift');
  expect(review.readTexts('.matches span')).toEqual(['a.cs:1', 'b.cs:1', 'c.cs:1']);
});
