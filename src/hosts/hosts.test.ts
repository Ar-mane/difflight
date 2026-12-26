import { expect, test, vi } from 'vitest';
import { saveGithubToken } from '../lib/github-token';
import { prepareBrowser } from '../test/browser';
import { requestGithub } from './github-api';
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
  await requestGithub({ path: 'repos/a/b' });
  expect(fetch.mock.lastCall?.[1].headers).not.toHaveProperty('Authorization');

  await saveGithubToken('secret');
  const result = await requestGithub({ path: 'repos/a/b' });
  expect(fetch.mock.lastCall?.[0]).toBe('https://api.github.com/repos/a/b');
  expect(fetch.mock.lastCall?.[1].headers.Authorization).toBe('Bearer secret');
  expect(result.hasNextPage).toBe(true);
  expect(JSON.stringify(result)).not.toContain('secret');
});
