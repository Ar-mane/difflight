import type { ChangeAddress } from '../lib/change-address';
import {
  askGitlab,
  fetchEveryPage,
  queryGitlab,
  readGitlabFile,
  readMergeRequest,
  type InMergeRequest,
} from './gitlab-api';
import type {
  Comment,
  Discussion,
  Line,
  NewThread,
  Person,
  Reaction,
  Thread,
  ThreadList,
} from './types';
import { MAX_PEOPLE, OLD_CODE_CONTEXT } from './types';

export interface GitlabAuthor {
  username: string;
  name: string;
  avatarUrl: string | null;
}

interface GitlabPosition {
  newPath: string | null;
  oldPath: string | null;
  newLine: number | null;
  oldLine: number | null;
  diffRefs: { baseSha: string; headSha: string };
}

interface GitlabReaction {
  name: string;
  emoji: string;
  user: { username: string; name: string };
}

interface GitlabNote {
  id: string;
  system: boolean;
  body: string;
  bodyHtml: string;
  createdAt: string;
  author: GitlabAuthor | null;
  userPermissions: { adminNote: boolean; awardEmoji: boolean };
  awardEmoji: { nodes: GitlabReaction[] };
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

interface LineRangeEnd {
  type?: 'old' | 'new' | null;
  old_line?: number | null;
  new_line?: number | null;
}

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
    line_range?: { start: LineRangeEnd } | null;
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
              userPermissions { adminNote awardEmoji }
              awardEmoji { nodes { name emoji user { username name } } }
              position { newPath oldPath newLine oldLine diffRefs { baseSha headSha } }
            }
          }
        }
      }
    }
  }
}`;

const TOGGLE_REACTION_QUERY = `mutation ($id: AwardableID!, $name: String!) {
  awardEmojiToggle(input: { awardableId: $id, name: $name }) { errors }
}`;

// "gid://gitlab/DiffNote/12" is 12 for the older API
const readId = (id: string) => id.slice(id.lastIndexOf('/') + 1);

interface Reading {
  origin: string;
  projectUrl: string;
  headSha: string;
  username?: string;
  details: Map<string, NoteDetails>;
}

// GitLab sends short addresses, such as "/uploads/…", for its own pictures
export const readAuthor = (author: GitlabAuthor | null, origin: string) => ({
  name: author?.name ?? 'Deleted user',
  picture: author?.avatarUrl ? new URL(author.avatarUrl, origin).href : '',
});

// The review draws them itself, with what they replace
function removeSuggestions(html: string) {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  body.querySelectorAll('pre.language-suggestion').forEach((block) => block.remove());
  return body.innerHTML;
}

function readReactions(reactions: GitlabReaction[], username?: string): Reaction[] {
  return [...Map.groupBy(reactions, ({ name }) => name)].map(([name, same]) => ({
    name,
    // The emojis that a team made itself are only pictures
    emoji: same[0]?.emoji || `:${name}:`,
    people: same.map(({ user }) => (user.username === username ? 'You' : user.name)),
    isMine: same.some(({ user }) => user.username === username),
  }));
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
    reactions: readReactions(note.awardEmoji.nodes, username),
    canReact: note.userPermissions.awardEmoji,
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

function findRangeStart(start: LineRangeEnd, lastSide: Thread['side']): Thread['first'] {
  // An unchanged line has both numbers: the one of the last line's side is easier to compare
  const side = start[`${lastSide}_line`] ? lastSide : (start.type ?? lastSide);
  const line = start[`${side}_line`];
  return line ? { side, line } : null;
}

function readFirst(note: GitlabNote, last: Place, { details }: Reading): Thread['first'] {
  const range = details.get(readId(note.id))?.position?.line_range;
  const first = range ? findRangeStart(range.start, last.side) : null;
  return first?.side === last.side && first.line === last.line ? null : first;
}

async function readOldCode(
  { newPath, oldPath, diffRefs }: GitlabPosition,
  { side, line, first }: Pick<Thread, 'side' | 'line' | 'first'>,
  projectUrl: string,
): Promise<Line[]> {
  const [path, sha] = side === 'new' ? [newPath, diffRefs.headSha] : [oldPath, diffRefs.baseSha];
  const last = line ?? 0;
  const start = (first?.side === side ? first.line : last) - OLD_CODE_CONTEXT;
  const text = await readGitlabFile(projectUrl, path ?? '', sha);
  return text
    .split(/\r?\n/)
    .slice(Math.max(start - 1, 0), last)
    .map((content, index) => {
      const number = Math.max(start, 1) + index;
      const position = { old: number, new: number };
      return { kind: 'same', text: content, oldLine: number, newLine: number, position };
    });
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
  const { position } = first;
  const place = readPlace(position, reading.headSha);
  const lines = { ...place, first: readFirst(first, place, reading) };
  return [
    {
      id: readId(id),
      ...lines,
      readOldCode: () => readOldCode(position, lines, reading.projectUrl),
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
    const { diffRefs, discussions } = readMergeRequest(data);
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

async function readThreads(address: ChangeAddress, projectUrl: string): Promise<ThreadList> {
  const [{ nodes, headSha, username }, notes] = await Promise.all([
    fetchDiscussions(address),
    fetchDetails(`${projectUrl}/merge_requests/${address.id}`),
  ]);
  const details = new Map(notes.map((note) => [String(note.id), note]));
  const reading = { origin: address.origin, projectUrl, headSha, username, details };
  return { threads: nodes.flatMap((node) => readThread(node, reading)), headSha };
}

const toLineNumbers = ({ oldLine, newLine }: Line) => ({
  ...(oldLine && { old_line: oldLine }),
  ...(newLine && { new_line: newLine }),
});

const toRangeEnd = (line: Line) => ({
  type: line.kind === 'removed' ? 'old' : 'new',
  ...toLineNumbers(line),
});

const toLinePosition = ({ first, last }: NonNullable<NewThread['lines']>) => ({
  position_type: 'text',
  ...toLineNumbers(last),
  ...(first !== last && {
    line_range: { start: toRangeEnd(first), end: toRangeEnd(last) },
  }),
});

const toPosition = ({ file, lines, version }: NewThread) => ({
  base_sha: version.baseSha,
  start_sha: version.startSha,
  head_sha: version.headSha,
  old_path: file.oldPath,
  new_path: file.path,
  ...(lines ? toLinePosition(lines) : { position_type: 'file' }),
});

async function toggleReaction(origin: string, commentId: string, name: string) {
  const variables = { id: `gid://gitlab/Note/${commentId}`, name };
  const { awardEmojiToggle: result } = await queryGitlab<{
    awardEmojiToggle: { errors: string[] };
  }>(origin, TOGGLE_REACTION_QUERY, variables);
  const [error] = result.errors;
  if (error) {
    throw new Error(error);
  }
}

