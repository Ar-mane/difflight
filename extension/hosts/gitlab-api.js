/* exported requestGitlab, queryGitlab, fetchEveryGitlabPage */

const readCsrfToken = () => document.querySelector('meta[name=csrf-token]')?.content ?? '';

async function requestGitlab(url, { method = 'GET', body } = {}) {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': readCsrfToken() },
    body: body && JSON.stringify(body),
  });
  const answer = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof answer.message === 'string' ? answer.message : answer.error;
    const error = new Error(message ?? `GitLab answered with error ${response.status}`);
    throw Object.assign(error, { status: response.status });
  }
  return { answer, nextPage: response.headers.get('x-next-page') };
}

async function queryGitlab(origin, query, variables) {
  const { answer } = await requestGitlab(`${origin}/api/graphql`, {
    method: 'POST',
    body: { query, variables },
  });
  if (answer.errors?.length > 0) {
    throw new Error(answer.errors[0].message);
  }
  return answer.data;
}

async function fetchEveryGitlabPage(url) {
  const items = [];
  let page = '1';
  while (page) {
    const { answer, nextPage } = await requestGitlab(`${url}?per_page=100&page=${page}`);
    items.push(...answer);
    page = nextPage;
  }
  return items;
}
