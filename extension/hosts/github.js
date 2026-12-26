/* global createFile */
/* exported createGithubChange */

const RESOLVED_QUERY = `query ($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        nodes { isResolved comments(first: 1) { nodes { databaseId } } }
      }
    }
  }
}`;

const GITHUB_STATUSES = { added: 'added', removed: 'deleted', renamed: 'renamed' };
const MISSING_PATCH_NOTE = 'GitHub does not send this change: it is too large, or not text.';

function explainGithubError({ status, answer, hasToken }) {
  if (hasToken && status === 401) {
    return 'GitHub refused the token. Replace it in the Sites tab of the pop-up.';
  }
  if (hasToken) {
    return answer?.message ?? `GitHub answered with error ${status}`;
  }
  if (status === 404) {
    return 'This repository is private. Add a GitHub token in the Sites tab of the pop-up.';
  }
  return 'GitHub limits reading without a token. Add one in the Sites tab of the pop-up, or wait an hour.';
}

async function askGithub(request) {
  const result = await chrome.runtime.sendMessage({ type: 'github-request', ...request });
  if (result.status !== 200) {
    throw new Error(explainGithubError(result));
  }
  return result;
}

async function fetchEveryGithubPage(path) {
  const items = [];
  let hasNextPage = true;
  for (let page = 1; hasNextPage; page++) {
    const result = await askGithub({ path: `${path}?per_page=100&page=${page}` });
    items.push(...(result.answer.files ?? result.answer));
    ({ hasNextPage } = result);
  }
  return items;
}

const readGithubFile = (file) =>
  createFile({
    path: file.filename,
    oldPath: file.previous_filename,
    status: GITHUB_STATUSES[file.status] ?? 'modified',
    patch: file.patch ?? '',
    note: file.patch === undefined && file.changes > 0 ? MISSING_PATCH_NOTE : '',
  });

// Only GitHub's other API tells which threads are resolved, and it always wants a token
async function readResolvedIds({ project, id }) {
  const [owner, name] = project.split('/');
  const { answer, hasToken } = await chrome.runtime.sendMessage({
    type: 'github-request',
    query: RESOLVED_QUERY,
    variables: { owner, name, number: Number(id) },
  });
  const threads = hasToken ? answer?.data?.repository?.pullRequest.reviewThreads.nodes : [];
  return new Set(
    (threads ?? [])
      .filter(({ isResolved }) => isResolved)
      .map(({ comments }) => comments.nodes[0]?.databaseId),
  );
}

function readGithubThread(comments, resolvedIds) {
  const [first] = comments;
  return {
    id: String(first.id),
    path: first.path,
    side: first.side === 'LEFT' ? 'old' : 'new',
    line: first.line ?? first.original_line,
    isResolved: resolvedIds.has(first.id),
    isOutdated: first.line === null,
    canResolve: false,
    comments: comments.map((comment) => ({
      author: { name: comment.user?.login ?? 'ghost', picture: comment.user?.avatar_url ?? '' },
      html: comment.body_html,
      date: comment.created_at,
    })),
  };
}

function createPullRequest({ project, id }) {
  const path = `repos/${project}/pulls/${id}`;
  return {
    load: async () => {
      const [{ answer: request }, files, comments, resolvedIds] = await Promise.all([
        askGithub({ path }),
        fetchEveryGithubPage(`${path}/files`),
        fetchEveryGithubPage(`${path}/comments`),
        readResolvedIds({ project, id }),
      ]);
      const threads = Map.groupBy(comments, (comment) => comment.in_reply_to_id ?? comment.id);
      return {
        title: request.title,
        reference: `#${id}`,
        branches: `${request.head.ref} → ${request.base.ref}`,
        canComment: false,
        files: files.map(readGithubFile),
        threads: [...threads.values()].map((thread) => readGithubThread(thread, resolvedIds)),
      };
    },
  };
}

function createGithubCommit({ project, id }) {
  const path = `repos/${project}/commits/${id}`;
  return {
    load: async () => {
      const [{ answer }, files] = await Promise.all([
        askGithub({ path }),
        fetchEveryGithubPage(path),
      ]);
      return {
        title: answer.commit.message.split('\n')[0],
        reference: answer.sha.slice(0, 7),
        branches: '',
        canComment: false,
        files: files.map(readGithubFile),
        threads: [],
      };
    },
  };
}

const createGithubChange = (address) =>
  address.kind === 'request' ? createPullRequest(address) : createGithubCommit(address);
