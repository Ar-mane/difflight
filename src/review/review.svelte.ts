import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import type {
  Change,
  ChangeSource,
  Comment,
  Hunk,
  NewThread,
  Suggestion,
  Thread,
} from '../hosts/types';
import { cleanSettings, loadState } from '../lib/settings';
import { readDrafts, saveDraft, type Draft } from './drafts';
import { revealLines, type Direction } from './hidden-lines';
import { findQuickReason } from './quick-look';
import { buildReviewTree, QUICK_LOOK_PATH, type Folder, type ReviewFile } from './review-tree';
import { readReviewedKeys, reviewKeyOf, saveReviewed } from './reviewed-files';

export type Layout = 'unified' | 'split';

const LAYOUT_STORAGE_KEY = 'difflight-layout';
const readLayout = (): Layout =>
  localStorage.getItem(LAYOUT_STORAGE_KEY) === 'split' ? 'split' : 'unified';

export const replyPlaceOf = ({ id }: Thread) => `reply:${id}`;
export const editPlaceOf = ({ id }: Comment) => `edit:${id}`;

// As on the screen: those of an older version come first
const compareThreads = (one: Thread, other: Thread) =>
  Number(other.isOutdated) - Number(one.isOutdated) || (one.line ?? 0) - (other.line ?? 0);

const findFileToReview = (files: ReviewFile[]) =>
  files.find((file) => !file.isReviewed && !file.quickReason) ??
  files.find((file) => !file.isReviewed);

/** Everything the review screen shows, and everything the user can do there. */
export class Review {
  change = $state.raw<Change | null>(null);
  error = $state('');
  settings = $state.raw(cleanSettings());
  layout = $state(readLayout());
  filter = $state('');
  currentPath = $state('');
  readonly foldedFolders = new SvelteSet([QUICK_LOOK_PATH]);
  /** What is being written, by place: it survives a change of file, and a reload. */
  readonly drafts: SvelteMap<string, Draft>;
  /** The lines of the files that were read whole. */
  readonly texts = new SvelteMap<string, string[]>();
  /** Where the screen must go next. The part concerned clears it once it is there. */
  placeToFocus = $state('');
  threadToShow = $state('');

  #threads = $state.raw<Thread[]>([]);
  #reviewedKeys = $state.raw(readReviewedKeys());
  #lastThreadId = '';
  readonly #revealedHunks = new SvelteMap<string, Hunk[]>();

