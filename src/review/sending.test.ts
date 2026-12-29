import { expect, test, vi } from 'vitest';
import type { Thread } from '../hosts/types';
import { settle } from '../test/browser';
import {
  createGitlabAnswers,
  GITLAB_API,
  GITLAB_URL,
  gitlabFile,
  gitlabThread,
  inMergeRequest,
  type Answer,
} from '../test/hosts';
import { clickReviewButton, openReview } from '../test/review-page';
import { Conversation } from './conversation.svelte';

const listThreads = (nodes: object[], headSha = 'head') =>
  inMergeRequest(
    { diffRefs: { headSha }, discussions: { pageInfo: { hasNextPage: false }, nodes } },
    { currentUser: { username: 'me' } },
  );

const openGitlab = (options: Record<string, unknown> = {}) =>
  openReview(GITLAB_URL, createGitlabAnswers(options));
type Review = Awaited<ReturnType<typeof openGitlab>>;

const SENT: Answer = { body: { notes: [{ id: '1a1' }] } };

async function comment(review: Review, text = 'Why?') {
  await review.click('.number.added .add');
  await review.type(text);
  await review.click('.composer .primary');
}

async function waitSeconds(seconds: number) {
  for (let second = 0; second < seconds; second++) {
    vi.advanceTimersByTime(1000);
    await settle();
  }
}

test('asks again when GitLab answers with what it knew before', async () => {
  let reads = 0;
  const review = await openGitlab({
    [`POST ${GITLAB_API}/discussions`]: SENT,
    'discussions(first': () => listThreads(reads++ < 2 ? [] : [gitlabThread({})]),
  });
  await comment(review);
  expect(review.has('.thread:not(.new)')).toBe(false);
  await waitSeconds(1);
  expect(review.readText('.thread .content')).toBe('Why?');
  expect(review.has('.composer, .notice')).toBe(false);
});

test('never offers to send again what was sent, even if it cannot be read back', async () => {
  let isBroken = false;
  const review = await openGitlab({
    [`POST ${GITLAB_API}/discussions`]: () => {
      isBroken = true;
      return SENT;
    },
    'discussions(first': () => (isBroken ? { status: 500 } : listThreads([])),
  });
  await comment(review);
  await waitSeconds(5);
  expect(review.has('.composer')).toBe(false);
  expect(review.readText('.notice')).toMatch(/Sent, but the site does not show it yet/);
  isBroken = false;
  await review.click('.notice button', 'Refresh');
  expect(review.has('.notice')).toBe(false);
  await review.click('.leave');
  await clickReviewButton();
  expect(review.has('.composer, .draft')).toBe(false);
});

test('sends once, even when the user moves to another file and comes back', async () => {
  const review = await openGitlab({
    [`POST ${GITLAB_API}/discussions`]: SENT,
    'discussions(first': () => listThreads([]),
  });
  await comment(review);
  await review.press('n');
  await review.press('b');
  expect(review.find<HTMLButtonElement>('.composer .primary').disabled).toBe(true);
  const send = new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true });
  review.find('.composer textarea').dispatchEvent(send);
  await settle();
  expect(review.findSent('POST', '/discussions')).toHaveLength(1);
});

test('keeps the newest threads when answers arrive in the wrong order', async () => {
  const answers: ((threads: Thread[]) => void)[] = [];
  const conversation = new Conversation(
    () =>
      new Promise((resolve) => answers.push((threads) => resolve({ threads, headSha: 'head' }))),
  );
  const older = conversation.refresh();
  const newer = conversation.refresh();
  await settle();
  answers[1]?.([{ id: 'new', comments: [{ id: '1' }] } as Thread]);
  await newer;
  answers[0]?.([]);
  await older;
  expect(conversation.threads).toHaveLength(1);
});

