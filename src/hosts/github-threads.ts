import type { ChangeAddress } from '../lib/change-address';
import { askGithub, queryGithub, readEveryPage } from './ask-github';
import type { QueryVariables } from './github-api';
import { parsePatch } from './parse-patch';
import type { Comment, Discussion, Line, NewThread, Person, Reaction, Thread } from './types';
import { MAX_PEOPLE, OLD_CODE_CONTEXT } from './types';

type Side = 'LEFT' | 'RIGHT';

interface GithubComment {
  id: number;
  in_reply_to_id?: number;
  path: string;
  line: number | null;
  original_line: number | null;
  start_line?: number | null;
  start_side?: Side | null;
  side: Side;
  original_start_line?: number | null;
  subject_type?: 'line' | 'file';
  /** The part of the diff that it was written on, up to its line. */
  diff_hunk: string;
  user: { login: string; avatar_url: string } | null;
  body: string;
  body_html: string;
  created_at: string;
}

interface ReactionGroup {
  content: string;
  viewerHasReacted: boolean;
  reactors: { nodes: { login: string }[] };
}

interface CommentDetails {
  databaseId: number;
  id: string;
  viewerDidAuthor: boolean;
  viewerCanUpdate: boolean;
  viewerCanReact: boolean;
  reactionGroups: ReactionGroup[];
}

interface ThreadDetails {
  id: string;
  isResolved: boolean;
  viewerCanResolve: boolean;
  viewerCanUnresolve: boolean;
  comments: { nodes: CommentDetails[] };
}

interface DetailsData {
  viewer: { login: string };
  repository: {
    pullRequest: {
      reviewThreads: {
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: ThreadDetails[];
      };
    };
  };
}

const REACTIONS = [
  { content: 'THUMBS_UP', name: 'thumbsup', emoji: '👍' },
  { content: 'THUMBS_DOWN', name: 'thumbsdown', emoji: '👎' },
  { content: 'LAUGH', name: 'smile', emoji: '😄' },
  { content: 'HOORAY', name: 'tada', emoji: '🎉' },
  { content: 'CONFUSED', name: 'confused', emoji: '😕' },
  { content: 'HEART', name: 'heart', emoji: '❤️' },
  { content: 'ROCKET', name: 'rocket', emoji: '🚀' },
  { content: 'EYES', name: 'eyes', emoji: '👀' },
];

/** By the number that the other API gives to a comment, or to the first one of a thread. */
interface Details {
  me: string;
  threads: Map<string, ThreadDetails>;
  comments: Map<string, CommentDetails>;
}

const createDetails = (me: string, nodes: ThreadDetails[]): Details => ({
  me,
  threads: new Map(nodes.map((node) => [String(node.comments.nodes[0]?.databaseId), node])),
  comments: new Map(
    nodes.flatMap(({ comments }) => comments.nodes.map((node) => [String(node.databaseId), node])),
  ),
});

async function readDetails({ project, id }: ChangeAddress): Promise<Details> {
  const [owner = '', name = ''] = project.split('/');
  const nodes: ThreadDetails[] = [];
  let after: string | null = null;
  for (;;) {
    const variables: QueryVariables = { owner, name, number: Number(id), after };
    const data: DetailsData = await queryGithub('readDetails', variables);
    const { viewer, repository } = data;
    const { reviewThreads } = repository.pullRequest;
    nodes.push(...reviewThreads.nodes);
    if (!reviewThreads.pageInfo.hasNextPage) {
      return createDetails(viewer.login, nodes);
    }
    after = reviewThreads.pageInfo.endCursor;
  }
}

function readReactions(groups: ReactionGroup[], me: string): Reaction[] {
  return groups.flatMap(({ content, viewerHasReacted: isMine, reactors }) => {
    const known = REACTIONS.find((reaction) => reaction.content === content);
    const people = reactors.nodes.map(({ login }) => (login === me ? 'You' : login));
    return known && people.length > 0
      ? [{ name: known.name, emoji: known.emoji, people, isMine }]
      : [];
  });
}

const readRights = (details: CommentDetails | undefined, me: string) => ({
  canEdit: details !== undefined && details.viewerDidAuthor && details.viewerCanUpdate,
  canReact: details !== undefined && details.viewerCanReact,
  reactions: details ? readReactions(details.reactionGroups, me) : [],
});

const readComment = (comment: GithubComment, { me, comments }: Details): Comment => ({
  id: String(comment.id),
  author: { name: comment.user?.login ?? 'ghost', picture: comment.user?.avatar_url ?? '' },
  html: comment.body_html,
  text: comment.body,
  date: comment.created_at,
  // GitHub has no way to apply one from outside its own pages
  suggestions: [],
  ...readRights(comments.get(String(comment.id)), me),
});

const readSide = (side?: Side | null): Thread['side'] => (side === 'LEFT' ? 'old' : 'new');

const isOnWholeFile = (comment: GithubComment) => comment.subject_type === 'file';

function readPlace(
  first: GithubComment,
): Pick<Thread, 'path' | 'side' | 'line' | 'first' | 'isOutdated'> {
  return {
    path: first.path,
    side: readSide(first.side),
    line: isOnWholeFile(first) ? null : (first.line ?? first.original_line),
    first: first.start_line
      ? { side: readSide(first.start_side ?? first.side), line: first.start_line }
      : null,
    isOutdated: first.line === null && !isOnWholeFile(first),
  };
}

