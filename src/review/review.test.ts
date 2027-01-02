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
  expect(review.readText('.switch b')).toBe('#7');
  expect(readCurrentFile(review)).toBe('src/cart.js');
  expect(review.readTexts('td.code').length).toBe(4);
  expect(review.readText('.read-only')).toBe('Read only');
  expect(review.has('.add')).toBe(false);
  expect(review.findAll('.decision button:disabled').length).toBe(2);
});

test('says who asks for the review', async () => {
  const readAuthor = ({ find, readText }: Review) => [
    readText('.asker'),
    find<HTMLImageElement>('.switch img').src,
  ];
  expect(readAuthor(await openGitlab())).toEqual([
    'Sam Lee',
    'https://gitlab.test/uploads/sam.png',
  ]);
  expect(readAuthor(await openGithub())).toEqual(['sam', 'https://github.com/sam.png']);
});

test('links the branches and their last commits, also from a fork', async () => {
  const readLinks = ({ findAll }: Review) =>
    findAll<HTMLAnchorElement>('.branch a').map((link) => link.href);
  expect(readLinks(await openGitlab())).toEqual([
    'https://gitlab.test/sam/shop/-/tree/taxes',
    'https://gitlab.test/team/shop/-/commit/head',
    'https://gitlab.test/team/shop/-/tree/main',
    'https://gitlab.test/team/shop/-/commit/base',
  ]);
  expect(readLinks(await openGithub())).toEqual([
    '',
    'https://github.com/team/shop/commit/abc',
    'https://github.com/team/shop/tree/main',
    'https://github.com/team/shop/commit/target',
  ]);
});

test('groups the replies of GitHub, and first shows comments that are not on a line', async () => {
  const { findAll } = await openGithub();
  expect(
    findAll('.thread').map((thread) => [
      thread.querySelectorAll('.comment').length,
      thread.closest('tr') !== null,
      thread.querySelector('.range')?.textContent,
    ]),
  ).toEqual([
    [1, false, 'This code has changed since. It was:'],
    [1, false, 'On the whole file'],
    [2, true, undefined],
  ]);
});

test('marks the threads that GitHub says are resolved', async () => {
  const { findAll } = await openGithub({ hasToken: true });
  expect(findAll('.thread').map(({ classList }) => classList.contains('resolved'))).toEqual([
    false,
    false,
    true,
  ]);
});

test('says how to read a private repository', async () => {
  const { readText } = await openReview(GITHUB_URL, { 'pulls/7': { status: 404 } });
  expect(readText('.message')).toMatch(/private.*token/);
});

test('says which files are new, deleted or renamed', async () => {
  const { findAll } = await openGitlab({
    'GET ': {
      body: [
        gitlabFile('changed.js'),
        gitlabFile('new.js', { new_file: true }),
        gitlabFile('old.js', { deleted_file: true }),
        gitlabFile('moved.js', { renamed_file: true }),
      ],
    },
  });
  const statuses = findAll('.row:not(.folder)').map((row) => [
    row.querySelector('strong')?.textContent,
    row.querySelector('.status')?.getAttribute('aria-label'),
  ]);
  expect(statuses).toEqual([
    ['changed.js', 'Modified file'],
    ['new.js', 'New file'],
    ['old.js', 'Deleted file'],
    ['moved.js', 'Renamed file'],
  ]);
});

test('shows what changed in the name of a renamed file', async () => {
  const { findAll, readText } = await openGitlab({
    'GET ': {
      body: [gitlabFile('src/new-cart.js', { old_path: 'src/old-cart.js', renamed_file: true })],
    },
  });
  expect(readText('.file-header h2')).toMatch(/src\/\s*old-cart\.js\s*→\s*new-cart\.js/);
  expect(findAll('.file-header mark').map((mark) => mark.textContent)).toEqual(['old', 'new']);
});

