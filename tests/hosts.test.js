import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFakeChrome } from './helpers/fake-chrome.js';
import { loadScripts } from './helpers/load-scripts.js';

const readAddress = (link) =>
  loadScripts(['hosts/change-address.js'])('readChangeAddress')(new URL(link));
const describe = (link) => {
  const address = readAddress(link);
  return address && [address.host, address.project, address.kind, address.id].join(' ');
};

test('recognises the changes of GitLab and GitHub', () => {
  const links = {
    'https://git.acme.test/a/b/c/-/merge_requests/12': 'gitlab a/b/c request 12',
    'https://git.acme.test/a/b/-/merge_requests/12/diffs?view=parallel': 'gitlab a/b request 12',
    'https://git.acme.test/a/b/-/commit/0a1b2c3d': 'gitlab a/b commit 0a1b2c3d',
    'https://github.com/a/b/pull/12/files': 'github a/b request 12',
    'https://github.com/a/b/commit/0a1b2c3d': 'github a/b commit 0a1b2c3d',
  };
  for (const [link, expected] of Object.entries(links)) {
    assert.equal(describe(link), expected);
  }
});

test('ignores the other pages', () => {
  const links = [
    'https://git.acme.test/a/b/-/merge_requests',
    'https://git.acme.test/a/b/-/merge_requests/new',
    'https://git.acme.test/a/b/-/merge_requests/12.diff',
    'https://github.com/a/b/pulls',
    'https://github.com/a/b/issues/12',
  ];
  assert.deepEqual(
    links.map(readAddress),
    links.map(() => null),
  );
});

const parsePatch = (patch) =>
  JSON.parse(JSON.stringify(loadScripts(['hosts/parse-patch.js'])('parsePatch')(patch)));

test('numbers the lines on both sides', () => {
  const [hunk] = parsePatch('@@ -10,3 +20,3 @@ class Cart {\n same\n-old\n+new\n+more\n');
  assert.equal(hunk.context, 'class Cart {');
  assert.deepEqual(
    hunk.lines.map(({ kind, oldLine, newLine }) => [kind, oldLine, newLine]),
    [
      ['same', 10, 20],
      ['removed', 11, null],
      ['added', null, 21],
      ['added', null, 22],
    ],
  );
});

test('keeps lines that look like a header, and drops the end of file notice', () => {
  const [hunk, ...others] = parsePatch(
    '@@ -1 +1 @@\n--- a title\n+@@ -1 +1 @@\r\n\\ No newline at end of file',
  );
  assert.deepEqual(others, []);
  assert.deepEqual(
    hunk.lines.map(({ text }) => text),
    ['-- a title', '@@ -1 +1 @@'],
  );
});

async function askGithub(request, local = {}) {
  const calls = [];
  const { chrome } = createFakeChrome({ local });
  const read = loadScripts(['shared/settings.js', 'hosts/github-api.js'], {
    globals: {
      chrome,
      fetch: async (url, options) => {
        calls.push({ url, ...options });
        const headers = new Headers({ link: '<https://x>; rel="next"' });
        return { status: 200, json: async () => [], headers };
      },
    },
  });
  const result = await read('requestGithub')(request);
  return { result, call: calls[0] };
}

test('sends the token to GitHub only, and only when there is one', async () => {
  const withToken = await askGithub({ path: 'repos/a/b' }, { 'github-token': 'secret' });
  assert.equal(withToken.call.url, 'https://api.github.com/repos/a/b');
  assert.equal(withToken.call.headers.Authorization, 'Bearer secret');
  assert.equal(withToken.result.hasNextPage, true);
  assert.ok(!JSON.stringify(withToken.result).includes('secret'));

  const without = await askGithub({ path: 'repos/a/b' });
  assert.equal(without.call.headers.Authorization, undefined);
});
