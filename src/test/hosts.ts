// Small answers of GitLab and GitHub, with the names that the real ones use.

const PATCH = `@@ -1,4 +1,4 @@ function total() {
 const tax = 1;
-return request(items);
+return Request(items, tax);
 // end
`;
const NEW_FILE_PATCH = '@@ -0,0 +1,2 @@\n+const first = 1;\n+const second = 2;\n';

export interface Answer {
  status?: number;
  body?: unknown;
  nextPage?: string;
}

/** From a part of an address or of a query, to an answer or a function that builds one. */
export type Answers = Record<string, Answer | ((sent: any) => Answer)>;

interface GitlabOptions {
  threads?: object[];
  notes?: object[];
  me?: string;
  approvers?: object[];
  reviewers?: object[];
  state?: string;
  [request: string]: unknown;
}

export const GITLAB_API = 'https://gitlab.test/api/v4/projects/team%2Fshop/merge_requests/7';
export const GITLAB_URL = 'https://gitlab.test/team/shop/-/merge_requests/7/diffs';
export const GITHUB_URL = 'https://github.com/team/shop/pull/7/files';

export const gitlabFile = (path: string, options?: object) => ({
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

const THREAD = {
  id: 'a1',
  line: 2 as number | null,
  resolved: false,
  html: 'Why?',
  head: 'head',
  author: 'sam',
  system: false,
  reactions: [] as object[],
};

export function gitlabThread(options: Partial<typeof THREAD>) {
  const { id, line, resolved, html, head, author, system, reactions } = { ...THREAD, ...options };
  return {
    id: `gid://gitlab/DiffDiscussion/${id}`,
    resolved,
    userPermissions: { resolveNote: true },
    notes: {
      nodes: [
        {
          id: `gid://gitlab/DiffNote/1${id}`,
          system,
          body: html,
          bodyHtml: html,
          createdAt: '2026-01-01T10:00:00Z',
          author: { username: author, name: 'Sam', avatarUrl: '/uploads/sam.png' },
          userPermissions: { adminNote: true, awardEmoji: true },
          awardEmoji: { nodes: reactions },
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
  };
}

export const MERGE_REQUEST = {
  title: 'Add taxes',
  author: { username: 'sam', name: 'Sam Lee', avatarUrl: '/uploads/sam.png' },
  sourceBranch: 'taxes',
  targetBranch: 'main',
  sourceProject: { fullPath: 'sam/shop' },
  diffRefs: { baseSha: 'base', headSha: 'head', startSha: 'start' },
  userPermissions: { createNote: true },
};

const THREADS_PER_PAGE = 50;

function readThreadPage(threads: object[], start: number) {
  const end = start + THREADS_PER_PAGE;
  return {
    pageInfo: { hasNextPage: threads.length > end, endCursor: String(end) },
    nodes: threads.slice(start, end),
  };
}

export const inMergeRequest = (mergeRequest: object, data?: object) => ({
  body: { data: { project: { mergeRequest }, ...data } },
});

export function createGitlabAnswers({
  threads = [],
  notes = [],
  me = 'me',
  approvers = [],
  reviewers = [],
  state = 'opened',
  ...rest
}: GitlabOptions = {}): Answers {
  return {
    'files/.difflight.yml/raw': { status: 404 },
    ...(rest as Answers),
    [`GET ${GITLAB_API}/notes`]: { body: notes },
    'GET ': { body: GITLAB_FILES },
    'discussions(first': ({ variables }) =>
      inMergeRequest(
        {
          diffRefs: { headSha: 'head' },
          discussions: readThreadPage(threads, Number(variables.after)),
        },
        { currentUser: { username: me } },
      ),
    sourceBranch: inMergeRequest(MERGE_REQUEST),
    headPipeline: inMergeRequest({ headPipeline: null }),
    canApprove: inMergeRequest(
      {
        state,
        author: { username: 'sam' },
        userPermissions: { canApprove: true },
        approvedBy: { nodes: approvers },
        reviewers: { nodes: reviewers },
      },
      { currentUser: { username: me } },
    ),
    awardEmojiToggle: { body: { data: { awardEmojiToggle: { errors: [] } } } },
    mergeRequestRequestChanges: { body: { data: { mergeRequestRequestChanges: { errors: [] } } } },
    ...(rest as Answers),
  };
}

const githubComment = (options?: object) => ({
  id: 1,
  path: 'src/cart.js',
  line: 2,
  original_line: 2,
  side: 'RIGHT',
  user: { login: 'sam', avatar_url: 'https://avatars.test/sam.png' },
  body: 'Why?',
  body_html: '<p>Why?</p>',
  created_at: '2026-01-01T10:00:00Z',
  diff_hunk: '@@ -0,0 +1,1 @@\n+const old = 1;',
  ...options,
});

const GITHUB_THREAD = {
  id: 'THREAD',
  isResolved: true,
  viewerCanUnresolve: true,
  comments: {
    nodes: [
      {
        databaseId: 1,
        id: 'COMMENT',
        viewerDidAuthor: true,
        viewerCanUpdate: true,
        viewerCanReact: true,
        reactionGroups: [
          {
            content: 'ROCKET',
            viewerHasReacted: true,
            reactors: { nodes: [{ login: 'sam' }, { login: 'kim' }] },
          },
        ],
      },
    ],
  },
};

const PULL_REQUEST = {
  title: 'Add taxes',
  user: { login: 'sam', avatar_url: 'https://github.com/sam.png' },
};

export const githubDecision = (pullRequest?: object, viewerPermission = 'READ') => ({
  body: {
    data: {
      repository: {
        viewerPermission,
        pullRequest: {
          state: 'OPEN',
          headRefOid: 'abc',
          viewerDidAuthor: false,
          latestOpinionatedReviews: { nodes: [] },
          ...pullRequest,
        },
      },
    },
  },
});

const GITHUB_COMMENTS = [
  githubComment(),
  githubComment({ id: 2, in_reply_to_id: 1, body_html: 'Because' }),
  githubComment({ id: 3, line: null, body_html: 'Old one' }),
  githubComment({ id: 4, line: null, subject_type: 'file', body_html: 'Whole file' }),
];

const GITHUB_DECISION: Answers = {
  readDecision: githubDecision(),
  'POST repos/team/shop/pulls/7/reviews': { body: {} },
};

export const createGithubAnswers = (options: object = {}): Answers => ({
  ...GITHUB_DECISION,
  ...options,
  'pulls/7/files': {
    body: [
      { filename: 'src/cart.js', status: 'modified', changes: 2, patch: PATCH },
      { filename: 'logo.woff', status: 'added', changes: 0 },
      { filename: 'huge.js', status: 'modified', changes: 90_000 },
    ],
  },
  'pulls/7/comments': {
    body: GITHUB_COMMENTS,
  },
  'pulls/7': {
    body: {
      ...PULL_REQUEST,
      head: { ref: 'taxes', sha: 'abc', repo: null },
      base: { ref: 'main', sha: 'target', repo: { html_url: 'https://github.com/team/shop' } },
    },
  },
  graphql: {
    body: {
      data: {
        viewer: { login: 'sam' },
        repository: {
          pullRequest: {
            reviewThreads: {
              pageInfo: { hasNextPage: false },
              nodes: [GITHUB_THREAD],
            },
          },
        },
      },
    },
  },
});
