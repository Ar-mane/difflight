import { expect, test, vi } from 'vitest';
import { saveGithubToken } from '../lib/github-token';
import { prepareBrowser } from '../test/browser';
import { requestGithub, type GithubQuestion } from './github-api';
import { parsePatch } from './parse-patch';

test('numbers the lines on both sides', () => {
  const [hunk] = parsePatch('@@ -10,3 +20,3 @@ class Cart {\n same\n-old\n+new\n+more\n');
  expect(hunk?.context).toBe('class Cart {');
  expect(hunk?.lines.map(({ kind, oldLine, newLine }) => [kind, oldLine, newLine])).toEqual([
    ['same', 10, 20],
    ['removed', 11, null],
    ['added', null, 21],
    ['added', null, 22],
  ]);
});

test('keeps lines that look like a header, and drops the end of file notice', () => {
  const hunks = parsePatch(
    '@@ -1 +1 @@\n--- a title\n+@@ -1 +1 @@\r\n\\ No newline at end of file',
  );
  expect(hunks).toHaveLength(1);
  expect(hunks[0]?.lines.map(({ text }) => text)).toEqual(['-- a title', '@@ -1 +1 @@']);
});

const GITHUB = 'https://github.com';

type Fetch = (url: string, options: { headers: Record<string, string> }) => Promise<unknown>;

function fakeGithub() {
  const fetch = vi.fn<Fetch>(async () => ({
    status: 200,
    json: async () => [],
    headers: new Headers({ link: '<https://x>; rel="next"' }),
  }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

test('sends the token to GitHub only, and only when there is one', async () => {
  await prepareBrowser();
  const fetch = fakeGithub();
  await requestGithub(GITHUB, { path: 'repos/a/b/pulls' });
  expect(fetch.mock.lastCall?.[1].headers).not.toHaveProperty('Authorization');

  await saveGithubToken(GITHUB, 'secret');
  const result = await requestGithub(GITHUB, { path: 'repos/a/b/pulls' });
  expect(fetch.mock.lastCall?.[0]).toBe('https://api.github.com/repos/a/b/pulls');
  expect(fetch.mock.lastCall?.[1].headers.Authorization).toBe('Bearer secret');
  expect(result.hasNextPage).toBe(true);
  expect(JSON.stringify(result)).not.toContain('secret');
});

test('only asks GitHub for what a review needs, whatever a page wants', async () => {
  await prepareBrowser();
  await saveGithubToken(GITHUB, 'secret');
  const fetch = fakeGithub();
  const refused: GithubQuestion[] = [
    { path: 'user/repos' },
    { path: 'repos/a/b/contents/../../../../user' },
    { path: 'repos/a/b/pulls/1/merge', method: 'POST' },
    { path: 'repos/a/b/pulls/1/merge', method: 'PUT' },
    { path: 'repos/a/b/contents/x.js', method: 'PUT' },
    { path: 'repos/a/b/pulls/1/reviews/2', method: 'DELETE' },
    { path: 'repos/a/b/contents/x.js', method: 'DELETE' },
    { path: 'repos/a/b/issues/comments/1', method: 'PATCH' },
  ];
  for (const question of refused) {
    await expect(requestGithub(GITHUB, question)).rejects.toThrow('does not ask this');
  }
  expect(fetch).not.toHaveBeenCalled();
});

test('gives each GitHub its own token, at its own address', async () => {
  await prepareBrowser();
  await saveGithubToken(GITHUB, 'secret');
  await saveGithubToken('https://git.acme.test', 'acme');
  const fetch = fakeGithub();
  const ask = async (site: string, question: GithubQuestion) => {
    await requestGithub(site, question);
    const [url, { headers }] = fetch.mock.lastCall!;
    return [url, headers.Authorization];
  };
  const list = { path: 'repos/a/b/pulls?page=2' };
  expect(await ask('https://git.acme.test', list)).toEqual([
    'https://git.acme.test/api/v3/repos/a/b/pulls?page=2',
    'Bearer acme',
  ]);
  expect(await ask('https://git.acme.test', { query: 'resolve', variables: {} })).toEqual([
    'https://git.acme.test/api/graphql',
    'Bearer acme',
  ]);
  expect(await ask('https://acme.ghe.com', list)).toEqual([
    'https://api.acme.ghe.com/repos/a/b/pulls?page=2',
    undefined,
  ]);
});
