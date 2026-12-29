import { askBackground } from '../lib/messages';
import type { GithubAnswer, GithubQuestion, QueryVariables } from './github-api';
import type { GithubQueryName } from './github-queries';

interface GithubFailure {
  message?: string;
  errors?: (string | { message?: string })[];
}

const RESOLVE_REFUSED =
  'To resolve or reopen a thread, GitHub wants one more permission: edit your token on GitHub, and set “Contents” to “Read and write”.';

function describeRefusal({ status, answer }: GithubAnswer): string {
  const { message = `GitHub answered with error ${status}`, errors = [] } =
    (answer as GithubFailure | null) ?? {};
  if (message.startsWith('Resource not accessible')) {
    return 'Your GitHub token does not allow this. The Sites tab of the pop-up says what it needs.';
  }
  const details = errors.map((error) => (typeof error === 'string' ? error : error.message));
  return [message, ...details.filter(Boolean)].join(': ');
}

function explainError(result: GithubAnswer): string {
  const { status, hasToken } = result;
  if (hasToken) {
    return status === 401
      ? 'GitHub refused the token. Replace it in the Sites tab of the pop-up.'
      : describeRefusal(result);
  }
  if (status >= 500) {
    return `GitHub has a problem (error ${status}). Try again later.`;
  }
  return status === 401 || status === 404
    ? 'This repository is private. Add a GitHub token in the Sites tab of the pop-up.'
    : 'GitHub limits reading without a token. Add one in the Sites tab of the pop-up, or wait an hour.';
}

export async function askGithub(question: GithubQuestion): Promise<GithubAnswer> {
  const result = await askBackground({ type: 'github-request', question });
  if (!result) {
    throw new Error('GitHub cannot be reached. Check your connection, or reload the page.');
  }
  if (result.status >= 300) {
    throw new Error(explainError(result));
  }
  return result;
}

/** GitHub's other API. It always wants a token, and answers 200 even when it refuses. */
export async function queryGithub<Data>(
  query: GithubQueryName,
  variables: QueryVariables,
): Promise<Data> {
  const result = await askGithub({ query, variables });
  const { data, errors = [] } = result.answer as { data: Data; errors?: { message: string }[] };
  const [error] = errors;
  if (
    error?.message.startsWith('Resource not accessible') &&
    ['resolve', 'reopen'].includes(query)
  ) {
    throw new Error(RESOLVE_REFUSED);
  }
  if (error) {
    throw new Error(describeRefusal({ ...result, answer: error }));
  }
  return data;
}

export async function readEveryPage<Item>(path: string): Promise<Item[]> {
  const items: Item[] = [];
  let hasNextPage = true;
  for (let page = 1; hasNextPage; page++) {
    const result = await askGithub({ path: `${path}?per_page=100&page=${page}` });
    // The files of a commit are inside the commit
    const answer = result.answer as Item[] | { files: Item[] };
    items.push(...('files' in answer ? answer.files : answer));
    ({ hasNextPage } = result);
  }
  return items;
}
