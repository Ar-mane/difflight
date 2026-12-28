import { expect, test, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { settle, skipDelays } from '../test/browser';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_API,
  GITLAB_URL,
  gitlabFile,
  gitlabThread,
} from '../test/hosts';
import { clickReviewButton, openChangePage, openReview } from '../test/review-page';

type Review = Awaited<ReturnType<typeof openReview>>;

const openGitlab = (options?: Parameters<typeof createGitlabAnswers>[0]) =>
  openReview(GITLAB_URL, createGitlabAnswers(options));
const openGithub = (options?: Parameters<typeof openReview>[2]) =>
  openReview(GITHUB_URL, createGithubAnswers(), options);
const readCurrentFile = ({ readText }: Review) => readText('.file-header h2');

test('shows the first file to read, from GitLab', async () => {
  const review = await openGitlab();
  expect(review.readText('.bar h1 strong')).toBe('Add taxes');
  expect(readCurrentFile(review)).toBe('src/cart.js');
  expect(review.readTexts('td.code')).toEqual([
    'const tax = 1;',
    'return request(items);',
    'return Request(items, tax);',
    '// end',
  ]);
  expect(review.readTexts('mark.hljs-title, .code mark')).toEqual(['request', 'Request', ', tax']);
});

test('shows the same screen for GitHub', async () => {
  const review = await openGithub();
  expect(review.readText('.reference')).toBe('#7');
  expect(readCurrentFile(review)).toBe('src/cart.js');
  expect(review.readTexts('td.code').length).toBe(4);
  expect(review.readText('.read-only')).toBe('Read only');
  expect(review.findAll('.add, .decision button').length).toBe(0);
});

test('groups the replies of GitHub, and puts old comments first', async () => {
  const { findAll } = await openGithub();
  expect(
    findAll('.thread').map((thread) => [
      thread.querySelectorAll('.comment').length,
      thread.closest('tr') !== null,
    ]),
  ).toEqual([
    [1, false],
    [2, true],
  ]);
});

test('marks the threads that GitHub says are resolved', async () => {
  const { findAll } = await openGithub({ hasToken: true });
  expect(findAll('.thread').map(({ classList }) => classList.contains('resolved'))).toEqual([
    false,
    true,
  ]);
});

test('says how to read a private repository', async () => {
  const { readText } = await openReview(GITHUB_URL, { 'pulls/7': { status: 404 } });
  expect(readText('.message')).toMatch(/private.*token/);
});

test('explains a file without text', async () => {
  const review = await openGithub();
  await review.click('.open', 'huge.js');
  expect(review.readText('.note')).toMatch(/too large/);
  await review.click('.open', 'logo.png');
  expect(review.readText('.note')).toMatch(/No text changed/);
});

test('moves with the keys, and remembers what was reviewed', async () => {
  const review = await openGitlab();
  await review.press('x');
  expect(readCurrentFile(review)).toBe('src/new.js');
  expect(review.readText('.progress')).toMatch(/1 of 3 reviewed/);
  await review.press('b');
  expect(readCurrentFile(review)).toBe('src/cart.js');
  await review.press('n');
  expect(readCurrentFile(review)).toBe('src/new.js');
  await review.press('b');
  expect(review.readText('.finish')).toMatch(/Undo/);
  await review.click('.bar button', 'Leave');
  await clickReviewButton();
  expect(review.readText('.progress')).toMatch(/1 of 3 reviewed/);
});

test('leaves the page as it was', async () => {
  const review = await openGitlab();
  expect(document.body.inert).toBe(true);
  await review.click('.bar button', 'Leave');
  expect(document.querySelector('difflight-review')).toBe(null);
  expect(document.body.inert).toBe(false);
  expect(document.documentElement.style.overflow).toBe('');
});

test('closes when the site moves to another page', async () => {
  await openGitlab();
  window.history.pushState({}, '', '/team/shop');
  document.body.append(document.createElement('p'));
  await settle();
  await skipDelays();
  expect(document.querySelector('difflight-review')).toBe(null);
});

test('keeps the keys away from the page behind, but not what is typed', async () => {
  const review = await openGitlab();
  const received: string[] = [];
  document.addEventListener('keydown', ({ key }) => received.push(key));
  await review.press('t');
  await review.click('.add');
  const event = new KeyboardEvent('keydown', {
    key: 'n',
    bubbles: true,
    composed: true,
    cancelable: true,
  });
  review.find('textarea').dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
  expect(readCurrentFile(review)).toBe('src/cart.js');
  expect(received).toEqual([]);
});

test('puts the lines side by side', async () => {
  const review = await openGitlab();
  await review.click('.bar button', 'Split');
  expect(
    review
      .findAll<HTMLTableRowElement>('tbody tr')
      .map((row) => [...row.cells].map((cell) => cell.textContent)),
  ).toEqual([
    ['1+', 'const tax = 1;', '1+', 'const tax = 1;'],
    ['2+', 'return request(items);', '2+', 'return Request(items, tax);'],
    ['3+', '// end', '3+', '// end'],
  ]);
});

