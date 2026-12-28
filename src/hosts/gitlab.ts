import type { ChangeAddress } from '../lib/change-address';
import {
  askGitlab,
  fetchEveryPage,
  queryGitlab,
  readMergeRequest,
  readGitlabText,
  type InMergeRequest,
} from './gitlab-api';
import { createGitlabDecision } from './gitlab-decision';
import { createGitlabDiscussion } from './gitlab-threads';
import { createFile } from './parse-patch';
import type { Change, ChangedFile, ChangeSource, Discussion } from './types';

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

type MergeRequestData = InMergeRequest<{
  title: string;
  sourceBranch: string;
  targetBranch: string;
  diffRefs: { baseSha: string; headSha: string; startSha: string };
  userPermissions: { createNote: boolean };
}>;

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

interface MergeRequestSource {
  address: ChangeAddress;
  requestUrl: string;
  discussion: Discussion;
}

async function loadMergeRequest(source: MergeRequestSource): Promise<Change> {
  const { address, requestUrl, discussion } = source;
  const { origin, project, id } = address;
  const [data, files, { threads }] = await Promise.all([
    queryGitlab<MergeRequestData>(origin, MERGE_REQUEST_QUERY, { project, iid: id }),
    fetchEveryPage<GitlabFile>(`${requestUrl}/diffs`),
    discussion.readThreads(),
  ]);
  const { title, sourceBranch, targetBranch, diffRefs, userPermissions } = readMergeRequest(data);
  return {
    title,
    reference: `!${id}`,
    branches: `${sourceBranch} → ${targetBranch}`,
    version: diffRefs,
    headSha: diffRefs.headSha,
    canComment: userPermissions.createNote,
    files: files.map(readFile),
    threads,
  };
}

async function loadCommit(commitUrl: string): Promise<Change> {
  const [commit, files] = await Promise.all([
    askGitlab<{ id: string; title: string; short_id: string }>(commitUrl),
    fetchEveryPage<GitlabFile>(`${commitUrl}/diff`),
  ]);
  return {
    title: commit.title,
    reference: commit.short_id,
    headSha: commit.id,
    branches: '',
    canComment: false,
    files: files.map(readFile),
    threads: [],
  };
}

export function createGitlabSource(address: ChangeAddress): ChangeSource {
  const { origin, project, kind, id } = address;
  const projectUrl = `${origin}/api/v4/projects/${encodeURIComponent(project)}`;
  const readFileText = ({ headSha }: Change, path: string) =>
    readGitlabText(`${projectUrl}/repository/files/${encodeURIComponent(path)}/raw?ref=${headSha}`);
  if (kind === 'commit') {
    return {
      load: () => loadCommit(`${projectUrl}/repository/commits/${id}`),
      readFile: readFileText,
    };
  }
  const requestUrl = `${projectUrl}/merge_requests/${id}`;
  const discussion = createGitlabDiscussion(address, projectUrl);
  return {
    load: () => loadMergeRequest({ address, requestUrl, discussion }),
    readFile: readFileText,
    discussion,
    decision: createGitlabDecision(address, requestUrl),
  };
}
