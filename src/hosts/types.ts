/** The one shape that every site is turned into. The review screen knows nothing else. */
export interface Change {
  title: string;
  reference: string;
  branches: string;
  files: ChangedFile[];
  threads: Thread[];
  /** The last commit on screen. */
  headSha: string;
  canComment: boolean;
  /** The commits on screen, for the sites that need them to place a comment or an approval. */
  version?: Version;
}

export interface Version {
  baseSha: string;
  headSha: string;
  startSha: string;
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
  canResolve: boolean;
  comments: Comment[];
}

export interface ThreadList {
  threads: Thread[];
  /** The last commit of the change now. */
  headSha: string;
}

export interface Comment {
  id: string;
  author: { name: string; picture: string };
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

/** What a site has to offer. Without `discussion` or `decision`, the review only reads. */
export interface ChangeSource {
  load: () => Promise<Change>;
  /** A whole file, as it is after the change. */
  readFile: (change: Change, path: string) => Promise<string>;
  discussion?: Discussion;
  decision?: Decision;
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
  /** Adds a commit to the change. */
  applySuggestion: (suggestion: Suggestion) => Promise<unknown>;
}

export interface NewThread {
  file: ChangedFile;
  /** The first line, for a thread on several of them. */
  firstLine: Line;
  line: Line;
  text: string;
  version: Version;
}

export interface Decision {
  read: () => Promise<DecisionState>;
  approve: (change: Change) => Promise<unknown>;
  revokeApproval: () => Promise<unknown>;
  requestChanges: () => Promise<unknown>;
}

export interface DecisionState {
  state: string;
  canApprove: boolean;
  isApproved: boolean;
  canRequestChanges: boolean;
  hasRequestedChanges: boolean;
}
