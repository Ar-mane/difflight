/* global createFile, requestGitlab, queryGitlab, fetchEveryGitlabPage, createGitlabDecision */
/* exported createGitlabChange */

const MERGE_REQUEST_QUERY = `query ($project: ID!, $iid: String!) {
  project(fullPath: $project) {
    mergeRequest(iid: $iid) {
      title
      sourceBranch
      targetBranch
      diffRefs { baseSha headSha startSha }
      userPermissions { createNote }
    }
  }
}`;

const THREADS_QUERY = `query ($project: ID!, $iid: String!, $after: String) {
  project(fullPath: $project) {
    mergeRequest(iid: $iid) {
      diffRefs { headSha }
      discussions(first: 50, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id
          resolved
          userPermissions { resolveNote }
          notes {
            nodes {
              system
              bodyHtml
              createdAt
              author { name avatarUrl }
              position { newPath oldPath newLine oldLine diffRefs { headSha } }
            }
          }
        }
      }
    }
  }
}`;

const HIDDEN_DIFF_NOTE = 'GitLab does not send this change because it is too large.';

function readStatus({ new_file: isNew, deleted_file: isDeleted, renamed_file: isRenamed }) {
  if (isNew) {
    return 'added';
  }
  if (isDeleted) {
    return 'deleted';
  }
  return isRenamed ? 'renamed' : 'modified';
}

const readGitlabFile = (file) =>
  createFile({
    path: file.new_path,
    oldPath: file.old_path,
    status: readStatus(file),
    patch: file.diff ?? '',
    note: file.collapsed || file.too_large ? HIDDEN_DIFF_NOTE : '',
    isGenerated: file.generated_file === true,
  });

// "/gitlab-org/uploads" for GitLab, which sends such short addresses for its own pictures
const readAuthor = (author, origin) => ({
  name: author?.name ?? 'Deleted user',
  picture: author?.avatarUrl ? new URL(author.avatarUrl, origin).href : '',
});

function readGitlabThread({ id, resolved, userPermissions, notes }, { origin, headSha }) {
  const { position } = notes.nodes[0];
  return {
    id: id.slice(id.lastIndexOf('/') + 1),
    path: position.newPath ?? position.oldPath,
    side: position.newLine ? 'new' : 'old',
    line: position.newLine ?? position.oldLine,
    isResolved: resolved,
    isOutdated: position.diffRefs.headSha !== headSha,
    canResolve: userPermissions.resolveNote,
    comments: notes.nodes
      .filter(({ system }) => !system)
      .map(({ author, bodyHtml, createdAt }) => ({
        author: readAuthor(author, origin),
        html: bodyHtml,
        date: createdAt,
      })),
  };
}

async function readGitlabThreads({ origin, project, id }) {
  const threads = [];
  let after = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const data = await queryGitlab(origin, THREADS_QUERY, { project, iid: id, after });
    const { diffRefs, discussions } = data.project.mergeRequest;
    const onCode = discussions.nodes.filter(({ notes }) => notes.nodes[0]?.position);
    const place = { origin, headSha: diffRefs.headSha };
    threads.push(...onCode.map((discussion) => readGitlabThread(discussion, place)));
    ({ hasNextPage, endCursor: after } = discussions.pageInfo);
  }
  return threads;
}

const toPosition = ({ file, line, version }) => ({
  position_type: 'text',
  base_sha: version.baseSha,
  start_sha: version.startSha,
  head_sha: version.headSha,
  old_path: file.oldPath,
  new_path: file.path,
  ...(line.oldLine && { old_line: line.oldLine }),
  ...(line.newLine && { new_line: line.newLine }),
});

async function loadMergeRequest(address, requestUrl) {
  const { origin, project, id } = address;
  const [data, files, threads] = await Promise.all([
    queryGitlab(origin, MERGE_REQUEST_QUERY, { project, iid: id }),
    fetchEveryGitlabPage(`${requestUrl}/diffs`),
    readGitlabThreads(address),
  ]);
  const { title, sourceBranch, targetBranch, diffRefs, userPermissions } =
    data.project.mergeRequest;
  return {
    title,
    reference: `!${id}`,
    branches: `${sourceBranch} → ${targetBranch}`,
    version: diffRefs,
    canComment: userPermissions.createNote,
    files: files.map(readGitlabFile),
    threads,
  };
}

function createMergeRequest(address, projectUrl) {
  const requestUrl = `${projectUrl}/merge_requests/${address.id}`;
  const discussionsUrl = `${requestUrl}/discussions`;
  const post = (url, body) => requestGitlab(url, { method: 'POST', body });

  return {
    load: () => loadMergeRequest(address, requestUrl),
    readThreads: () => readGitlabThreads(address),
    startThread: ({ text, ...place }) =>
      post(discussionsUrl, { body: text, position: toPosition(place) }),
    reply: ({ id }, text) => post(`${discussionsUrl}/${id}/notes`, { body: text }),
    setResolved: ({ id }, resolved) =>
      requestGitlab(`${discussionsUrl}/${id}`, { method: 'PUT', body: { resolved } }),
    decision: createGitlabDecision(address, requestUrl),
  };
}

function createCommit({ id }, projectUrl) {
  const commitUrl = `${projectUrl}/repository/commits/${id}`;
  return {
    load: async () => {
      const [{ answer: commit }, files] = await Promise.all([
        requestGitlab(commitUrl),
        fetchEveryGitlabPage(`${commitUrl}/diff`),
      ]);
      return {
        title: commit.title,
        reference: commit.short_id,
        branches: '',
        canComment: false,
        files: files.map(readGitlabFile),
        threads: [],
      };
    },
  };
}

function createGitlabChange(address) {
  const { origin, project, kind } = address;
  const projectUrl = `${origin}/api/v4/projects/${encodeURIComponent(project)}`;
  return kind === 'request'
    ? createMergeRequest(address, projectUrl)
    : createCommit(address, projectUrl);
}
