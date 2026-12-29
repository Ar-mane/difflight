import { expect, test } from 'vitest';
import { createGithubAnswers, createGitlabAnswers, GITHUB_URL, GITLAB_URL } from '../test/hosts';
import { openReview } from '../test/review-page';

const sam = { name: 'Sam Lee', username: 'sam', avatar_url: null };
const me = { name: 'Me', username: 'me', avatar_url: null };
const request = (iid: number, title: string, options?: object) => ({
  iid,
  title,
  author: sam,
  created_at: '2026-01-01T10:00:00Z',
  source_branch: `branch-${iid}`,
  draft: false,
  ...options,
});

const answers = {
  'merge_requests?state=opened': {
    body: [
      request(7, 'Add taxes', { author: me }),
      request(8, 'Fix the cart'),
      request(9, 'Draw the logo', { draft: true }),
    ],
  },
  '/api/v4/user': { body: me },
  ...createGitlabAnswers(),
};

type Review = Awaited<ReturnType<typeof openReview>>;
const readTitles = ({ readTexts }: Review) => readTexts('.requests strong');

test('lists what is open, and filters it', async () => {
  const review = await openReview(GITLAB_URL, answers);
  expect(review.has('.request-panel.is-open')).toBe(false);
  await review.click('.switch');
  expect(review.readTexts('.request-number')).toEqual(['!7', '!8', '!9']);
  expect(review.readText('.requests [aria-current] strong')).toBe('Add taxes');
  for (const [label, titles] of [
    ['Mine', ['Add taxes']],
    ['All', ['Add taxes', 'Fix the cart', 'Draw the logo']],
  ] as const) {
    await review.click('.filters button', label);
    expect(readTitles(review)).toEqual(titles);
  }
  const field = review.find<HTMLInputElement>('.request-panel input');
  field.value = 'lee logo';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await review.press('Shift');
  expect(readTitles(review)).toEqual(['Draw the logo']);
  await review.click('.request-panel .close');
  expect(review.has('.request-panel.is-open')).toBe(false);
});

test('shows only one person', async () => {
  const review = await openReview(GITLAB_URL, answers);
  await review.click('.switch');
  const list = review.find<HTMLSelectElement>('.filters select');
  list.value = 'sam';
  list.dispatchEvent(new Event('change', { bubbles: true }));
  await review.press('Shift');
  expect(readTitles(review)).toEqual(['Fix the cart', 'Draw the logo']);
  await review.click('.filters button', 'Mine');
  expect(readTitles(review)).toEqual(['Add taxes']);
});

test('finds a number first, however it is written', async () => {
  const review = await openReview(GITLAB_URL, {
    'merge_requests?state=opened': { body: [request(170, 'Newer'), request(17, 'Older')] },
    ...createGitlabAnswers(),
  });
  await review.click('.switch');
  const field = review.find<HTMLInputElement>('.request-panel input');
  for (const text of ['17', '#17', '!17']) {
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await review.press('Shift');
    expect(readTitles(review)).toEqual(['Older', 'Newer']);
  }
});

test('says how many files were reviewed', async () => {
  const review = await openReview(GITLAB_URL, answers);
  await review.click('.finish');
  await review.click('.switch');
  expect(review.readTexts('.mark.done')).toEqual(['✓ 1 reviewed']);
});

test('goes to the chosen one, whose page then opens its review', async () => {
  const review = await openReview(GITLAB_URL, answers);
  await review.click('.switch');
  const link = review.findAll<HTMLAnchorElement>('.requests a')[1];
  expect(link?.href).toBe('https://gitlab.test/team/shop/-/merge_requests/8/diffs');
  link?.click();
  expect(sessionStorage.getItem('difflight-review')).toBe(
    'https://gitlab.test/team/shop/request/8',
  );
});

test.each([
  ['https://gitlab.test/team/shop/-/merge_requests', answers, 3],
  [
    'https://github.com/team/shop/pulls',
    {
      'pulls?state=open': {
        body: [
          {
            number: 7,
            title: 'Add',
            user: null,
            created_at: '2026-01-01T10:00:00Z',
            head: { ref: 'add' },
          },
        ],
      },
    },
    1,
  ],
])('opens the list first on %s', async (url, siteAnswers, count) => {
  const review = await openReview(url, siteAnswers);
  expect(readTitles(review).length).toBe(count);
  await review.click('.request-panel .close');
  expect(review.readText('.message')).toMatch(/Nothing is chosen/);
});

test('says when nothing is open', async () => {
  const review = await openReview('https://github.com/team/shop/pulls', {
    'pulls?state=open': { body: [] },
  });
  expect(review.readText('.requests')).toBe('Nothing is open in this project.');
});

test('says why the list cannot be read', async () => {
  const review = await openReview(GITHUB_URL, {
    'pulls?state=open': { status: 403 },
    ...createGithubAnswers(),
  });
  await review.click('.switch');
  expect(review.readText('.requests .error')).toMatch(/GitHub limits reading/);
});
