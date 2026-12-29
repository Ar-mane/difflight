import { describeAddress, type ChangeAddress } from '../lib/change-address';
import { askBackground } from '../lib/messages';
import type { GithubAnswer, GithubQuestion } from './github-api';
import { encodePath } from './encode-path';
import { createFile } from './parse-patch';
import type {
  Branch,
  Change,
  ChangedFile,
  ChangeSource,
  FileVersion,
  OpenRequest,
  Thread,
} from './types';
import { REQUEST_LIMIT } from './types';

interface GithubFile {
  filename: string;
  previous_filename?: string;
  status: string;
  changes: number;
  patch?: string;
}

interface GithubComment {
  id: number;
  in_reply_to_id?: number;
  path: string;
  line: number | null;
  original_line: number | null;
  start_line?: number | null;
  start_side?: 'LEFT' | 'RIGHT' | null;
  side: 'LEFT' | 'RIGHT';
  subject_type?: 'line' | 'file';
  user: { login: string; avatar_url: string } | null;
  body_html: string;
  created_at: string;
}

interface GithubBranch {
  ref: string;
  sha: string;
  /** Missing when its fork was deleted. */
  repo: { html_url: string } | null;
}

interface PullRequest {
  title: string;
  head: GithubBranch;
  base: GithubBranch;
}

interface Commit {
  sha: string;
  parents: { sha: string }[];
  commit: { message: string };
}

interface ResolvedData {
  data?: {
    repository?: {
      pullRequest: {
        reviewThreads: {
          nodes: { isResolved: boolean; comments: { nodes: { databaseId: number }[] } }[];
        };
      };
    };
  };
}

const RESOLVED_QUERY = `query ($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        nodes { isResolved comments(first: 1) { nodes { databaseId } } }
      }
    }
  }
}`;

const STATUSES: Record<string, ChangedFile['status']> = {
  added: 'added',
  removed: 'deleted',
  renamed: 'renamed',
};
const MISSING_PATCH_NOTE = 'GitHub does not send this change: it is too large, or not text.';

function explainError({ status, answer, hasToken }: GithubAnswer): string {
  if (hasToken && status === 401) {
    return 'GitHub refused the token. Replace it in the Sites tab of the pop-up.';
  }
  if (hasToken) {
    const { message } = (answer ?? {}) as { message?: string };
    return message ?? `GitHub answered with error ${status}`;
  }
  if (status >= 500) {
    return `GitHub has a problem (error ${status}). Try again later.`;
  }
  return status === 404
    ? 'This repository is private. Add a GitHub token in the Sites tab of the pop-up.'
    : 'GitHub limits reading without a token. Add one in the Sites tab of the pop-up, or wait an hour.';
}

async function ask(question: GithubQuestion): Promise<GithubAnswer> {
  const result = await askBackground({ type: 'github-request', question });
  if (!result) {
    throw new Error('GitHub cannot be reached. Check your connection, or reload the page.');
  }
  return result;
}

async function read(path: string, options?: { isPage: boolean }): Promise<GithubAnswer> {
  const result = await ask({ path, ...options });
  if (result.status !== 200) {
    throw new Error(explainError(result));
  }
  return result;
}

async function readEveryPage<Item>(path: string): Promise<Item[]> {
  const items: Item[] = [];
  let hasNextPage = true;
  for (let page = 1; hasNextPage; page++) {
    const result = await read(`${path}?per_page=100&page=${page}`);
    // The files of a commit are inside the commit
    const answer = result.answer as Item[] | { files: Item[] };
    items.push(...('files' in answer ? answer.files : answer));
    ({ hasNextPage } = result);
  }
  return items;
}

const readFile = (file: GithubFile) =>
  createFile({
    path: file.filename,
    oldPath: file.previous_filename ?? file.filename,
    status: STATUSES[file.status] ?? 'modified',
    patch: file.patch ?? '',
    note: file.patch === undefined && file.changes > 0 ? MISSING_PATCH_NOTE : '',
  });

// Only GitHub's other API tells which threads are resolved, and it always wants a token
async function readResolvedIds({ project, id }: ChangeAddress): Promise<Set<number>> {
  const [owner = '', name = ''] = project.split('/');
  const variables = { owner, name, number: Number(id) };
  const { answer, hasToken } = await ask({ query: RESOLVED_QUERY, variables });
  const repository = hasToken ? (answer as ResolvedData | null)?.data?.repository : undefined;
  const resolved = repository?.pullRequest.reviewThreads.nodes.filter((node) => node.isResolved);
  return new Set(
    resolved?.flatMap(({ comments }) => comments.nodes.map((node) => node.databaseId)),
  );
}

const readComment = ({ id, user, body_html: html, created_at: date }: GithubComment) => ({
  id: String(id),
  author: { name: user?.login ?? 'ghost', picture: user?.avatar_url ?? '' },
  html,
  text: '',
  date,
  canEdit: false,
  suggestions: [],
  reactions: [],
  canReact: false,
});

const readSide = (side: GithubComment['start_side']) => (side === 'LEFT' ? 'old' : 'new');

const isOnWholeFile = (comment: GithubComment) => comment.subject_type === 'file';

