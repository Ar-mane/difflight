import type { ChangeAddress } from '../lib/change-address';
import { askBackground } from '../lib/messages';
import type { GithubAnswer, GithubQuestion } from './github-api';
import { createFile } from './parse-patch';
import type { Change, ChangedFile, ChangeSource, Thread } from './types';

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
  user: { login: string; avatar_url: string } | null;
  body_html: string;
  created_at: string;
}

interface PullRequest {
  title: string;
  head: { ref: string; sha: string };
  base: { ref: string };
}

interface Commit {
  sha: string;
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

async function read(path: string): Promise<GithubAnswer> {
  const result = await ask({ path });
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

const readThread = (first: GithubComment, all: GithubComment[], isResolved: boolean): Thread => ({
  id: String(first.id),
  path: first.path,
  side: readSide(first.side),
  line: first.line ?? first.original_line,
  first: first.start_line
    ? { side: readSide(first.start_side ?? first.side), line: first.start_line }
    : null,
  isResolved,
  isOutdated: first.line === null,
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
    branches: `${head.ref} → ${base.ref}`,
    headSha: head.sha,
    canComment: false,
    files: files.map(readFile),
    threads: groupThreads(comments, resolvedIds),
  };
}

async function loadCommit({ project, id }: ChangeAddress): Promise<Change> {
  const path = `repos/${project}/commits/${id}`;
  const [{ answer }, files] = await Promise.all([read(path), readEveryPage<GithubFile>(path)]);
  const { sha, commit } = answer as Commit;
  const [title = ''] = commit.message.split('\n');
  return {
    title,
    reference: sha.slice(0, 7),
    headSha: sha,
    branches: '',
    canComment: false,
    files: files.map(readFile),
    threads: [],
  };
}

async function readFileText({ project }: ChangeAddress, { headSha }: Change, path: string) {
  const place = path.split('/').map(encodeURIComponent).join('/');
  const { answer } = await read(`repos/${project}/contents/${place}?ref=${headSha}`);
  const { content, encoding } = answer as { content: string; encoding: string };
  if (encoding !== 'base64') {
    throw new Error('GitHub does not send this file: it is too large.');
  }
  const bytes = Uint8Array.from(atob(content), (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export const createGithubSource = (address: ChangeAddress): ChangeSource => ({
  load: () => (address.kind === 'request' ? loadPullRequest(address) : loadCommit(address)),
  readFile: (change, path) => readFileText(address, change, path),
});
