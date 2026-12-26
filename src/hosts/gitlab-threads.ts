import type { ChangeAddress } from '../lib/change-address';
import { askGitlab, fetchEveryPage, queryGitlab, type InMergeRequest } from './gitlab-api';
import type { Comment, Discussion, Line, NewThread, Thread } from './types';

interface GitlabAuthor {
  username: string;
  name: string;
  avatarUrl: string | null;
}

interface GitlabPosition {
  newPath: string | null;
  oldPath: string | null;
  newLine: number | null;
  oldLine: number | null;
  diffRefs: { headSha: string };
}

interface GitlabNote {
  id: string;
  system: boolean;
  body: string;
  bodyHtml: string;
  createdAt: string;
  author: GitlabAuthor | null;
  userPermissions: { adminNote: boolean };
  position: GitlabPosition | null;
}

interface GitlabDiscussion {
  id: string;
  resolved: boolean;
  userPermissions: { resolveNote: boolean };
  notes: { nodes: GitlabNote[] };
}

type ThreadsData = InMergeRequest<{
  diffRefs: { headSha: string };
  discussions: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: GitlabDiscussion[];
  };
}> & { currentUser: { username: string } | null };

// What only the older API of GitLab tells about a comment
interface NoteDetails {
  id: number;
  suggestions?: {
    id: number;
    from_content: string;
    to_content: string;
    applied: boolean;
    appliable: boolean;
  }[];
  position?: {
    line_range?: { start: { old_line?: number | null; new_line?: number | null } } | null;
  };
}

const THREADS_QUERY = `query ($project: ID!, $iid: String!, $after: String) {
  currentUser { username }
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
              id
              system
              body
              bodyHtml
              createdAt
              author { username name avatarUrl }
              userPermissions { adminNote }
              position { newPath oldPath newLine oldLine diffRefs { headSha } }
            }
          }
        }
      }
    }
  }
}`;

// "gid://gitlab/DiffNote/12" is 12 for the older API
const readId = (id: string) => id.slice(id.lastIndexOf('/') + 1);

interface Reading {
  origin: string;
  headSha: string;
  username?: string;
  details: Map<string, NoteDetails>;
}

// GitLab sends short addresses, such as "/uploads/…", for its own pictures
const readAuthor = (author: GitlabAuthor | null, origin: string) => ({
  name: author?.name ?? 'Deleted user',
  picture: author?.avatarUrl ? new URL(author.avatarUrl, origin).href : '',
});

// The review draws them itself, with what they replace
function removeSuggestions(html: string) {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  body.querySelectorAll('pre.language-suggestion').forEach((block) => block.remove());
  return body.innerHTML;
}

function readComment(note: GitlabNote, { origin, username, details }: Reading): Comment {
  const id = readId(note.id);
  const suggestions = details.get(id)?.suggestions ?? [];
  return {
    id,
    author: readAuthor(note.author, origin),
    html: suggestions.length > 0 ? removeSuggestions(note.bodyHtml) : note.bodyHtml,
    text: note.body,
    date: note.createdAt,
    canEdit: note.userPermissions.adminNote && note.author?.username === username,
    suggestions: suggestions.map((suggestion) => ({
      id: String(suggestion.id),
      removed: suggestion.from_content,
      added: suggestion.to_content,
      isApplied: suggestion.applied,
      canApply: suggestion.appliable,
    })),
  };
}

type Place = Pick<Thread, 'path' | 'side' | 'line' | 'isOutdated'>;

function readPlace(position: GitlabPosition, headSha: string): Place {
  const { newPath, oldPath, newLine, oldLine, diffRefs } = position;
  return {
    path: newPath ?? oldPath ?? '',
    side: newLine ? 'new' : 'old',
    line: newLine ?? oldLine,
    isOutdated: diffRefs.headSha !== headSha,
  };
}

function readFirstLine(note: GitlabNote, { side, line }: Place, { details }: Reading) {
  const start = details.get(readId(note.id))?.position?.line_range?.start;
  const firstLine = start?.[`${side}_line`] ?? null;
  return firstLine === line ? null : firstLine;
}

