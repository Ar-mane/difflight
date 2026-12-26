// Runs in the background, so that a page of GitHub can never read the token.
/* global GITHUB_TOKEN_KEY */
/* exported requestGithub */

const GITHUB_API = 'https://api.github.com';

async function requestGithub({ path, query, variables }) {
  const { [GITHUB_TOKEN_KEY]: token } = await chrome.storage.local.get(GITHUB_TOKEN_KEY);
  const response = await fetch(`${GITHUB_API}/${query ? 'graphql' : path}`, {
    method: query ? 'POST' : 'GET',
    credentials: 'omit',
    headers: {
      Accept: 'application/vnd.github.full+json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: query && JSON.stringify({ query, variables }),
  });
  return {
    status: response.status,
    answer: await response.json().catch(() => null),
    hasNextPage: response.headers.get('link')?.includes('rel="next"') ?? false,
    hasToken: Boolean(token),
  };
}
