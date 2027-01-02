import { describeAddress, type ChangeAddress } from '../lib/change-address';
import {
  askGitlab,
  fetchEveryPage,
  queryGitlab,
  readMergeRequest,
  readGitlabFile,
  type InMergeRequest,
} from './gitlab-api';
import { createGitlabDecision } from './gitlab-decision';
import { readGitlabPipeline } from './gitlab-pipeline';
import { readGitlabStatuses } from './gitlab-statuses';
import { createGitlabDiscussion, readAuthor, type GitlabAuthor } from './gitlab-threads';
import { encodePath } from './encode-path';
import { createFile } from './parse-patch';
import { REQUEST_LIMIT } from './types';
import type {
  Branch,
  Change,
  ChangedFile,
  ChangeSource,
  Discussion,
  FileVersion,
  OpenRequest,
} from './types';

interface GitlabFile {
  new_path: string;
  old_path: string;
  new_file: boolean;
  deleted_file: boolean;
  renamed_file: boolean;
  diff?: string;
  collapsed?: boolean;
  too_large?: boolean;
  generated_file?: boolean | null;
}

interface MergeRequest {
  title: string;
  author: GitlabAuthor | null;
  sourceBranch: string;
  targetBranch: string;
  sourceProject: { fullPath: string } | null;
  diffRefs: { baseSha: string; headSha: string; startSha: string };
  userPermissions: { createNote: boolean };
}

const MERGE_REQUEST_QUERY = `query ($project: ID!, $iid: String!) {
  project(fullPath: $project) {
    mergeRequest(iid: $iid) {
      title
      author { username name avatarUrl }
      sourceBranch
      targetBranch
      sourceProject { fullPath }
      diffRefs { baseSha headSha startSha }
      userPermissions { createNote }
    }
  }
}`;

const HIDDEN_DIFF_NOTE = 'GitLab does not send this change because it is too large.';

function readStatus(file: GitlabFile): ChangedFile['status'] {
  if (file.new_file) {
    return 'added';
  }
  if (file.deleted_file) {
    return 'deleted';
  }
  return file.renamed_file ? 'renamed' : 'modified';
}

const readFile = (file: GitlabFile) =>
  createFile({
    path: file.new_path,
    oldPath: file.old_path,
    status: readStatus(file),
    patch: file.diff ?? '',
    note: file.collapsed || file.too_large ? HIDDEN_DIFF_NOTE : '',
    isGenerated: file.generated_file === true,
  });

function readBranches({ origin, project }: ChangeAddress, request: MergeRequest) {
  const { sourceBranch, sourceProject, targetBranch, diffRefs } = request;
  const readBranch = (name: string, sha: string, owner?: string): Branch => ({
    name,
    url: owner && `${origin}/${owner}/-/tree/${encodePath(name)}`,
    sha,
    commitUrl: `${origin}/${project}/-/commit/${sha}`,
  });
  return {
    source: readBranch(sourceBranch, diffRefs.headSha, sourceProject?.fullPath),
    target: readBranch(targetBranch, diffRefs.baseSha, project),
  };
}

interface MergeRequestSource {
  address: ChangeAddress;
  requestUrl: string;
  discussion: Discussion;
}

async function loadMergeRequest(source: MergeRequestSource): Promise<Change> {
  const { address, requestUrl, discussion } = source;
  const { origin, project, id } = address;
  const [data, files, { threads }] = await Promise.all([
    queryGitlab<InMergeRequest<MergeRequest>>(origin, MERGE_REQUEST_QUERY, { project, iid: id }),
    fetchEveryPage<GitlabFile>(`${requestUrl}/diffs`),
    discussion.readThreads(),
  ]);
  const request = readMergeRequest(data);
  const { title, author, diffRefs, userPermissions } = request;
  return {
    title,
    reference: `!${id}`,
    author: readAuthor(author, origin),
    branches: readBranches(address, request),
    version: diffRefs,
    headSha: diffRefs.headSha,
    baseSha: diffRefs.baseSha,
    canComment: userPermissions.createNote,
    files: files.map(readFile),
    threads,
  };
}