test('comments on added, removed and unchanged lines', async () => {
  const review = await openGitlab();
  const comment = async (kind: string) => {
    await review.click(`.number.${kind} .add`);
    await review.type('Why?');
    await review.click('.composer .primary');
  };
  await comment('added');
  await comment('removed');
  await comment('same');
  const places = review
    .findSent('POST', '/discussions')
    .map(({ body }) => [
      body.body,
      body.position.old_line,
      body.position.new_line,
      body.position.head_sha,
    ]);
  expect(places).toEqual([
    ['Why?', undefined, 2, 'head'],
    ['Why?', 2, undefined, 'head'],
    ['Why?', 1, 1, 'head'],
  ]);
  expect(review.has('.composer')).toBe(false);
});

test('keeps a comment that was not sent, even in another file', async () => {
  const review = await openGitlab({
    [`POST ${GITLAB_API}/discussions`]: {
      status: 400,
      body: { message: { note: ['is too long'] } },
    },
  });
  await review.click('.add');
  await review.type('Long comment');
  await review.click('.composer .primary');
  expect(review.readText('.composer .error')).toMatch(/note is too long/);
  await review.press('n');
  expect(review.has('textarea')).toBe(false);
  await review.press('b');
  expect(review.find<HTMLTextAreaElement>('textarea').value).toBe('Long comment');
});

test('replies to a thread and resolves it', async () => {
  const review = await openGitlab({ threads: [gitlabThread({})] });
  expect(review.readText('.threads')).toBe('1');
  await review.click('.thread button', 'Reply');
  await review.type('Because');
  await review.click('.composer .primary');
  expect(review.findSent('POST', '/discussions/a1/notes')[0]?.body.body).toBe('Because');
  await review.click('.thread button', 'Resolve');
  expect(review.findSent('PUT', '/discussions/a1')[0]?.body).toEqual({ resolved: true });
});

test('counts only the open threads', async () => {
  const threads = [
    gitlabThread({ id: 'a1', html: 'first' }),
    gitlabThread({ id: 'b2', resolved: true, line: 1 }),
    gitlabThread({ id: 'c3', head: 'older', html: 'old' }),
  ];
  const review = await openGitlab({ threads });
  expect(review.readText('.threads')).toBe('2');
  expect(review.readText('.thread .range')).toBe('On an older version');
});

test('follows the colours of the profile', async () => {
  const review = await openGitlab();
  await fakeBrowser.storage.sync.set({ 'profile:Default': { addedBg: '#123456', zoom: 120 } });
  await settle();
  const { style } = review.find('.screen');
  expect(style.getPropertyValue('--added-word')).toBe('#123456');
  expect(style.getPropertyValue('--zoom')).toBe('1.2');
});

test('has no button when the profile hides it, or outside a change', async () => {
  await openChangePage(GITLAB_URL, createGitlabAnswers(), {
    stored: { 'profile:Default': { reviewButton: false } },
  });
  expect(document.querySelector('#difflight-review-button')).toBe(null);
  await openChangePage('https://gitlab.test/team/shop', {});
  expect(document.querySelector('#difflight-review-button')).toBe(null);
});

test('asks to read again a file that changed since', async () => {
  let diff = '@@ -1 +1 @@\n-one\n+two\n';
  const review = await openGitlab({
    'diffs?per_page=100&page=1': () => ({ body: [gitlabFile('cart.js', { diff })] }),
  });
  await review.click('.finish');
  expect(review.readText('.progress')).toMatch(/1 of 1 reviewed/);
  await review.click('.bar button', 'Leave');
  diff = '@@ -1 +1 @@\n-one\n+three\n';
  await clickReviewButton();
  expect(review.readText('.progress')).toMatch(/0 of 1 reviewed/);
});

test('says when a long file is cut, and shows the rest on demand', async () => {
  vi.doMock('./diff-rows', async (importReal) => ({
    ...(await importReal<object>()),
    MAX_DRAWN_LINES: 3,
  }));
  const review = await openGitlab();
  vi.doUnmock('./diff-rows');
  expect(review.findAll('td.code').length).toBe(3);
  await review.click('.show-all', 'Show all 4 lines');
  expect(review.findAll('td.code').length).toBe(4);
});

test('shows the files with or without their folders, in the same order, and remembers it', async () => {
  const review = await openGitlab();
  expect(review.readTexts('.folder strong')).toEqual(['src', 'Quick look']);
  const names = review.readTexts('.open strong');
  await review.click('.find [aria-label="Files only"]');
  expect(review.readTexts('.folder strong')).toEqual(['Quick look']);
  expect(review.readTexts('.open strong')).toEqual(names);
  expect(review.readText('.open .where')).toBe('src');
  await review.click('.bar button', 'Leave');
  await clickReviewButton();
  expect(review.has('.open .where')).toBe(true);
});