test('explains a file without text', async () => {
  const review = await openGithub();
  await review.click('.open', 'huge.js');
  expect(review.readText('.note')).toMatch(/too large/);
  await review.click('.open', 'logo.woff');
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
  expect(review.readText('.finish')).toBe('Reviewed');
  await review.click('.leave');
  await clickReviewButton();
  expect(review.readText('.progress')).toMatch(/1 of 3 reviewed/);
});

test('leaves the page as it was', async () => {
  const review = await openGitlab();
  expect(document.body.inert).toBe(true);
  await review.click('.leave');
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
  expect(review.readText('.thread .range')).toBe('This code has changed since. It was:');
});

test('follows the colours of the settings', async () => {
  const review = await openGitlab();
  await fakeBrowser.storage.sync.set({ settings: { addedBg: '#123456', zoom: 120 } });
  await settle();
  const { style } = review.find('.screen');
  expect(style.getPropertyValue('--added-word')).toBe('#123456');
  expect(style.getPropertyValue('--zoom')).toBe('1.2');
});

test('has no button when the settings hide it, or outside a change', async () => {
  await openChangePage(GITLAB_URL, createGitlabAnswers(), {
    stored: { settings: { reviewButton: false } },
  });
  expect(document.querySelector('#difflight-review-button')).toBe(null);
  await openChangePage('https://gitlab.test/team/shop', {});
  expect(document.querySelector('#difflight-review-button')).toBe(null);
});

test('copies the path of the open file', async () => {
  const writeText = vi.fn();
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const review = await openGitlab();
  await review.click('.file-header .copy');
  vi.unstubAllGlobals();
  expect(writeText).toHaveBeenCalledWith('src/cart.js');
  expect(review.find('.file-header .copy').title).toBe('Copied');
});

test('keeps the files in their place, and marks a folder where all is reviewed', async () => {
  const review = await openGitlab({
    'GET ': {
      body: ['a/one.js', 'a/two.js', 'b.js'].map((path) =>
        gitlabFile(path, { diff: `@@ -1 +1 @@\n-old\n+${path}\n` }),
      ),
    },
  });
  const readNames = () => review.readTexts('.row strong');
  const names = readNames();
  await review.press('n');
  await review.press('x');
  expect(readNames()).toEqual(names);
  expect(review.has('.folder.reviewed')).toBe(false);
  await review.press('b');
  await review.press('b');
  await review.press('x');
  expect(readNames()).toEqual(names);
  expect(review.has('.folder.reviewed')).toBe(true);
});

test('goes to a comment of another file from its face', async () => {
  const review = await openGithub();
  await review.press('n');
  expect(readCurrentFile(review)).not.toBe('src/cart.js');
  await review.click('.rail button', 'cart.js, line 2');
  expect(readCurrentFile(review)).toBe('src/cart.js');
  expect(review.findAll('.thread.current').length).toBe(1);
  expect(review.has('.rail [aria-current=true]')).toBe(true);
});

test('shows the code that a comment was about, once it is gone', async () => {
  const older = gitlabThread({ line: 3, head: 'older' });
  const gitlab = await openGitlab({
    threads: [older],
    'files/src%2Fcart.js/raw?ref=older': { body: 'one\ntwo\nthree\nfour' },
  });
  expect(gitlab.readTexts('.old-code span')).toEqual(['one', 'two', 'three']);
  const github = await openGithub();
  expect(github.readTexts('.old-code span')).toEqual(['const old = 1;']);
});

test('asks to read again a file that changed since', async () => {
  let diff = '@@ -1 +1 @@\n-one\n+two\n';
  const review = await openGitlab({
    'diffs?per_page=100&page=1': () => ({ body: [gitlabFile('cart.js', { diff })] }),
  });
  await review.click('.finish');
  expect(review.readText('.progress')).toMatch(/1 of 1 reviewed/);
  await review.click('.leave');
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
  await review.click('.leave');
  await clickReviewButton();
  expect(review.has('.open .where')).toBe(true);
});