  // Apart from what is reviewed, so that ticking a file does not draw its diff again
  #contents = $derived(
    (this.change?.files ?? []).map((file) => {
      const threads = this.#threads.filter(({ path }) => path === file.path).sort(compareThreads);
      return {
        ...file,
        hunks: this.#revealedHunks.get(file.path) ?? file.hunks,
        threads,
        reviewKey: reviewKeyOf(this.id, file),
        openThreadCount: threads.filter(({ isResolved }) => !isResolved).length,
        // Someone had something to say about it: it deserves a real look
        quickReason: threads.length > 0 ? null : findQuickReason(file),
      };
    }),
  );
  openFile = $derived(this.#contents.find(({ path }) => path === this.currentPath));

  files: ReviewFile[] = $derived(
    this.#contents.map((file) => ({
      ...file,
      isReviewed: this.#reviewedKeys.has(file.reviewKey),
    })),
  );
  isOpenFileReviewed = $derived(
    this.openFile !== undefined && this.#reviewedKeys.has(this.openFile.reviewKey),
  );

  constructor(
    readonly id: string,
    readonly source: ChangeSource,
  ) {
    this.drafts = new SvelteMap(readDrafts(id));
  }

  async load() {
    try {
      const change = await this.source.load();
      this.#threads = change.threads;
      this.change = change;
      const firstFile = findFileToReview(this.files) ?? this.files[0];
      if (firstFile) {
        this.open(firstFile);
      }
    } catch (error) {
      this.error = (error as Error).message;
    }
  }

  followSettings = async () => {
    ({ settings: this.settings } = await loadState());
  };

  findTree(): Folder {
    const filter = this.filter.trim().toLowerCase();
    return buildReviewTree(this.files.filter(({ path }) => path.toLowerCase().includes(filter)));
  }

  // A folded folder must not hide what the user searches
  isFolded = (folder: Folder) => !this.filter.trim() && this.foldedFolders.has(folder.path);

  toggleFolder({ path }: Folder) {
    if (!this.foldedFolders.delete(path)) {
      this.foldedFolders.add(path);
    }
  }

  open({ path, quickReason }: ReviewFile) {
    this.currentPath = path;
    const hidingFolders = [...this.foldedFolders].filter(
      (folder) => path.startsWith(folder) || (quickReason && folder === QUICK_LOOK_PATH),
    );
    hidingFolders.forEach((folder) => this.foldedFolders.delete(folder));
  }

  // The order of the tree, not the one of the site
  openNeighbour(step: 1 | -1) {
    const { files } = buildReviewTree(this.files);
    const index = files.findIndex(({ path }) => path === this.currentPath);
    const neighbour = files[index + step];
    if (neighbour) {
      this.open(neighbour);
    }
  }

  toggleReviewed(files: ReviewFile[]) {
    const keys = files.map(({ reviewKey }) => reviewKey);
    saveReviewed(keys, !files.every(({ isReviewed }) => isReviewed));
    this.#reviewedKeys = readReviewedKeys();
  }

  finishFile() {
    const index = this.files.findIndex(({ path }) => path === this.currentPath);
    const file = this.files[index];
    if (!file) {
      return;
    }
    this.toggleReviewed([file]);
    const nextFile = findFileToReview([
      ...this.files.slice(index + 1),
      ...this.files.slice(0, index),
    ]);
    if (nextFile && !file.isReviewed) {
      this.open(nextFile);
    }
  }

  openNextThread() {
    const openThreads = this.files.flatMap((file) =>
      file.threads.filter(({ isResolved }) => !isResolved).map((thread) => ({ file, thread })),
    );
    const index = openThreads.findIndex(({ thread }) => thread.id === this.#lastThreadId);
    const next = openThreads[(index + 1) % openThreads.length];
    if (next) {
      this.#lastThreadId = next.thread.id;
      this.threadToShow = next.thread.id;
      this.open(next.file);
    }
  }

  setLayout(layout: Layout) {
    localStorage.setItem(LAYOUT_STORAGE_KEY, layout);
    this.layout = layout;
  }

  /** Opens a comment box, or goes back to the one that is already open. */
  write(place: string, { text, from }: Partial<Draft> = {}) {
    const current = this.drafts.get(place);
    this.drafts.set(place, {
      text: current?.text ?? text ?? '',
      from: from ?? current?.from,
    });
    this.placeToFocus = place;
  }

  changeDraft(place: string, text: string) {
    const draft = { ...this.drafts.get(place), text };
    this.drafts.set(place, draft);
    saveDraft(this.id, place, draft);
  }

  dropDraft(place: string) {
    this.drafts.delete(place);
    saveDraft(this.id, place);
  }

  hasDraft({ path, threads }: ReviewFile): boolean {
    const places = threads.flatMap((thread) => [
      replyPlaceOf(thread),
      ...thread.comments.map(editPlaceOf),
    ]);
    return [...this.drafts.keys()].some(
      (place) => place.startsWith(`line:${path}:`) || places.includes(place),
    );
  }

  async revealLines({ path }: OpenFile, gap: { index: number; direction: Direction }) {
    const texts = this.texts.get(path) ?? (await this.#readFile(path));
    this.texts.set(path, texts);
    const { hunks = [] } = this.files.find((file) => file.path === path) ?? {};
    this.#revealedHunks.set(path, revealLines(hunks, texts, gap));
  }

  async #readFile(path: string): Promise<string[]> {
    const text = this.change ? await this.source.readFile(this.change, path) : '';
    return text.replace(/\n$/, '').split(/\r?\n/);
  }

  startThread = (thread: Omit<NewThread, 'version'>) => {
    const version = this.change?.version;
    return this.#discuss((discussion) => version && discussion.start({ ...thread, version }));
  };

  reply = (thread: Thread, text: string) =>
    this.#discuss((discussion) => discussion.reply(thread, text));

  setResolved = (thread: Thread, isResolved: boolean) =>
    this.#discuss((discussion) => discussion.setResolved(thread, isResolved));

  editComment = (thread: Thread, comment: Comment, text: string) =>
    this.#discuss((discussion) => discussion.editComment(thread, comment, text));

  deleteComment = (thread: Thread, comment: Comment) =>
    this.#discuss((discussion) => discussion.deleteComment(thread, comment));

  applySuggestion = (suggestion: Suggestion) =>
    this.#discuss((discussion) => discussion.applySuggestion(suggestion));

  async #discuss(send: (discussion: NonNullable<ChangeSource['discussion']>) => unknown) {
    const { discussion } = this.source;
    if (discussion) {
      await send(discussion);
      this.#threads = await discussion.readThreads();
    }
  }
}

export type OpenFile = NonNullable<Review['openFile']>;
