import { describeAddress, type ChangeAddress } from '../lib/change-address';
import { askGithub, readEveryPage } from './ask-github';
import { encodePath } from './encode-path';
import { createGithubDecision } from './github-decision';
import { readGithubPipeline } from './github-pipeline';
import { readGithubStatuses } from './github-statuses';
import { createGithubDiscussion } from './github-threads';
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

interface GithubBranch {
  ref: string;
  sha: string;
  /** Missing when its fork was deleted. */
  repo: { html_url: string } | null;
}

interface PullRequest {
  title: string;
  user: GithubUser | null;
  head: GithubBranch;
  base: GithubBranch;
}

interface Commit {
  sha: string;
  parents: { sha: string }[];
  commit: { message: string };
}

const STATUSES: Record<string, ChangedFile['status']> = {
  added: 'added',
  removed: 'deleted',
  renamed: 'renamed',
};
const MISSING_PATCH_NOTE = 'GitHub does not send this change: it is too large, or not text.';

const readFile = (file: GithubFile) =>
  createFile({
    path: file.filename,
    oldPath: file.previous_filename ?? file.filename,
    status: STATUSES[file.status] ?? 'modified',
    patch: file.patch ?? '',
    note: file.patch === undefined && file.changes > 0 ? MISSING_PATCH_NOTE : '',
  });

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
  const { answer } = await askGithub({ path: `repos/${project}/pulls?${filter}` });
  const me = readMyName();
  return (answer as GithubRequest[]).map((request) => {
    const { login, avatar_url: picture } = request.user ?? { login: 'ghost', avatar_url: '' };
    return {
      changeId: describeAddress({ ...address, kind: 'request', id: String(request.number) }),
      reference: `#${request.number}`,
      title: request.title,
      url: `${address.origin}/${project}/pull/${request.number}/files`,
      branch: request.head.ref,
      author: { name: login, username: login, picture },
      date: request.created_at,
      isDraft: request.draft ?? false,
      isMine: login === me,
    };
  });
}

const readBranch = (
  { origin, project }: ChangeAddress,
  { ref, sha, repo }: GithubBranch,
): Branch => ({
  name: ref,
  url: repo ? `${repo.html_url}/tree/${encodePath(ref)}` : undefined,
  sha,
  commitUrl: `${origin}/${project}/commit/${sha}`,
});

const TOKEN_HINT = 'To comment or approve, add a GitHub token in the Sites tab of the pop-up.';

async function loadPullRequest(
  address: ChangeAddress,
  readThreads: () => Promise<Thread[]>,
): Promise<Change> {
  const path = `repos/${address.project}/pulls/${address.id}`;
  const [{ answer, hasToken }, files, threads] = await Promise.all([
    askGithub({ path }),
    readEveryPage<GithubFile>(`${path}/files`),
    readThreads(),
  ]);
  const { title, user, head, base } = answer as PullRequest;
  return {
    title,
    reference: `#${address.id}`,
    author: { name: user?.login ?? 'ghost', picture: user?.avatar_url ?? '' },
    branches: {
      source: readBranch(address, head),
      target: readBranch(address, base),
    },
    headSha: head.sha,
    targetSha: base.sha,
    canComment: hasToken,
    commentHint: hasToken ? undefined : TOKEN_HINT,
    version: { baseSha: base.sha, headSha: head.sha, startSha: base.sha },
    files: files.map(readFile),
    threads,
  };
}

async function loadCommit({ project, id }: ChangeAddress): Promise<Change> {
  const path = `repos/${project}/commits/${id}`;
  const [{ answer }, files] = await Promise.all([
    askGithub({ path }),
    readEveryPage<GithubFile>(path),
  ]);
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

async function readFileText(path: string) {
  const { answer } = await askGithub({ path });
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
  const { answer } = await askGithub({ path: `repos/${project}/${comparison}` });
  return (answer as { merge_base_commit: { sha: string } }).merge_base_commit.sha;
}

const createRequestTools = (address: ChangeAddress) => ({
  decision: createGithubDecision(address),
  readPipeline: (change: Change) => readGithubPipeline(address, change),
});

export function createGithubSource(address: ChangeAddress): ChangeSource {
  const { origin, project, kind } = address;
  const baseShas = new Map<string, string>();
  const { discussion, readThreads } = createGithubDiscussion(address);

  async function findSha(change: Change, side: FileVersion['side']) {
    const { headSha, baseSha } = change;
    if (side === 'new') {
      return headSha;
    }
    const sha = baseSha ?? baseShas.get(headSha) ?? (await readBaseSha(project, change));
    baseShas.set(headSha, sha);
    return sha;
  }

  async function findFile(change: Change, { path, side }: FileVersion) {
    const sha = await findSha(change, side);
    return `repos/${project}/contents/${encodePath(path)}?ref=${sha}`;
  }

  return {
    load: () => (kind === 'request' ? loadPullRequest(address, readThreads) : loadCommit(address)),
    ...(kind === 'request' && { discussion, ...createRequestTools(address) }),
    listRequests: () => listRequests(address),
    readStatuses: () => readGithubStatuses(address),
    readFile: async (change, version) => readFileText(await findFile(change, version)),
    // By its name: the commit that GitHub gives for the target branch can be an old one
    readTargetFile({ branches, baseSha = '' }, path) {
      const branch = encodeURIComponent(branches?.target.name ?? baseSha);
      return readFileText(`repos/${project}/contents/${encodePath(path)}?ref=${branch}`);
    },
    async findAddress(change, { path, side }) {
      const sha = await findSha(change, side);
      return `${origin}/${project}/raw/${sha}/${encodePath(path)}`;
    },
    async renderFile(change, version) {
      const path = await findFile(change, version);
      return (await askGithub({ path, isPage: true })).answer as string;
    },
  };
}
