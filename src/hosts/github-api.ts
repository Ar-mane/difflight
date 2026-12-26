// Runs in the background, so that a page of GitHub can never read the token.
import { readGithubToken } from '../lib/github-token';

const GITHUB_API = 'https://api.github.com';

export type GithubQuestion =
  { path: string } | { query: string; variables: Record<string, string | number> };

export interface GithubAnswer {
  status: number;
  answer: unknown;
  hasNextPage: boolean;
  hasToken: boolean;
}

export async function requestGithub(question: GithubQuestion): Promise<GithubAnswer> {
  const token = await readGithubToken();
  const isQuery = 'query' in question;
  const response = await fetch(`${GITHUB_API}/${isQuery ? 'graphql' : question.path}`, {
    method: isQuery ? 'POST' : 'GET',
    credentials: 'omit',
    headers: {
      Accept: 'application/vnd.github.full+json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: isQuery
      ? JSON.stringify({ query: question.query, variables: question.variables })
      : undefined,
  });
  return {
    status: response.status,
    answer: await response.json().catch(() => null),
    hasNextPage: response.headers.get('link')?.includes('rel="next"') ?? false,
    hasToken: token !== '',
  };
}