const readThread = (first: GithubComment, all: GithubComment[], isResolved: boolean): Thread => ({
  id: String(first.id),
  path: first.path,
  side: readSide(first.side),
  line: isOnWholeFile(first) ? null : (first.line ?? first.original_line),
  first: first.start_line
    ? { side: readSide(first.start_side ?? first.side), line: first.start_line }
    : null,
  isResolved,
  isOutdated: first.line === null && !isOnWholeFile(first),
  canResolve: false,
  comments: all.map(readComment),
});

function groupThreads(comments: GithubComment[], resolvedIds: Set<number>): Thread[] {
  const threads = Map.groupBy(comments, (comment) => comment.in_reply_to_id ?? comment.id);
  return [...threads].flatMap(([id, all]) => {
    const [first] = all;
    return first ? [readThread(first, all, resolvedIds.has(id))] : [];
  });
}

interface GithubUser {
  login: string;
  avatar_url: string;
}

interface GithubRequest {
  number: number;
  title: string;
  user: GithubUser | null;
  created_at: string;
  head: { ref: string };
  draft?: boolean;
}

// GitHub writes the name of the user in its pages, or nothing without an account
const readMyName = () =>
  document.querySelector<HTMLMetaElement>('meta[name=user-login]')?.content || null;

async function listRequests(address: ChangeAddress): Promise<OpenRequest[]> {
  const { project } = address;
  const filter = `state=open&sort=created&direction=desc&per_page=${REQUEST_LIMIT}`;
  const { answer } = await read(`repos/${project}/pulls?${filter}`);
  const me = readMyName();
  return (answer as GithubRequest[]).map((request) => {
    const { login, avatar_url: picture } = request.user ?? { login: 'ghost', avatar_url: '' };
    return {
      changeId: describeAddress({ ...address, kind: 'request', id: String(request.number) }),
      reference: `#${request.number}`,
      title: request.title,
      url: `https://github.com/${project}/pull/${request.number}/files`,
      branch: request.head.ref,
      author: { name: login, username: login, picture },
      date: request.created_at,
      isDraft: request.draft ?? false,
      isMine: login === me,
    };
  });
}

const readBranch = (project: string, { ref, sha, repo }: GithubBranch): Branch => ({
  name: ref,
  url: repo ? `${repo.html_url}/tree/${encodePath(ref)}` : undefined,
  sha,
  commitUrl: `https://github.com/${project}/commit/${sha}`,
});

async function loadPullRequest(address: ChangeAddress): Promise<Change> {
  const path = `repos/${address.project}/pulls/${address.id}`;
  const [{ answer }, files, comments, resolvedIds] = await Promise.all([
    read(path),
    readEveryPage<GithubFile>(`${path}/files`),
    readEveryPage<GithubComment>(`${path}/comments`),
    readResolvedIds(address),
  ]);
  const { title, head, base } = answer as PullRequest;
  return {
    title,
    reference: `#${address.id}`,
    branches: {
      source: readBranch(address.project, head),
      target: readBranch(address.project, base),
    },
    headSha: head.sha,
    targetSha: base.sha,
    canComment: false,
    files: files.map(readFile),
    threads: groupThreads(comments, resolvedIds),
  };
}

async function loadCommit({ project, id }: ChangeAddress): Promise<Change> {
  const path = `repos/${project}/commits/${id}`;
  const [{ answer }, files] = await Promise.all([read(path), readEveryPage<GithubFile>(path)]);
  const { sha, parents, commit } = answer as Commit;
  const [title = ''] = commit.message.split('\n');
  return {
    title,
    reference: sha.slice(0, 7),
    headSha: sha,
    baseSha: parents[0]?.sha,
    canComment: false,
    files: files.map(readFile),
    threads: [],
  };
}

async function readFileText({ project }: ChangeAddress, { headSha }: Change, path: string) {
  const { answer } = await read(`repos/${project}/contents/${encodePath(path)}?ref=${headSha}`);
  const { content, encoding } = answer as { content: string; encoding: string };
  if (encoding !== 'base64') {
    throw new Error('GitHub does not send this file: it is too large.');
  }
  const bytes = Uint8Array.from(atob(content), (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// The target branch may have moved on since: what matters is the commit where both parted
async function readBaseSha(project: string, { targetSha, headSha }: Change): Promise<string> {
  // The second page comes without the files, which are already here
  const comparison = `compare/${targetSha}...${headSha}?per_page=1&page=2`;
  const { answer } = await read(`repos/${project}/${comparison}`);
  return (answer as { merge_base_commit: { sha: string } }).merge_base_commit.sha;
}

export function createGithubSource(address: ChangeAddress): ChangeSource {
  const { project, kind } = address;
  const baseShas = new Map<string, string>();

  async function findSha(change: Change, side: FileVersion['side']) {
    const { headSha, baseSha } = change;
    if (side === 'new') {
      return headSha;
    }
    const sha = baseSha ?? baseShas.get(headSha) ?? (await readBaseSha(project, change));
    baseShas.set(headSha, sha);
    return sha;
  }

  return {
    load: () => (kind === 'request' ? loadPullRequest(address) : loadCommit(address)),
    listRequests: () => listRequests(address),
    readFile: (change, path) => readFileText(address, change, path),
    async findAddress(change, { path, side }) {
      const sha = await findSha(change, side);
      return `https://github.com/${project}/raw/${sha}/${encodePath(path)}`;
    },
    async renderFile(change, { path, side }) {
      const sha = await findSha(change, side);
      const file = `repos/${project}/contents/${encodePath(path)}?ref=${sha}`;
      return (await read(file, { isPage: true })).answer as string;
    },
  };
}