async function loadCommit(commitUrl: string): Promise<Change> {
  const [commit, files] = await Promise.all([
    askGitlab<{ id: string; title: string; short_id: string; parent_ids: string[] }>(commitUrl),
    fetchEveryPage<GitlabFile>(`${commitUrl}/diff`),
  ]);
  return {
    title: commit.title,
    reference: commit.short_id,
    headSha: commit.id,
    baseSha: commit.parent_ids[0],
    canComment: false,
    files: files.map(readFile),
    threads: [],
  };
}

interface GitlabUser {
  name: string;
  username: string;
  avatar_url: string | null;
}

interface GitlabRequest {
  iid: number;
  title: string;
  author: GitlabUser;
  created_at: string;
  source_branch: string;
  draft: boolean;
}

async function listRequests(address: ChangeAddress, projectUrl: string) {
  const { origin, project } = address;
  const filter = `state=opened&order_by=created_at&per_page=${REQUEST_LIMIT}`;
  const [requests, me] = await Promise.all([
    askGitlab<GitlabRequest[]>(`${projectUrl}/merge_requests?${filter}`),
    // Without an account, nothing is mine
    askGitlab<GitlabUser>(`${origin}/api/v4/user`).catch(() => null),
  ]);
  return requests.map(({ iid, title, author, created_at: date, ...request }): OpenRequest => ({
    changeId: describeAddress({ ...address, kind: 'request', id: String(iid) }),
    reference: `!${iid}`,
    title,
    url: `${origin}/${project}/-/merge_requests/${iid}/diffs`,
    branch: request.source_branch,
    author: { name: author.name, username: author.username, picture: author.avatar_url ?? '' },
    date,
    isDraft: request.draft,
    isMine: author.username === me?.username,
  }));
}

type ProjectReader = Omit<ChangeSource, 'load' | 'readPipeline' | 'discussion' | 'decision'>;

function createProjectReader(address: ChangeAddress, projectUrl: string): ProjectReader {
  const { origin, project } = address;
  const findSha = (change: Change, { side }: FileVersion) =>
    (side === 'old' ? change.baseSha : change.headSha) ?? '';
  const findPage = (kind: 'raw' | 'blob', change: Change, version: FileVersion) =>
    `${origin}/${project}/-/${kind}/${findSha(change, version)}/${encodePath(version.path)}`;
  return {
    listRequests: () => listRequests(address, projectUrl),
    readStatuses: () => readGitlabStatuses(address),
    readFile: (change, version) =>
      readGitlabFile(projectUrl, version.path, findSha(change, version)),
    // The branch, and not the commit that GitLab gives: that one is where both parted
    readTargetFile: ({ branches, baseSha = '' }, path) =>
      readGitlabFile(projectUrl, path, encodeURIComponent(branches?.target.name ?? baseSha)),
    findAddress: async (change, version) => findPage('raw', change, version),
    // What the page of the file asks: unlike the API, it needs no account, and finds the pictures
    async renderFile(change, version) {
      const page = findPage('blob', change, version);
      const { html } = await askGitlab<{ html?: string }>(`${page}?format=json&viewer=rich`);
      if (html === undefined) {
        throw new Error('GitLab cannot show a preview of this file.');
      }
      return html;
    },
  };
}

export function createGitlabSource(address: ChangeAddress): ChangeSource {
  const { origin, project, kind, id } = address;
  const projectUrl = `${origin}/api/v4/projects/${encodeURIComponent(project)}`;
  const projectReader = createProjectReader(address, projectUrl);
  if (kind === 'commit') {
    return {
      load: () => loadCommit(`${projectUrl}/repository/commits/${id}`),
      ...projectReader,
    };
  }
  const requestUrl = `${projectUrl}/merge_requests/${id}`;
  const discussion = createGitlabDiscussion(address, projectUrl);
  return {
    load: () => loadMergeRequest({ address, requestUrl, discussion }),
    ...projectReader,
    readPipeline: () => readGitlabPipeline(address),
    discussion,
    decision: createGitlabDecision(address, requestUrl),
  };
}
