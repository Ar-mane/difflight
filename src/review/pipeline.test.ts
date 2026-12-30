import { expect, test, vi } from 'vitest';
import { settle } from '../test/browser';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_URL,
  inMergeRequest,
} from '../test/hosts';
import { openReview } from '../test/review-page';

const gitlabPipeline = (status: string) =>
  inMergeRequest({
    headPipeline: { status, path: '/team/shop/-/pipelines/9', detailedStatus: { label: 'ok' } },
  });

const githubRun = (workflow: number, status: string, conclusion: string | null = null) => ({
  workflow_id: workflow,
  name: `Workflow ${workflow}`,
  status,
  conclusion,
  html_url: `https://github.com/team/shop/actions/runs/${workflow}`,
});

test('follows the last pipeline of GitLab until its end', async () => {
  let status = 'RUNNING';
  const review = await openReview(
    GITLAB_URL,
    createGitlabAnswers({ headPipeline: () => gitlabPipeline(status) }),
  );
  expect(review.readText('.pipeline')).toBe('Running');
  expect(review.find<HTMLAnchorElement>('.pipeline').href).toBe(
    'https://gitlab.test/team/shop/-/pipelines/9',
  );
  status = 'FAILED';
  vi.advanceTimersByTime(30_000);
  await settle();
  expect(review.readText('.pipeline')).toBe('Failed');
});

test('shows the workflow of GitHub that needs a look first, in its last run', async () => {
  const runs = [
    githubRun(1, 'completed', 'success'),
    githubRun(2, 'completed', 'failure'),
    githubRun(1, 'completed', 'failure'),
  ];
  const answers = createGithubAnswers({
    'actions/runs?head_sha=abc': { body: { workflow_runs: runs } },
  });
  const review = await openReview(GITHUB_URL, answers);
  expect(review.readText('.pipeline')).toBe('Failed');
  expect(review.find('.pipeline').title).toBe('Workflow 2: failure. Open it');
});

test('shows no pipeline when there is none', async () => {
  const gitlab = await openReview(GITLAB_URL, createGitlabAnswers());
  expect(gitlab.has('.pipeline')).toBe(false);
  const github = await openReview(GITHUB_URL, createGithubAnswers());
  expect(github.has('.pipeline')).toBe(false);
});
