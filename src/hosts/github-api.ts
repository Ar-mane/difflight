// Runs in the background, so that a page of GitHub can never read the token.
import { readGithubToken } from '../lib/github-token';
import { GITHUB_QUERIES, type GithubQueryName } from './github-queries';

// GitHub hosts the first ones itself. A company that hosts its own has the API at the same address
function findApi(site: string) {
  const { hostname } = new URL(site);
  return hostname === 'github.com' || hostname.endsWith('.ghe.com')
    ? { rest: `https://api.${hostname}`, graphql: `https://api.${hostname}/graphql` }
    : { rest: `${site}/api/v3`, graphql: `${site}/api/graphql` };
}

export type QueryVariables = Record<string, string | number | null>;

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type GithubQuestion =
  | { path: string; isPage?: boolean; method?: Method; body?: object }
  | { query: GithubQueryName; variables: QueryVariables };

export interface GithubAnswer {
  status: number;
  answer: unknown;
  hasNextPage: boolean;
  hasToken: boolean;
}

// The token may be able to do more. Difflight only ever uses it for this
const REPOSITORY = '^/repos/[^/]+/[^/]+';
const ALLOWED_ADDRESSES: Record<Method, RegExp> = {
  GET: new RegExp(`${REPOSITORY}/((pulls|commits|contents|compare)(/|$)|actions/runs$)`),
  POST: new RegExp(`${REPOSITORY}/pulls/\\d+/(comments(/\\d+/replies)?|reviews)$|^/markdown$`),
  PUT: new RegExp(`${REPOSITORY}/pulls/\\d+/reviews/\\d+/dismissals$`),
  PATCH: new RegExp(`${REPOSITORY}/pulls/comments/\\d+$`),
  DELETE: new RegExp(`${REPOSITORY}/pulls/comments/\\d+$`),
};

function describeRequest(site: string, question: GithubQuestion) {
  const { rest, graphql } = findApi(site);
  if ('query' in question) {
    const { query, variables } = question;
    const body = { query: GITHUB_QUERIES[query], variables };
    return { url: graphql, method: 'POST', isPage: false, body };
  }
  const { path, method = 'GET', isPage = false, body } = question;
  // Read as Chrome will, so that no ".." leads elsewhere
  const { pathname, search } = new URL(path, 'https://github.com');
  if (!ALLOWED_ADDRESSES[method].test(pathname)) {
    throw new Error(`Difflight does not ask this to GitHub: ${method} ${pathname}`);
  }
  return { url: `${rest}${pathname}${search}`, method, isPage, body };
}

/** Each GitHub only ever gets its own token. */
export async function requestGithub(site: string, question: GithubQuestion): Promise<GithubAnswer> {
  const { url, method, isPage, body } = describeRequest(site, question);
  const token = await readGithubToken(site);
  const response = await fetch(url, {
    method,
    credentials: 'omit',
    // What was just sent must be in the next answer. Without a token, fewer requests matter more
    cache: token ? 'no-cache' : 'default',
    headers: {
      Accept: `application/vnd.github.${isPage ? 'html' : 'full'}+json`,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return {
    status: response.status,
    answer: await (isPage ? response.text() : response.json()).catch(() => null),
    hasNextPage: response.headers.get('link')?.includes('rel="next"') ?? false,
    hasToken: token !== '',
  };
}
