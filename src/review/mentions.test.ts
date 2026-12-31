import { expect, test } from 'vitest';
import { settle, skipDelays } from '../test/browser';
import { createGithubAnswers, createGitlabAnswers, GITHUB_URL, GITLAB_URL } from '../test/hosts';
import { openReview } from '../test/review-page';
import { findMention } from './mentions.svelte';

test.each([
  ['Ask @sa', 'sa'],
  ['@', ''],
  ['(@é', 'é'],
  ['sam@test', null],
  ['@sam ', null],
])('looks for people after "%s": %s', (text, search) => {
  expect(findMention(text)?.search ?? null).toBe(search);
});

const openOnGitlab = () =>
  openReview(
    GITLAB_URL,
    createGitlabAnswers({
      'users?search=': {
        body: [
          { username: 'sam', name: 'Sam', avatar_url: null },
          { username: 'sara', name: 'Sara', avatar_url: null },
        ],
      },
    }),
  );
type Opened = Awaited<ReturnType<typeof openOnGitlab>>;

const PEOPLE = [
  { login: 'sam', name: null, avatarUrl: '' },
  { login: 'sara', name: 'Sara', avatarUrl: '' },
];

function openOnGithub() {
  const { graphql, ...answers } = createGithubAnswers() as Record<string, any>;
  return openReview(
    GITHUB_URL,
    {
      ...answers,
      graphql: ({ query }: { query: string }) =>
        query === 'findPeople'
          ? { body: { data: { repository: { mentionableUsers: { nodes: PEOPLE } } } } }
          : graphql,
    },
    { hasToken: true },
  );
}

async function pressInField({ find }: Opened, key: string) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  find('textarea').dispatchEvent(event);
  await settle();
}

test.each([
  ['GitLab', openOnGitlab],
  ['GitHub', openOnGithub],
])('proposes the people to mention on %s, and writes the chosen one', async (_site, open) => {
  const review = await open();
  await review.click('.number.added .add');
  await review.type('Ask @sa');
  await skipDelays();
  expect(review.readTexts('.people span')).toEqual(['@sam', '@sara']);
  await pressInField(review, 'ArrowDown');
  await pressInField(review, 'Enter');
  expect(review.find<HTMLTextAreaElement>('textarea').value).toBe('Ask @sara ');
  expect(review.has('.people')).toBe(false);
});

test('closes the people with Escape, but not the comment', async () => {
  const review = await openOnGitlab();
  await review.click('.number.added .add');
  await review.type('@');
  await skipDelays();
  await pressInField(review, 'Escape');
  expect(review.has('.people')).toBe(false);
  expect(review.has('textarea')).toBe(true);
});

test('asks each site for the people whose name starts with what is written', async () => {
  const gitlab = await openOnGitlab();
  await gitlab.click('.number.added .add');
  await gitlab.type('@sa');
  await skipDelays();
  expect(gitlab.findSent('GET', 'users?search=sa&per_page=8')).toHaveLength(1);
  const github = await openOnGithub();
  await github.click('.number.added .add');
  await github.type('@sa');
  await skipDelays();
  const asked = github
    .findSent('POST', 'graphql')
    .filter(({ body }) => body.query === 'findPeople');
  expect(asked.map(({ body }) => body.variables)).toEqual([
    { owner: 'team', name: 'shop', search: 'sa', count: 8 },
  ]);
});
