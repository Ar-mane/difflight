/** The one shape that every site is turned into. The review screen knows nothing else. */
export interface Change {
  title: string;
  reference: string;
  /** Who asks for the review. A commit has none, and no branches either. */
  author?: Author;
  branches?: { source: Branch; target: Branch };
  files: ChangedFile[];
  threads: Thread[];
  /** The last commit on screen. */
  headSha: string;
  /** The commit it is compared with. A site may only tell where the target branch is now. */
  baseSha?: string;
  targetSha?: string;
  canComment: boolean;
  /** What to do to comment, when it is up to the user. */
  commentHint?: string;
  /** The commits on screen, for the sites that need them to place a comment or an approval. */
  version?: Version;
}

export interface Author {
  name: string;
  picture: string;
}

export interface Person {
  username: string;
  name: string;
  picture: string;
}

export interface Version {
  baseSha: string;
  headSha: string;
  startSha: string;
}

export interface Branch {
  name: string;
  /** Missing when the user cannot see the project it comes from. */
  url?: string;
  sha: string;
  commitUrl: string;
}

export interface ChangedFile {
  path: string;
  oldPath: string;
  name: string;
  folder: string;
  status: 'added' | 'deleted' | 'renamed' | 'modified';
  patch: string;
  hunks: Hunk[];
  /** Why there is nothing to show, when there is a reason. */
  note: string;
  isGenerated: boolean;
  added: number;
  removed: number;
}

export interface Hunk {
  context: string;
  lines: Line[];
}

export interface Line {
  kind: 'added' | 'removed' | 'same';
  text: string;
  oldLine: number | null;
  newLine: number | null;
  /** Where it is on both sides: a line that one side does not have comes before this number. */
  position: { old: number; new: number };
}

export interface Thread {
  id: string;
  path: string;
  side: 'old' | 'new';
  line: number | null;
  /** For a thread on several lines: `line` is the last one. */
  first: { side: 'old' | 'new'; line: number } | null;
  isResolved: boolean;
  isOutdated: boolean;
  /** The lines it was about, up to the last one, when the change does not have them any more. */
  readOldCode: () => Promise<Line[]>;
  canResolve: boolean;
  comments: Comment[];
}

/** How many lines come before the ones that an outdated thread was about. */
export const OLD_CODE_CONTEXT = 2;

export interface ThreadList {
  threads: Thread[];
  /** The last commit of the change now. */
  headSha: string;
}

export interface Comment {
  id: string;
  author: Author;
  html: string;
  /** As it was written, for the comments that the user can change. */
  text: string;
  date: string;
  canEdit: boolean;
  suggestions: Suggestion[];
  reactions: Reaction[];
  canReact: boolean;
}

/** An emoji that people put on a comment. */
export interface Reaction {
  name: string;
  emoji: string;
  /** The user is “You”. */
  people: string[];
  isMine: boolean;
}

export interface Suggestion {
  id: string;
  removed: string;
  added: string;
  isApplied: boolean;
  canApply: boolean;
}

/** How many people are proposed at once. */
export const MAX_PEOPLE = 8;

/** The sites give at most this many at once. */
export const REQUEST_LIMIT = 100;

/** An open merge request or pull request. */
export interface OpenRequest {
  /** From `describeAddress`. */
  changeId: string;
  reference: string;
  title: string;
  url: string;
  branch: string;
  author: { name: string; username: string; picture: string };
  /** Of its creation. */
  date: string;
  isDraft: boolean;
  isMine: boolean;
}

/** Where the review of an open request stands. */
export interface RequestStatus {
  decision: 'approved' | 'changes' | 'pending';
  threadCount: number;
  openThreadCount: number;
  hasConflicts: boolean;
}

/** The automatic checks of a request. */
export interface Pipeline {
  state: 'passed' | 'failed' | 'running' | 'queued' | 'stopped';
  /** In the words of the site. */
  details: string;
  url: string;
}

/** What a site has to offer. Without `discussion` or `decision`, the review only reads. */
export interface ChangeSource {
  load: () => Promise<Change>;
  /** What is open in the project, the most recent first. */
  listRequests: () => Promise<OpenRequest[]>;
  /** By reference, for the same ones. */
  readStatuses: () => Promise<Map<string, RequestStatus>>;
  /** The text of a whole file. */
  readFile: (change: Change, version: FileVersion) => Promise<string>;
  /** The text of a file of the project, where the change wants to go. */
  readTargetFile: (change: Change, path: string) => Promise<string>;
  /** The page address of a whole file. */
  findAddress: (change: Change, version: FileVersion) => Promise<string>;
  /** The HTML that the site makes of a Markdown file. */
  renderFile: (change: Change, version: FileVersion) => Promise<string>;
  /** The last one of the request, if there is one. */
  readPipeline?: (change: Change) => Promise<Pipeline | null>;
  discussion?: Discussion;
  decision?: Decision;
}

/** A file before or after the change. */
export interface FileVersion {
  path: string;
  side: 'old' | 'new';
}

export interface Discussion {
  readThreads: () => Promise<ThreadList>;
  /** Gives the id of the new comment, if the site made one. */
  start: (thread: NewThread) => Promise<string | undefined>;
  reply: (thread: Thread, text: string) => Promise<string | undefined>;
  setResolved: (thread: Thread, isResolved: boolean) => Promise<unknown>;
  editComment: (thread: Thread, comment: Comment, text: string) => Promise<unknown>;
  deleteComment: (thread: Thread, comment: Comment) => Promise<unknown>;
  /** Adds the reaction of the user, or takes it away. */
  toggleReaction: (comment: Comment, name: string) => Promise<unknown>;
  /** The HTML that the site makes of a comment. */
  preview: (text: string) => Promise<string>;
  /** Who can be named in a comment. */
  findPeople: (search: string) => Promise<Person[]>;
  /** Adds a commit to the change. */
  applySuggestion: (suggestion: Suggestion) => Promise<unknown>;
}

export interface NewThread {
  file: ChangedFile;
  /** Both are the same for a single line. Missing for a thread on the whole file. */
  lines?: { first: Line; last: Line };
  text: string;
  version: Version;
}

export interface Decision {
  read: (change: Change) => Promise<DecisionState>;
  /** Fails when there are newer commits than the ones on screen. */
  approve: (change: Change) => Promise<unknown>;
  revokeApproval: () => Promise<unknown>;
  /** The author is told what has to change. */
  requestChanges: (change: Change, text: string) => Promise<unknown>;
}

/** What the user answered, and why the site would refuse another answer: empty when it would not. */
export interface DecisionState {
  isApproved: boolean;
  hasRequestedChanges: boolean;
  /** To approve, or to take the approval back. */
  approvalRefusal: string;
  requestRefusal: string;
}

export const NEWER_COMMITS = 'New commits arrived: reload the page';
