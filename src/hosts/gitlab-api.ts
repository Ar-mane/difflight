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
  project: { mergeRequest: Data };
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
}

async function request(url: string, { method = 'GET', body }: RequestOptions = {}) {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': readCsrfToken() },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const answer = await response.json().catch(() => ({}));
    const message = typeof answer.message === 'string' ? answer.message : answer.error;
    throw new GitlabError(
      message ?? `GitLab answered with error ${response.status}`,
      response.status,
    );
  }
  return response;
}

// Some answers are empty
export async function askGitlab<Answer>(url: string, options?: RequestOptions): Promise<Answer> {
  const response = await request(url, options);
  return response.json().catch(() => ({}));
}

export async function readGitlabText(url: string): Promise<string> {
  const response = await request(url);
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
    items.push(...((await response.json()) as Item[]));
    page = response.headers.get('x-next-page');
  }
  return items;
}
