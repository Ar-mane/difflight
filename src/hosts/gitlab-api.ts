const readCsrfToken = () =>
  document.querySelector<HTMLMetaElement>('meta[name=csrf-token]')?.content ?? '';

export class GitlabError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export interface InMergeRequest<Data> {
  project: { mergeRequest: Data | null } | null;
}

export function readMergeRequest<Data>({ project }: InMergeRequest<Data>): Data {
  if (!project?.mergeRequest) {
    throw new Error('GitLab does not find this merge request, or you cannot open it.');
  }
  return project.mergeRequest;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

const ANSWER_DELAY_MS = 45_000;

const EXPLANATIONS: Record<number, string> = {
  401: 'GitLab signed you out. Sign in again, then reload the page.',
  403: 'GitLab does not allow you to do this.',
  404: 'GitLab does not find this any more. Reload the page.',
  429: 'GitLab asks to slow down. Wait a minute, then try again.',
};

// GitLab sends a text, or lists of problems by field: { note: ['is too long'] }
function flatten(message: unknown): string {
  if (Array.isArray(message)) {
    return message.map(flatten).join(', ');
  }
  if (typeof message === 'object' && message !== null) {
    return Object.entries(message)
      .map(([field, problems]) => `${field} ${flatten(problems)}`)
      .join(', ');
  }
  return typeof message === 'string' ? message : '';
}

async function explain(response: Response): Promise<string> {
  const { status } = response;
  if (status >= 500) {
    return `GitLab has a problem (error ${status}). Try again later.`;
  }
  const answer = await response.json().catch(() => null);
  const reason = flatten(answer?.message) || flatten(answer?.error);
  return EXPLANATIONS[status] ?? (reason || `GitLab answered with error ${status}`);
}

function explainSilence(error: unknown, method: string): string {
  if ((error as Error).name !== 'TimeoutError') {
    return 'GitLab cannot be reached. Check your connection, then try again.';
  }
  return method === 'GET'
    ? 'GitLab took too long to answer. Try again.'
    : 'GitLab took too long to answer. Reload the page to see if it was done, before you try again.';
}

async function request(url: string, { method = 'GET', body }: RequestOptions = {}) {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': readCsrfToken() },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(ANSWER_DELAY_MS),
  }).catch((error) => {
    throw new Error(explainSilence(error, method));
  });
  if (!response.ok) {
    throw new GitlabError(await explain(response), response.status);
  }
  return response;
}

// Some answers are empty. A page in place of data comes from a sign-in in front of GitLab
async function readAnswer<Answer>(response: Response): Promise<Answer> {
  const text = await response.text();
  try {
    return JSON.parse(text || '{}');
  } catch {
    throw new Error('GitLab sent a page instead of data. Reload the page, and sign in if asked.');
  }
}

export async function askGitlab<Answer>(url: string, options?: RequestOptions): Promise<Answer> {
  return readAnswer(await request(url, options));
}

export async function readGitlabFile(projectUrl: string, path: string, sha: string) {
  const file = `${projectUrl}/repository/files/${encodeURIComponent(path)}`;
  const response = await request(`${file}/raw?ref=${sha}`);
  return response.text();
}

export async function queryGitlab<Data>(
  origin: string,
  query: string,
  variables: Record<string, string | null>,
): Promise<Data> {
  const { data, errors = [] } = await askGitlab<{ data: Data; errors?: Error[] }>(
    `${origin}/api/graphql`,
    { method: 'POST', body: { query, variables } },
  );
  const [error] = errors;
  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function fetchEveryPage<Item>(url: string): Promise<Item[]> {
  const items: Item[] = [];
  let page: string | null = '1';
  while (page) {
    const response = await request(`${url}?per_page=100&page=${page}`);
    items.push(...(await readAnswer<Item[]>(response)));
    page = response.headers.get('x-next-page');
  }
  return items;
}
