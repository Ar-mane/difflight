import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_API,
  GITLAB_URL,
  gitlabThread,
} from './helpers/hosts.js';
import { openChangePage, openReview, settleAll } from './helpers/review-page.js';

const openGitlab = (options, browser) =>
  openReview(GITLAB_URL, createGitlabAnswers(options), browser);
const openGithub = (options) => openReview(GITHUB_URL, createGithubAnswers(options));
const readCurrentFile = ({ find }) => find('.file-header h2').textContent;
const findSent = ({ requests }, method, end) =>
  requests.filter((request) => request.method === method && request.address.endsWith(end));

test('shows the first file to read, from GitLab', async () => {
  const review = await openGitlab();
  assert.equal(review.find('.bar h1 strong').textContent, 'Add taxes');
  assert.equal(readCurrentFile(review), 'src/cart.js');
  assert.deepEqual(review.readTexts('td.code'), [
    'const tax = 1;',
    'return request(items);',
    'return Request(items, tax);',
    '// end',
  ]);
  assert.deepEqual(review.readTexts('mark.hljs-title, .code mark'), [
    'request',
    'Request',
    ', tax',
  ]);
});

test('shows the same screen for GitHub', async () => {
  const review = await openGithub();
  assert.equal(review.find('.reference').textContent, '#7');
  assert.equal(readCurrentFile(review), 'src/cart.js');
  assert.equal(review.readTexts('td.code').length, 4);
  assert.equal(review.find('.read-only').hidden, false);
  assert.equal(review.findAll('.add, .decision button').length, 0);
});

test('groups the replies of GitHub, and puts old comments first', async () => {
  const { findAll } = await openGithub();
  assert.deepEqual(
    findAll('.thread').map((thread) => [
      thread.querySelectorAll('.comment').length,
      thread.closest('tr') !== null,
    ]),
    [
      [1, false],
      [2, true],
    ],
  );
});

test('folds the threads that GitHub says are resolved', async () => {
  const { findAll } = await openGithub({ hasToken: true });
  assert.deepEqual(
    findAll('.thread').map(({ open }) => open),
    [true, false],
  );
});

test('says how to read a private repository', async () => {
  const { find } = await openReview(GITHUB_URL, { 'pulls/7': { status: 404 } });
  assert.match(find('.message').textContent, /private.*token/);
});

test('explains a file without text', async () => {
  const review = await openGithub();
  await review.click('.open', 'huge.js');
  assert.match(review.find('.note').textContent, /too large/);
  await review.click('.open', 'logo.png');
  assert.match(review.find('.note').textContent, /No text changed/);
});

test('moves with the keys, and remembers what was reviewed', async () => {
  const review = await openGitlab();
  await review.press('v');
  assert.equal(readCurrentFile(review), 'src/new.js');
  assert.match(review.find('.progress').textContent, /1 of 3 reviewed/);
  await review.press('k');
  assert.equal(readCurrentFile(review), 'src/cart.js');
  assert.match(review.find('.finish').textContent, /not reviewed/);
  await review.click('.bar button', 'Leave');
  review.document.querySelector('#difflight-review-button').click();
  await settleAll();
  assert.match(review.find('.progress').textContent, /1 of 3 reviewed/);
});

test('leaves the page as it was', async () => {
  const review = await openGitlab();
  assert.equal(review.document.body.inert, true);
  await review.click('.bar button', 'Leave');
  assert.equal(review.document.querySelector('difflight-review'), null);
  assert.equal(review.document.body.inert, false);
  assert.equal(review.document.documentElement.style.overflow, '');
});

test('closes when the site moves to another page', async () => {
  const review = await openGitlab();
  review.window.history.pushState({}, '', '/team/shop');
  review.document.body.append(review.document.createElement('p'));
  await settleAll();
  assert.equal(review.document.querySelector('difflight-review'), null);
});

test('keeps the keys away from the page behind, but not what is typed', async () => {
  const review = await openGitlab();
  const received = [];
  review.document.addEventListener('keydown', ({ key }) => received.push(key));
  await review.press('t');
  await review.click('.add');
  const event = new review.window.KeyboardEvent('keydown', {
    key: 'j',
    bubbles: true,
    composed: true,
    cancelable: true,
  });
  review.find('textarea').dispatchEvent(event);
  assert.equal(event.defaultPrevented, false);
  assert.equal(readCurrentFile(review), 'src/cart.js');
  assert.deepEqual(received, []);
});

