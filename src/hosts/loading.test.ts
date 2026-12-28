import { expect, test } from 'vitest';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_API,
  GITLAB_URL,
  gitlabFile,
  gitlabThread,
} from '../test/hosts';
import { openReview } from '../test/review-page';

test('reads every page of files from GitLab', async () => {
  const answers = createGitlabAnswers({
    'diffs?per_page=100&page=1': { body: [gitlabFile('first.js')], nextPage: '2' },
    'diffs?per_page=100&page=2': { body: [gitlabFile('last.js')] },
  });
  const review = await openReview(GITLAB_URL, answers);
  expect(review.readText('.progress')).toMatch(/of 2 reviewed/);
});

test('reads every page of files from GitHub', async () => {
  const file = { status: 'modified', changes: 0 };
  const answers = createGithubAnswers({
    'files?per_page=100&page=1': { body: [{ ...file, filename: 'first.js' }], nextPage: '2' },
    'files?per_page=100&page=2': { body: [{ ...file, filename: 'last.js' }] },
  });
  const review = await openReview(GITHUB_URL, answers);
  expect(review.readTexts('.open strong')).toEqual(expect.arrayContaining(['first.js', 'last.js']));
});

test('reads every page of threads from GitLab', async () => {
  const threads = Array.from({ length: 51 }, (_, index) => gitlabThread({ id: `a${index}` }));
  const review = await openReview(GITLAB_URL, createGitlabAnswers({ threads }));
  expect(review.readText('.threads')).toBe('51');
});

test('shows the threads of GitLab to someone who is not signed in', async () => {
  const answers = createGitlabAnswers({
    [`GET ${GITLAB_API}/notes`]: { status: 401 },
    threads: [gitlabThread({})],
  });
  const review = await openReview(GITLAB_URL, answers);
  expect(review.readText('.thread .content')).toBe('Why?');
});

test('hides a thread where only the automatic notes of GitLab are left', async () => {
  const threads = [gitlabThread({ system: true })];
  const review = await openReview(GITLAB_URL, createGitlabAnswers({ threads }));
  expect(review.has('.thread')).toBe(false);
});

test('says when GitLab does not send a file, instead of showing it unchanged', async () => {
  const answers = createGitlabAnswers({
    'diffs?per_page=100&page=1': { body: [gitlabFile('huge.js', { diff: '', too_large: true })] },
  });
  const review = await openReview(GITLAB_URL, answers);
  expect(review.readText('.note')).toMatch(/too large/);
});

test('comments on a renamed file with both of its names', async () => {
  const renamed = gitlabFile('new.js', { old_path: 'old.js', renamed_file: true });
  const answers = createGitlabAnswers({ 'diffs?per_page=100&page=1': { body: [renamed] } });
  const review = await openReview(GITLAB_URL, answers);
  await review.click('.number.added .add');
  await review.type('Why?');
  await review.click('.composer .primary');
  expect(review.findSent('POST', '/discussions')[0]?.body.position).toMatchObject({
    old_path: 'old.js',
    new_path: 'new.js',
  });
});