async function preview({ origin, project }: ChangeAddress, text: string) {
  const { html } = await askGitlab<{ html: string }>(`${origin}/api/v4/markdown`, {
    method: 'POST',
    body: { text, project, gfm: true },
  });
  return html;
}

async function findPeople(projectUrl: string, search: string): Promise<Person[]> {
  const query = `search=${encodeURIComponent(search)}&per_page=${MAX_PEOPLE}`;
  const people = await askGitlab<{ username: string; name: string; avatar_url: string | null }[]>(
    `${projectUrl}/users?${query}`,
  );
  return people.map(({ username, name, avatar_url: picture }) => ({
    username,
    name,
    picture: picture ?? '',
  }));
}

export function createGitlabDiscussion(address: ChangeAddress, projectUrl: string): Discussion {
  const requestUrl = `${projectUrl}/merge_requests/${address.id}`;
  const url = `${requestUrl}/discussions`;
  const noteUrl = (thread: Thread, comment: Comment) => `${url}/${thread.id}/notes/${comment.id}`;
  return {
    readThreads: () => readThreads(address, projectUrl),
    async start(thread) {
      const { notes = [] } = await askGitlab<{ notes?: { id: number }[] }>(url, {
        method: 'POST',
        body: { body: thread.text, position: toPosition(thread) },
      });
      return notes[0] && String(notes[0].id);
    },
    async reply({ id }, text) {
      const note = await askGitlab<{ id?: number }>(`${url}/${id}/notes`, {
        method: 'POST',
        body: { body: text },
      });
      return note.id === undefined ? undefined : String(note.id);
    },
    setResolved: ({ id }, isResolved) =>
      askGitlab(`${url}/${id}`, { method: 'PUT', body: { resolved: isResolved } }),
    editComment: (thread, comment, text) =>
      askGitlab(noteUrl(thread, comment), { method: 'PUT', body: { body: text } }),
    deleteComment: (thread, comment) => askGitlab(noteUrl(thread, comment), { method: 'DELETE' }),
    toggleReaction: ({ id }, name) => toggleReaction(address.origin, id, name),
    preview: (text) => preview(address, text),
    findPeople: (search) => findPeople(projectUrl, search),
    applySuggestion: ({ id }) =>
      askGitlab(`${address.origin}/api/v4/suggestions/${id}/apply`, { method: 'PUT' }),
  };
}
