import { expect, test } from 'vitest';
import { settle } from '../test/browser';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  githubDecision,
  GITLAB_API,
  GITLAB_URL,
} from '../test/hosts';
import { openReview } from '../test/review-page';

const openGitlab = (options?: Parameters<typeof createGitlabAnswers>[0]) =>
  openReview(GITLAB_URL, createGitlabAnswers(options));

const openGithub = (pullRequest?: object, viewerPermission?: string, hasToken = true) =>
  openReview(
    GITHUB_URL,
    createGithubAnswers({ readDecision: githubDecision(pullRequest, viewerPermission) }),
    { hasToken },
  );

const myReview = (state: string) => ({
  latestOpinionatedReviews: { nodes: [{ databaseId: 5, state, viewerDidAuthor: true }] },
});

const APPROVE = '.decision button:nth-of-type(2)';
const REVIEWS = 'repos/team/shop/pulls/7/reviews';

async function clickApprovalTwice({ find }: Awaited<ReturnType<typeof openReview>>) {
  const button = find<HTMLButtonElement>('.decision button:nth-of-type(2)');
  button.click();
  await settle();
  button.click();
  await settle();
}
test('approves the version on screen, after a second click', async () => {
  const review = await openGitlab();
  const approveButton = review.find<HTMLButtonElement>('.decision button:nth-of-type(2)');
  await review.click('.decision button', 'Approve');
  expect(approveButton.textContent?.trim()).toBe('Confirm approval?');
  expect(review.findSent('POST', '/approve').length).toBe(0);
  approveButton.click();
  await settle();
  expect(review.findSent('POST', '/approve')[0]?.body).toEqual({ sha: 'head' });
});

test('brings out the answer once every file is reviewed', async () => {
  const review = await openGitlab();
  expect(review.has('.decision.is-ready')).toBe(false);
  await review.press('x');
  expect(review.has('.decision.is-ready')).toBe(false);
  await review.press('x');
  await review.press('x');
  expect(review.readText('.progress')).toMatch(/All reviewed/);
  expect(review.has('.decision.is-ready')).toBe(true);
});

test('explains why changes cannot be requested', async () => {
  const review = await openGitlab({ me: 'sam' });
  const button = review.find<HTMLButtonElement>('.decision button:nth-of-type(1)');
  expect(button.disabled).toBe(true);
  expect(button.title).toMatch(/your own merge request/);
  const merged = await openGitlab({ state: 'merged' });
  expect(merged.find('.decision button:nth-of-type(2)').title).toMatch(/is merged/);
});

test('requests changes, with what has to change', async () => {
  const review = await openGitlab();
  const findRequests = () =>
    review
      .findSent('POST', '/api/graphql')
      .filter(({ body }) => body.query.includes('mergeRequestRequestChanges'));
  await review.click('.decision button', 'Request changes');
  expect(findRequests()).toEqual([]);
  expect(review.find<HTMLButtonElement>('.request-changes .primary').disabled).toBe(true);
  await review.type('Please add a test');
  await review.click('.request-changes .primary');
  expect(findRequests()[0]?.body.variables).toEqual({ project: 'team/shop', iid: '7' });
  expect(review.findSent('POST', '/notes')[0]?.body).toEqual({ body: 'Please add a test' });
  expect(review.has('.request-changes')).toBe(false);
});

test('removes an approval instead of approving again', async () => {
  const review = await openGitlab({ approvers: [{ username: 'me' }] });
  await clickApprovalTwice(review);
  expect(review.findSent('POST', '/unapprove').length).toBe(1);
  expect(review.findSent('POST', '/approve').length).toBe(0);
});

test('says to reload when commits arrived during the review', async () => {
  const review = await openGitlab({ [`POST ${GITLAB_API}/approve`]: { status: 409 } });
  await clickApprovalTwice(review);
  expect(review.readText('.decision span')).toMatch(/New commits arrived/);
});

test('approves the same way on GitHub', async () => {
  const review = await openGithub();
  await clickApprovalTwice(review);
  expect(review.findSent('POST', REVIEWS)[0]?.body).toEqual({ event: 'APPROVE', commit_id: 'abc' });
});

test('requests changes the same way on GitHub', async () => {
  const review = await openGithub();
  await review.click('.decision button', 'Request changes');
  expect(review.findSent('POST', REVIEWS)).toEqual([]);
  await review.type('Please add a test');
  await review.click('.request-changes .primary');
  expect(review.findSent('POST', REVIEWS)[0]?.body).toEqual({
    event: 'REQUEST_CHANGES',
    body: 'Please add a test',
    commit_id: 'abc',
  });
  expect(review.has('.request-changes')).toBe(false);
});

test('keeps the message when GitHub refuses it', async () => {
  const answers = createGithubAnswers({
    [`POST ${REVIEWS}`]: { status: 422, body: { message: 'No' } },
  });
  const review = await openReview(GITHUB_URL, answers, { hasToken: true });
  await review.click('.decision button', 'Request changes');
  await review.type('Please add a test');
  await review.click('.request-changes .primary');
  expect(review.readText('.request-changes .actions .error')).toBe('No');
  expect(review.find<HTMLTextAreaElement>('textarea').value).toBe('Please add a test');
});

test('does not approve commits that arrived during the review on GitHub', async () => {
  const review = await openGithub({ headRefOid: 'newer' });
  await clickApprovalTwice(review);
  expect(review.findSent('POST', REVIEWS)).toEqual([]);
  expect(review.readText('.decision span')).toMatch(/New commits arrived/);
});

test('takes an approval back on GitHub, with the right to write', async () => {
  const review = await openGithub(myReview('APPROVED'), 'WRITE');
  await clickApprovalTwice(review);
  expect(review.findSent('PUT', `${REVIEWS}/5/dismissals`).length).toBe(1);
  const reader = await openGithub(myReview('APPROVED'), 'READ');
  expect(reader.find<HTMLButtonElement>(APPROVE).disabled).toBe(true);
  expect(reader.readText(APPROVE)).toBe('✓ Approved');
});

test('explains on GitHub why there is no answer to give', async () => {
  const mine = await openGithub({ viewerDidAuthor: true });
  expect(mine.find<HTMLButtonElement>(APPROVE).disabled).toBe(true);
  expect(mine.find(APPROVE).title).toMatch(/your own pull request/);
  const merged = await openGithub({ state: 'MERGED' });
  expect(merged.find(APPROVE).title).toMatch(/is merged/);
  const reader = await openGithub({}, 'READ', false);
  expect(reader.find(APPROVE).title).toMatch(/add a GitHub token/);
  const answered = await openGithub(myReview('CHANGES_REQUESTED'));
  expect(answered.readText('.decision button')).toBe('✓ Changes requested');
});