test('puts the lines side by side', async () => {
  const review = await openGitlab();
  await review.press('s');
  assert.deepEqual(
    review.findAll('tbody tr').map((row) => [...row.cells].map((cell) => cell.textContent)),
    [
      ['1+', 'const tax = 1;', '1+', 'const tax = 1;'],
      ['2+', 'return request(items);', '2+', 'return Request(items, tax);'],
      ['3+', '// end', '3+', '// end'],
    ],
  );
});

test('comments on added, removed and unchanged lines', async () => {
  const review = await openGitlab();
  const comment = async (kind) => {
    await review.click(`.number.${kind} .add`);
    await review.type('Why?');
    await review.click('.composer .primary');
  };
  await comment('added');
  await comment('removed');
  await comment('same');
  const places = findSent(review, 'POST', '/discussions').map(({ body }) => [
    body.body,
    body.position.old_line,
    body.position.new_line,
    body.position.head_sha,
  ]);
  assert.deepEqual(places, [
    ['Why?', undefined, 2, 'head'],
    ['Why?', 2, undefined, 'head'],
    ['Why?', 1, 1, 'head'],
  ]);
  assert.equal(review.find('.composer'), null);
});

test('keeps a comment that was not sent, even in another file', async () => {
  const review = await openGitlab({
    [`POST ${GITLAB_API}/discussions`]: { status: 500, body: { message: 'Broken' } },
  });
  await review.click('.add');
  await review.type('Long comment');
  await review.click('.composer .primary');
  assert.match(review.find('.composer .error').textContent, /Not sent: Broken/);
  await review.press('j');
  assert.equal(review.find('textarea'), null);
  await review.press('k');
  assert.equal(review.find('textarea').value, 'Long comment');
});

test('replies to a thread and resolves it', async () => {
  const review = await openGitlab({ threads: [gitlabThread({})] });
  assert.equal(review.find('.threads').textContent, '1');
  await review.click('.thread button', 'Reply');
  await review.type('Because');
  await review.click('.composer .primary');
  assert.equal(findSent(review, 'POST', '/discussions/a1/notes')[0].body.body, 'Because');
  await review.click('.thread button', 'Resolve');
  assert.deepEqual(findSent(review, 'PUT', '/discussions/a1')[0].body, { resolved: true });
});

test('counts only the open threads, and stops at each of them', async () => {
  const threads = [
    gitlabThread({ id: 'a1' }),
    gitlabThread({ id: 'b2', resolved: true, line: 1 }),
    gitlabThread({ id: 'c3', head: 'older' }),
  ];
  const review = await openGitlab({ threads });
  assert.equal(review.find('.threads').textContent, '2');
  assert.match(review.find('.thread summary').textContent, /older version/);
  const stops = [];
  review.window.Element.prototype.scrollIntoView = function scrollIntoView() {
    if (this.dataset.thread) {
      stops.push(this.dataset.thread);
    }
  };
  await review.press('n');
  await review.press('n');
  await review.press('n');
  assert.deepEqual(stops, ['c3', 'a1', 'c3']);
});

test('follows the colours of the profile', async () => {
  const review = await openGitlab();
  review.stored['profile:Default'] = { addedBg: '#123456', zoom: 120 };
  review.chrome.storage.sync.onChanged.emit({});
  await settleAll();
  const { style } = review.find('.screen');
  assert.equal(style.getPropertyValue('--added-word'), '#123456');
  assert.equal(style.getPropertyValue('--zoom'), '1.2');
});

test('has no button when the profile hides it, or outside a change', async () => {
  const hidden = await openChangePage(GITLAB_URL, createGitlabAnswers(), {
    stored: { 'profile:Default': { reviewButton: false } },
  });
  assert.equal(hidden.document.querySelector('#difflight-review-button'), null);
  const elsewhere = await openChangePage('https://gitlab.test/team/shop', {});
  assert.equal(elsewhere.document.querySelector('#difflight-review-button'), null);
});

test('approves the version on screen, after a second click', async () => {
  const review = await openGitlab();
  const approveButton = review.findAll('.decision button')[1];
  approveButton.click();
  assert.equal(approveButton.textContent, 'Confirm approval?');
  assert.equal(findSent(review, 'POST', '/approve').length, 0);
  approveButton.click();
  await settleAll();
  assert.deepEqual(findSent(review, 'POST', '/approve')[0].body, { sha: 'head' });
});

test('explains why changes cannot be requested', async () => {
  const review = await openGitlab({ me: 'sam' });
  const button = review.findAll('.decision button')[0];
  assert.equal(button.disabled, true);
  assert.match(button.title, /your own merge request/);
  const merged = await openGitlab({ state: 'merged' });
  assert.match(merged.findAll('.decision button')[1].title, /is merged/);
});
