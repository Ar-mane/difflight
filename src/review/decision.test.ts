import { expect, test } from 'vitest';
import { settle } from '../test/browser';
import { createGitlabAnswers, GITLAB_API, GITLAB_URL } from '../test/hosts';
import { openReview } from '../test/review-page';

const openGitlab = (options?: Parameters<typeof createGitlabAnswers>[0]) =>
  openReview(GITLAB_URL, createGitlabAnswers(options));

async function clickApprovalTwice({ find }: Awaited<ReturnType<typeof openGitlab>>) {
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

test('requests changes, after a second click', async () => {
  const review = await openGitlab();
  const findRequests = () =>
    review
      .findSent('POST', '/api/graphql')
      .filter(({ body }) => body.query.includes('mergeRequestRequestChanges'));
  await review.click('.decision button', 'Request changes');
  expect(findRequests()).toEqual([]);
  await review.click('.decision button', 'Confirm');
  expect(findRequests()[0]?.body.variables).toEqual({ project: 'team/shop', iid: '7' });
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
