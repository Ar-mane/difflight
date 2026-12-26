import { expect, test } from 'vitest';
import { settle } from '../test/browser';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_API,
  GITLAB_URL,
  gitlabFile,
  gitlabThread,
} from '../test/hosts';
import { clickReviewButton, openReview } from '../test/review-page';

type Options = Parameters<typeof createGitlabAnswers>[0];
const openGitlab = (options?: Options) => openReview(GITLAB_URL, createGitlabAnswers(options));
type Review = Awaited<ReturnType<typeof openGitlab>>;

const readTyped = ({ find }: Review) => find<HTMLTextAreaElement>('textarea').value;

const press = (button: Element) =>
  button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));

async function drag({ find }: Review, from: string, to: string) {
  press(find(from));
  find(to).closest('tr')?.dispatchEvent(new Event('pointerenter'));
  window.dispatchEvent(new Event('pointerup'));
  await settle();
}

async function clickTwice({ click }: Review, selector: string, labels: [string, string]) {
  await click(selector, labels[0]);
  await click(selector, labels[1]);
}

test('keeps an unsent comment after the review is closed, until it is sent', async () => {
  const review = await openGitlab();
  await review.click('.number.added .add');
  await review.type('Long comment');
  const reopen = async () => {
    await review.click('.bar button', 'Leave');
    await clickReviewButton();
  };
  await reopen();
  expect(readTyped(review)).toBe('Long comment');
  expect(review.has('.current .draft')).toBe(true);
  await review.click('.composer .primary');
  await reopen();
  expect(review.has('textarea, .draft')).toBe(false);
});

test('gives back an unsent comment whose line is gone', async () => {
  let diff = '@@ -1 +1 @@\n-one\n+two\n';
  const review = await openGitlab({
    'diffs?per_page=100&page=1': () => ({ body: [gitlabFile('cart.js', { diff })] }),
  });
  await review.click('.number.added .add');
  await review.type('Long comment');
  await review.click('.bar button', 'Leave');
  diff = '@@ -8 +8 @@\n-one\n+two\n';
  await clickReviewButton();
  expect(review.readText('.written')).toBe('Long comment');
  await review.click('.thread button', 'Discard');
  expect(review.has('.written, .draft')).toBe(false);
});

test('keeps the button in place while it is pressed, so that one click comments on one line', async () => {
  const review = await openGitlab();
  press(review.find('.number.added .add'));
  await settle();
  expect(review.has('.dragging')).toBe(false);
  window.dispatchEvent(new Event('pointerup'));
  await review.click('.number.added .add');
  expect(review.has('.composer')).toBe(true);
  expect(review.has('.range')).toBe(false);
});

test('comments on the lines between the two ends of a drag, whichever comes first', async () => {
  const review = await openGitlab();
  await drag(review, 'tr:last-child .add', '.number.added');
  expect(review.readText('.range')).toBe('Lines +2 to 3');
  await review.click('.tools button', 'Suggest change');
  await review.click('.composer .primary');
  const [sent] = review.findSent('POST', '/discussions');
  expect(sent?.body.body).toContain('```suggestion:-1+0\nreturn Request(items, tax);\n// end\n```');
  expect(sent?.body.position).toMatchObject({
    old_line: 3,
    new_line: 3,
    line_range: {
      start: { type: 'new', new_line: 2 },
      end: { type: 'new', old_line: 3, new_line: 3 },
    },
  });
});

test('tells which lines a thread is about', async () => {
  const notes = [{ id: '1a1', position: { line_range: { start: { new_line: 1 } } } }];
  const review = await openGitlab({ threads: [gitlabThread({})], notes });
  expect(review.readText('.thread summary')).toMatch(/lines 1 to 2/);
});

const SUGGESTION = { id: 5, from_content: 'old\n', to_content: 'new\n', applied: false };
const SUGGESTION_HTML = 'Shorter<pre class="code language-suggestion"><code>new</code></pre>';

test('shows what a suggestion replaces, and commits it after a second click', async () => {
  let applied = false;
  const review = await openGitlab({
    threads: [gitlabThread({ html: SUGGESTION_HTML })],
    [`GET ${GITLAB_API}/notes`]: () => ({
      body: [{ id: '1a1', suggestions: [{ ...SUGGESTION, appliable: !applied, applied }] }],
    }),
  });
  expect(review.readText('.comment .content')).toBe('Shorter');
  expect(review.readTexts('.suggestion span')).toEqual(['old', 'new']);
  await review.click('.proposal button', 'Apply');
  expect(review.findSent('PUT', '/apply')).toEqual([]);
  applied = true;
  await review.click('.proposal button', 'Commit it?');
  expect(review.findSent('PUT', '/suggestions/5/apply').length).toBe(1);
  expect(review.readText('.applied')).toMatch(/Reload the page/);
  await review.click('.bar button', 'Leave');
  await clickReviewButton();
  expect(review.readText('.applied')).toBe('✓ Applied.');
});

test('edits and deletes only the comments of the user', async () => {
  const other = await openGitlab({ threads: [gitlabThread({})] });
  expect(other.has('.own')).toBe(false);

  const review = await openGitlab({ threads: [gitlabThread({ author: 'me' })] });
  await review.click('.own button', 'Edit');
  expect(readTyped(review)).toBe('Why?');
  await review.type('Why not?');
  await review.click('.composer .primary', 'Save');
  expect(review.findSent('PUT', '/discussions/a1/notes/1a1')[0]?.body).toEqual({
    body: 'Why not?',
  });
  await clickTwice(review, '.own button', ['Delete', 'Delete it?']);
  expect(review.findSent('DELETE', '/discussions/a1/notes/1a1').length).toBe(1);
});

const FAR_PATCH = '@@ -4,2 +4,2 @@\n-old\n+new\n é5\n';
const WHOLE_FILE = 'é1\né2\né3\nnew\né5\n';

test('shows the hidden lines of a file of GitLab', async () => {
  const review = await openGitlab({
    'diffs?per_page=100&page=1': { body: [gitlabFile('src/a b.js', { diff: FAR_PATCH })] },
    'files/src%2Fa%20b.js/raw?ref=head': { body: WHOLE_FILE },
  });
  await review.click('.hidden-lines button', 'Show 3 hidden lines');
  expect(review.readTexts('td.code')).toEqual(['é1', 'é2', 'é3', 'old', 'new', 'é5']);
  expect(review.has('.hidden-lines')).toBe(false);
});

test('shows the hidden lines of a file of GitHub, and says when it cannot', async () => {
  const content = Buffer.from(WHOLE_FILE).toString('base64');
  const file = { filename: 'a.js', status: 'modified', changes: 2, patch: FAR_PATCH };
  let body = { content: '', encoding: 'none' };
  const answers = createGithubAnswers({
    'files?per_page=100&page=1': { body: [file] },
    'contents/a.js?ref=abc': () => ({ body }),
  });
  const review = await openReview(GITHUB_URL, answers);
  await review.click('.hidden-lines button');
  expect(review.readText('.hidden-lines .error')).toMatch(/too large/);
  body = { content, encoding: 'base64' };
  await review.click('.hidden-lines button');
  expect(review.readTexts('td.code')[0]).toBe('é1');
});
