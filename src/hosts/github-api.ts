// Runs in the background, so that a page of GitHub can never read the token.
import { readGithubToken } from '../lib/github-token';

const GITHUB_API = 'https://api.github.com';

export type GithubQuestion =
  | { path: string; isPage?: boolean }
  | { query: string; variables: Record<string, string | number> };

export interface GithubAnswer {
  status: number;
  answer: unknown;
  hasNextPage: boolean;
  hasToken: boolean;
}

function describeRequest(question: GithubQuestion) {
  if ('query' in question) {
    const { query, variables } = question;
    return { path: 'graphql', method: 'POST', body: JSON.stringify({ query, variables }) };
  }
  return { path: question.path, method: 'GET', body: undefined };
}

export async function requestGithub(question: GithubQuestion): Promise<GithubAnswer> {
  const token = await readGithubToken();
  const { path, method, body } = describeRequest(question);
  const isPage = 'isPage' in question && question.isPage;
  const response = await fetch(`${GITHUB_API}/${path}`, {
    method,
    credentials: 'omit',
    headers: {
      Accept: `application/vnd.github.${isPage ? 'html' : 'full'}+json`,
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body,
  });
  return {
    status: response.status,
    answer: await (isPage ? response.text() : response.json()).catch(() => null),
    hasNextPage: response.headers.get('link')?.includes('rel="next"') ?? false,
    hasToken: token !== '',
  };
}
