// Small answers of GitLab and GitHub, with the names that the real ones use.

const PATCH = `@@ -1,4 +1,4 @@ function total() {
 const tax = 1;
-return request(items);
+return Request(items, tax);
 // end
`;
const NEW_FILE_PATCH = '@@ -0,0 +1,2 @@\n+const first = 1;\n+const second = 2;\n';

export const GITLAB_API = 'https://gitlab.test/api/v4/projects/team%2Fshop/merge_requests/7';
export const GITLAB_URL = 'https://gitlab.test/team/shop/-/merge_requests/7/diffs';
export const GITHUB_URL = 'https://github.com/team/shop/pull/7/files';

const gitlabFile = (path, options) => ({
  old_path: path,
  new_path: path,
  new_file: false,
  deleted_file: false,
  renamed_file: false,
  diff: PATCH,
  ...options,
});

const GITLAB_FILES = [
  gitlabFile('src/cart.js'),
  gitlabFile('src/new.js', { new_file: true, diff: NEW_FILE_PATCH }),
  gitlabFile('pnpm-lock.yaml'),
];

export const gitlabThread = ({
  id = 'a1',
  line = 2,
  resolved = false,
  html = 'Why?',
  head = 'head',
}) => ({
  id: `gid://gitlab/DiffDiscussion/${id}`,
  resolved,
  userPermissions: { resolveNote: true },
  notes: {
    nodes: [
      {
        system: false,
        bodyHtml: html,
        createdAt: '2026-01-01T10:00:00Z',
        author: { name: 'Sam', avatarUrl: '/uploads/sam.png' },
        position: {
          newPath: 'src/cart.js',
          oldPath: 'src/cart.js',
          newLine: line,
          oldLine: null,
          diffRefs: { headSha: head },
        },
      },
    ],
  },
});

export function createGitlabAnswers({
  threads = [],
  me = 'me',
  reviewers = [],
  state = 'opened',
  ...rest
} = {}) {
  const inMergeRequest = (mergeRequest, data) => ({
    body: { data: { project: { mergeRequest }, ...data } },
  });
  return {
    ...rest,
    'GET ': { body: GITLAB_FILES },
    'discussions(first': () =>
      inMergeRequest({
        diffRefs: { headSha: 'head' },
        discussions: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: threads },
      }),
    sourceBranch: inMergeRequest({
      title: 'Add taxes',
      sourceBranch: 'taxes',
      targetBranch: 'main',
      diffRefs: { baseSha: 'base', headSha: 'head', startSha: 'start' },
      userPermissions: { createNote: true },
    }),
    canApprove: inMergeRequest(
      {
        state,
        author: { username: 'sam' },
        userPermissions: { canApprove: true },
        approvedBy: { nodes: [] },
        reviewers: { nodes: reviewers },
      },
      { currentUser: { username: me } },
    ),
    mergeRequestRequestChanges: { body: { data: { mergeRequestRequestChanges: { errors: [] } } } },
  };
}

const githubComment = (options) => ({
  id: 1,
  path: 'src/cart.js',
  line: 2,
  original_line: 2,
  side: 'RIGHT',
  user: { login: 'sam', avatar_url: 'https://avatars.test/sam.png' },
  body_html: '<p>Why?</p>',
  created_at: '2026-01-01T10:00:00Z',
  ...options,
});

export const createGithubAnswers = (options = {}) => ({
  ...options,
  'pulls/7/files': {
    body: [
      { filename: 'src/cart.js', status: 'modified', changes: 2, patch: PATCH },
      { filename: 'logo.png', status: 'added', changes: 0 },
      { filename: 'huge.js', status: 'modified', changes: 90_000 },
    ],
  },
  'pulls/7/comments': {
    body: [
      githubComment(),
      githubComment({ id: 2, in_reply_to_id: 1, body_html: 'Because' }),
      githubComment({ id: 3, line: null, body_html: 'Old one' }),
    ],
  },
  'pulls/7': { body: { title: 'Add taxes', head: { ref: 'taxes' }, base: { ref: 'main' } } },
  graphql: {
    body: {
      data: {
        repository: {
          pullRequest: {
            reviewThreads: {
              nodes: [{ isResolved: true, comments: { nodes: [{ databaseId: 1 }] } }],
            },
          },
        },
      },
    },
  },
});