function readOldCode({ diff_hunk, original_line, original_start_line }: GithubComment) {
  const lines = parsePatch(diff_hunk).flatMap((hunk) => hunk.lines);
  const count = (original_line ?? 0) - (original_start_line ?? original_line ?? 0) + 1;
  return lines.slice(-count - OLD_CODE_CONTEXT);
}

function groupThreads(comments: GithubComment[], details: Details): Thread[] {
  const threads = Map.groupBy(comments, (comment) => comment.in_reply_to_id ?? comment.id);
  return [...threads.values()].flatMap((all) => {
    const [first] = all;
    if (!first) {
      return [];
    }
    const id = String(first.id);
    const thread = details.threads.get(id);
    return [
      {
        id,
        ...readPlace(first),
        readOldCode: async () => readOldCode(first),
        isResolved: thread?.isResolved ?? false,
        canResolve: thread ? thread.viewerCanResolve || thread.viewerCanUnresolve : false,
        comments: all.map((comment) => readComment(comment, details)),
      },
    ];
  });
}

const toPlace = ({ oldLine, newLine }: Line) =>
  newLine ? { side: 'RIGHT', line: newLine } : { side: 'LEFT', line: oldLine };

function toLines({ first, last }: NonNullable<NewThread['lines']>) {
  const { side, line } = toPlace(first);
  return { ...toPlace(last), ...(first !== last && { start_side: side, start_line: line }) };
}

// On GitHub, a suggestion always replaces every line of its thread: it has no numbers
const cleanText = (text: string) => text.replace(/^(`{3,}suggestion):-\d+\+\d+$/gm, '$1');

const readId = ({ answer }: { answer: unknown }) => String((answer as { id: number }).id);

type CommentWriter = Pick<Discussion, 'start' | 'reply' | 'editComment' | 'deleteComment'>;

function createCommentWriter({ project, id }: ChangeAddress): CommentWriter {
  const startUrl = `repos/${project}/pulls/${id}/comments`;
  const commentUrl = (comment: Comment) => `repos/${project}/pulls/comments/${comment.id}`;
  return {
    async start({ file, lines, text, version }) {
      const place = lines ? toLines(lines) : { subject_type: 'file' };
      const body = { body: cleanText(text), commit_id: version.headSha, path: file.path, ...place };
      return readId(await askGithub({ path: startUrl, method: 'POST', body }));
    },
    async reply(thread, text) {
      const path = `${startUrl}/${thread.id}/replies`;
      return readId(await askGithub({ path, method: 'POST', body: { body: cleanText(text) } }));
    },
    editComment: (_thread, comment, text) =>
      askGithub({ path: commentUrl(comment), method: 'PATCH', body: { body: cleanText(text) } }),
    deleteComment: (_thread, comment) => askGithub({ path: commentUrl(comment), method: 'DELETE' }),
  };
}

function createThreadReader(address: ChangeAddress) {
  const url = `repos/${address.project}/pulls/${address.id}/comments`;
  const none = createDetails('', []);
  let details = none;
  return {
    async readThreads(): Promise<Thread[]> {
      const [comments, latestDetails] = await Promise.all([
        readEveryPage<GithubComment>(url),
        // Without a token there are none, and the review still reads
        readDetails(address).catch(() => none),
      ]);
      details = latestDetails;
      return groupThreads(comments, details);
    },
    findThreadId: ({ id }: Thread) => details.threads.get(id)?.id ?? '',
    findCommentId: ({ id }: Comment) => details.comments.get(id)?.id ?? '',
  };
}

async function preview(project: string, text: string) {
  const body = { text: cleanText(text), mode: 'gfm', context: project };
  const { answer } = await askGithub({ path: 'markdown', method: 'POST', body, isPage: true });
  return answer as string;
}

interface PeopleData {
  repository: {
    mentionableUsers: { nodes: { login: string; name: string | null; avatarUrl: string }[] };
  };
}

async function findPeople(project: string, search: string): Promise<Person[]> {
  const [owner = '', name = ''] = project.split('/');
  const variables = { owner, name, search, count: MAX_PEOPLE };
  const { repository } = await queryGithub<PeopleData>('findPeople', variables);
  return repository.mentionableUsers.nodes.map((user) => ({
    username: user.login,
    name: user.name || user.login,
    picture: user.avatarUrl,
  }));
}

export function createGithubDiscussion(address: ChangeAddress) {
  const { project, id } = address;
  const { readThreads, findThreadId, findCommentId } = createThreadReader(address);
  const discussion: Discussion = {
    ...createCommentWriter(address),
    async readThreads() {
      const [{ answer }, threads] = await Promise.all([
        askGithub({ path: `repos/${project}/pulls/${id}` }),
        readThreads(),
      ]);
      return { threads, headSha: (answer as { head: { sha: string } }).head.sha };
    },
    setResolved: (thread, isResolved) =>
      queryGithub(isResolved ? 'resolve' : 'reopen', { id: findThreadId(thread) }),
    toggleReaction(comment, name) {
      const isMine = comment.reactions.some((one) => one.name === name && one.isMine);
      const { content = '' } = REACTIONS.find((reaction) => reaction.name === name) ?? {};
      return queryGithub(isMine ? 'takeBack' : 'react', { id: findCommentId(comment), content });
    },
    preview: (text) => preview(project, text),
    findPeople: (search) => findPeople(project, search),
    applySuggestion: () =>
      Promise.reject(new Error('GitHub only applies suggestions from its own page.')),
  };
  return { discussion, readThreads };
}