test.each([
  [{ status: 401 }, /signed you out/],
  [{ status: 502, body: '<html>' }, /has a problem \(error 502\)/],
  [{ body: '<html>Sign in</html>' }, /a page instead of data/],
])('explains why a comment is not sent, and keeps it (%#)', async (answer, reason) => {
  const review = await openGitlab({ [`POST ${GITLAB_API}/discussions`]: answer });
  await comment(review, 'Long comment');
  expect(review.readText('.composer .error')).toMatch(reason);
  expect(review.find<HTMLTextAreaElement>('textarea').value).toBe('Long comment');
});

test('loads again after a failure', async () => {
  let isBroken = true;
  const answers = createGitlabAnswers();
  const sourceBranch = answers.sourceBranch as Answer;
  const review = await openReview(GITLAB_URL, {
    ...answers,
    'GET ': () => (isBroken ? { status: 503 } : { body: [gitlabFile('a.js')] }),
    sourceBranch,
  });
  expect(review.readText('.message .error')).toMatch(/error 503/);
  isBroken = false;
  await review.click('.message button', 'Try again');
  expect(review.has('.hunk')).toBe(true);
});

test('explains a merge request that the user cannot open', async () => {
  const review = await openGitlab({ sourceBranch: { body: { data: { project: null } } } });
  expect(review.readText('.message .error')).toMatch(/you cannot open it/);
});

test('offers the new commits, and stays on the same file', async () => {
  let headSha = 'head';
  let diff = '@@ -1 +1 @@\n-one\n+two\n';
  const review = await openGitlab({
    [`POST ${GITLAB_API}/discussions`]: { body: {} },
    'discussions(first': () => listThreads([], headSha),
    sourceBranch: () =>
      inMergeRequest({
        sourceBranch: 'taxes',
        targetBranch: 'main',
        diffRefs: { headSha, baseSha: 'base' },
        userPermissions: { createNote: true },
      }),
    'diffs?per_page=100&page=1': () => ({
      body: [gitlabFile('a.js'), gitlabFile('b.js', { diff })],
    }),
  });
  await review.press('n');
  expect(review.has('.notice')).toBe(false);
  headSha = 'newer';
  diff = '@@ -1 +1 @@\n-one\n+three\n';
  await comment(review);
  expect(review.readText('.notice')).toMatch(/There are new commits/);
  await review.click('.notice button', 'Refresh');
  expect(review.readText('.file-header h2')).toBe('b.js');
  expect(review.readText('td.code.added')).toBe('three');
  expect(review.has('.notice')).toBe(false);
});

test('keeps the open threads of a file that left the change', async () => {
  const review = await openGitlab({
    threads: [gitlabThread({})],
    'diffs?per_page=100&page=1': { body: [gitlabFile('other.js')] },
  });
  await review.click('.open', 'cart.js');
  expect(review.readText('.note')).toMatch(/not in the change any more/);
  expect(review.readText('.thread .content')).toBe('Why?');
});

test('opens even when the storage of the site is broken or full', async () => {
  const review = await openGitlab();
  await review.click('.leave');
  localStorage.setItem('difflight-drafts', '{broken');
  localStorage.setItem('difflight-reviewed-files', '{"not": "a list"}');
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceededError');
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  document.querySelector<HTMLElement>('#difflight-review-button')?.click();
  await settle();
  await review.press('x');
  expect(review.readText('.progress')).toMatch(/1 of 3 reviewed/);
  vi.restoreAllMocks();
});

test('shows a reaction before GitLab answers, and takes it back when it refuses', async () => {
  let refuse = () => {};
  const review = await openGitlab({ threads: [gitlabThread({})] });
  const answer = globalThis.fetch;
  vi.stubGlobal('fetch', async (address: string, options: RequestInit) => {
    if (!String(options.body).includes('awardEmojiToggle')) {
      return answer(address, options);
    }
    return new Promise((_resolve, reject) => (refuse = () => reject(new TypeError('Failed'))));
  });
  await review.click('.picker button', '👍');
  await review.click('.picker button', '👍');
  expect(review.find('.reactions button').title).toBe('You');
  expect(review.findAll('.reactions button')).toHaveLength(1);
  refuse();
  await settle();
  expect(review.has('.reactions')).toBe(false);
  expect(review.readText('.comment .error')).toMatch(/cannot be reached/);
});