function readThread(discussion: GitlabDiscussion, reading: Reading): Thread[] {
  const { id, resolved, userPermissions, notes } = discussion;
  const [first] = notes.nodes;
  const comments = notes.nodes.filter(({ system }) => !system);
  // Without a place, it is about the whole merge request. Without a comment, only notes that
  // GitLab wrote itself are left.
  if (!first?.position || comments.length === 0) {
    return [];
  }
  const place = readPlace(first.position, reading.headSha);
  return [
    {
      id: readId(id),
      ...place,
      firstLine: readFirstLine(first, place, reading),
      isResolved: resolved,
      canResolve: userPermissions.resolveNote,
      comments: comments.map((note) => readComment(note, reading)),
    },
  ];
}

async function fetchDiscussions({ origin, project, id }: ChangeAddress) {
  const nodes: GitlabDiscussion[] = [];
  let after: string | null = null;
  for (;;) {
    const variables: Record<string, string | null> = { project, iid: id, after };
    const data: ThreadsData = await queryGitlab(origin, THREADS_QUERY, variables);
    const { diffRefs, discussions } = data.project.mergeRequest;
    nodes.push(...discussions.nodes);
    if (!discussions.pageInfo.hasNextPage) {
      return { nodes, headSha: diffRefs.headSha, username: data.currentUser?.username };
    }
    after = discussions.pageInfo.endCursor;
  }
}

// GitLab refuses them to who is not signed in, and the review works without
const fetchDetails = (requestUrl: string) =>
  fetchEveryPage<NoteDetails>(`${requestUrl}/notes`).catch(() => []);

async function readThreads(address: ChangeAddress, requestUrl: string): Promise<Thread[]> {
  const [{ nodes, headSha, username }, notes] = await Promise.all([
    fetchDiscussions(address),
    fetchDetails(requestUrl),
  ]);
  const details = new Map(notes.map((note) => [String(note.id), note]));
  const reading = { origin: address.origin, headSha, username, details };
  return nodes.flatMap((node) => readThread(node, reading));
}

const toLineNumbers = ({ oldLine, newLine }: Line) => ({
  ...(oldLine && { old_line: oldLine }),
  ...(newLine && { new_line: newLine }),
});

const toRangeEnd = (line: Line) => ({
  type: line.kind === 'removed' ? 'old' : 'new',
  ...toLineNumbers(line),
});

const toPosition = ({ file, firstLine, line, version }: NewThread) => ({
  position_type: 'text',
  base_sha: version.baseSha,
  start_sha: version.startSha,
  head_sha: version.headSha,
  old_path: file.oldPath,
  new_path: file.path,
  ...toLineNumbers(line),
  ...(firstLine !== line && {
    line_range: { start: toRangeEnd(firstLine), end: toRangeEnd(line) },
  }),
});

export function createGitlabDiscussion(address: ChangeAddress, projectUrl: string): Discussion {
  const requestUrl = `${projectUrl}/merge_requests/${address.id}`;
  const url = `${requestUrl}/discussions`;
  const noteUrl = (thread: Thread, comment: Comment) => `${url}/${thread.id}/notes/${comment.id}`;
  return {
    readThreads: () => readThreads(address, requestUrl),
    start: (thread) =>
      askGitlab(url, {
        method: 'POST',
        body: { body: thread.text, position: toPosition(thread) },
      }),
    reply: ({ id }, text) =>
      askGitlab(`${url}/${id}/notes`, { method: 'POST', body: { body: text } }),
    setResolved: ({ id }, isResolved) =>
      askGitlab(`${url}/${id}`, { method: 'PUT', body: { resolved: isResolved } }),
    editComment: (thread, comment, text) =>
      askGitlab(noteUrl(thread, comment), { method: 'PUT', body: { body: text } }),
    deleteComment: (thread, comment) => askGitlab(noteUrl(thread, comment), { method: 'DELETE' }),
    applySuggestion: ({ id }) =>
      askGitlab(`${address.origin}/api/v4/suggestions/${id}/apply`, { method: 'PUT' }),
  };
}
