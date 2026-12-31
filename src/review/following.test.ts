import { expect, test, vi } from 'vitest';
import { settle } from '../test/browser';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_URL,
  gitlabFile,
  inMergeRequest,
  MERGE_REQUEST,
} from '../test/hosts';
import { openReview } from '../test/review-page';
import { findQuickReason, isInPatterns } from './quick-look';

const openGitlab = (options: Record<string, unknown> = {}, stored = {}) =>
  openReview(GITLAB_URL, createGitlabAnswers(options), { stored });

const listNoThreads = (headSha: string) =>
  inMergeRequest(
    { diffRefs: { headSha }, discussions: { pageInfo: { hasNextPage: false }, nodes: [] } },
    { currentUser: { username: 'me', name: 'Me', avatarUrl: null } },
  );

async function comeBack() {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  await settle();
  vi.restoreAllMocks();
}

/** Opens a merge request of one file, where a new commit can arrive. */
async function openChanging() {
  const now = { headSha: 'head', diff: '@@ -1 +1 @@\n-one\n+two\n' };
  const review = await openGitlab({
    'discussions(first': () => listNoThreads(now.headSha),
    sourceBranch: () =>
      inMergeRequest({
        ...MERGE_REQUEST,
        diffRefs: { ...MERGE_REQUEST.diffRefs, headSha: now.headSha },
      }),
    'diffs?per_page=100&page=1': () => ({ body: [gitlabFile('cart.js', { diff: now.diff })] }),
  });
  const push = async (headSha: string, diff: string) => {
    Object.assign(now, { headSha, diff });
    await comeBack();
    await review.click('.notice button', 'Refresh');
  };
  return { review, now, push };
}

test('keeps a file reviewed when only its line numbers moved', async () => {
  const { review, push } = await openChanging();
  await review.press('x');
  await push('newer', '@@ -5 +5 @@ total()\n-one\n+two\n');
  expect(review.readText('.progress')).toMatch(/1 of 1 reviewed/);
});

test('announces new commits when the user comes back to the page', async () => {
  const { review, now } = await openChanging();
  await comeBack();
  expect(review.has('.notice')).toBe(false);
  now.headSha = 'newer';
  await comeBack();
  expect(review.readText('.notice')).toMatch(/There are new commits/);
});

test('stops asking once the review is closed, or replaced by an update', async () => {
  const review = await openGitlab();
  const countReads = () =>
    review.findSent('POST', '/graphql').filter(({ body }) => body.query.includes('discussions('))
      .length;
  const before = countReads();
  document.querySelector('difflight-review')?.remove();
  await comeBack();
  expect(countReads()).toBe(before);
});

test('keeps asking a site only when it allows many questions', async () => {
  const countReads = async (hasToken: boolean) => {
    const review = await openReview(GITHUB_URL, createGithubAnswers(), { hasToken });
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    vi.advanceTimersByTime(60_000);
    await settle();
    vi.restoreAllMocks();
    return review.findSent('GET', 'pulls/7').length;
  };
  // The first one is for the change itself
  expect(await countReads(false)).toBe(1);
  expect(await countReads(true)).toBe(2);
});

test('moves the files that the user chose to the quick looks', async () => {
  const review = await openGitlab({}, { 'profile:Default': { quickLook: 'new.*' } });
  await review.click('.fold', 'Quick look');
  expect(review.readTexts('.open span')).toContain('your list');
});

test.each([
  ['src/api/types.gen.ts', 'generated'],
  ['src/api/types.ts', null],
])('the quick look at %s: %s', (path, reason) => {
  expect(findQuickReason({ path, hunks: [] } as never)).toBe(reason);
});

test.each([
  ['*.Designer.cs', 'src/Migrations/Init.designer.cs', true],
  ['*.Designer.cs', 'src/Designer.cs.txt', false],
  ['docs/*', 'docs/a/b.md', true],
  ['docs/*', 'src/docs/b.md', false],
  ['a.cs, b.cs', 'src/b.cs', true],
  ['a.cs\n b.cs\n', 'src/b.cs', true],
  ['a*a', 'a', false],
  ['a*b*c', 'axbxc', true],
  ['.*', 'main.ts', false],
  [' , ', 'main.ts', false],
])('the pattern "%s" for %s: %s', (patterns, path, isFound) => {
  const name = path.slice(path.lastIndexOf('/') + 1);
  expect(isInPatterns({ path, name } as never, patterns)).toBe(isFound);
});
