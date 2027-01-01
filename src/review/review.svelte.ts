import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import type {
  Change,
  ChangedFile,
  ChangeSource,
  FileVersion,
  Comment,
  Discussion,
  Hunk,
  Line,
  NewThread,
  Reaction,
  Suggestion,
  Thread,
} from '../hosts/types';
import { cleanSettings, loadState } from '../lib/settings';
import { readStored, writeStored } from '../lib/site-storage';
import { Conversation, type IsShown } from './conversation.svelte';
import { readDrafts, saveDraft, type Draft } from './drafts';
import { filePlaceOf } from './line-range';
import { revealLines, type Direction } from './hidden-lines';
import { findCode } from './find-code';
import { findQuickReason, isInPatterns } from './quick-look';
import { RequestPicker } from './request-picker.svelte';
import {
  buildReviewTree,
  buildSectionTree,
  findGroupPath,
  flattenTree,
  isFolder,
  QUICK_LOOK_PATH,
  type FileView,
  type Folder,
  type ReviewFile,
} from './review-tree';
import { loadDrawSchema } from './load-schema';
import { readReviewedKeys, reviewKeyOf, saveReviewed } from './reviewed-files';
import { findSection, readSections, SECTION_FILE, type Section } from './sections';
import { createStillPage } from './still-page';

export type Layout = 'unified' | 'split';

const LAYOUT_STORAGE_KEY = 'difflight-layout';
const isLayout = (value: unknown): value is Layout => value === 'split' || value === 'unified';

const FILE_VIEW_STORAGE_KEY = 'difflight-file-view';
const isFileView = (value: unknown): value is FileView =>
  value === 'tree' || value === 'list' || value === 'sections';

const FOUND_PLACE = 'found';
const DRAWING_DELAY_MS = 50;
export const threadPlaceOf = ({ id }: Thread) => `thread:${id}`;
export const replyPlaceOf = ({ id }: Thread) => `reply:${id}`;
export const editPlaceOf = ({ id }: Comment) => `edit:${id}`;
export const deletePlaceOf = ({ id }: Comment) => `delete:${id}`;
export const resolvePlaceOf = ({ id }: Thread) => `resolve:${id}`;
export const applyPlaceOf = ({ id }: Suggestion) => `apply:${id}`;

// Some comments are only an order for the site, which then keeps no comment
const showsComment =
  (id?: string): IsShown =>
  (threads) =>
    id === undefined || threads.some(({ comments }) => comments.some((one) => one.id === id));

// As on the screen: those of an older version come first
const compareThreads = (one: Thread, other: Thread) =>
  Number(other.isOutdated) - Number(one.isOutdated) || (one.line ?? 0) - (other.line ?? 0);

const findFileToReview = (files: ReviewFile[]) =>
  files.find((file) => !file.isReviewed && !file.quickReason) ??
  files.find((file) => !file.isReviewed);

// A later commit can take a file out of the change, with what people said about it
function findMissingFiles(files: ChangedFile[], threads: Thread[]): ChangedFile[] {
  const paths = new Set(files.flatMap(({ path, oldPath }) => [path, oldPath]));
  const missing = threads.filter(({ path, isResolved }) => !isResolved && !paths.has(path));
  return [...new Set(missing.map(({ path }) => path))].map((path) => ({
    path,
    oldPath: path,
    name: path.slice(path.lastIndexOf('/') + 1),
    folder: path.slice(0, path.lastIndexOf('/') + 1),
    status: 'modified',
    patch: '',
    hunks: [],
    note: 'This file is not in the change any more, but it still has open threads.',
    isGenerated: false,
    added: 0,
    removed: 0,
  }));
}

/** Everything the review screen shows, and everything the user can do there. */
export class Review {
  change = $state.raw<Change | null>(null);
  error = $state('');
  settings = $state.raw(cleanSettings());
  layout = $state(readStored(LAYOUT_STORAGE_KEY, isLayout) ?? 'unified');
  /** How the project splits its files. Most have nothing to say about it. */
  sections = $state.raw<Section[]>([]);
  #chosenView = $state(readStored(FILE_VIEW_STORAGE_KEY, isFileView));
  readonly fileView: FileView = $derived.by(() => {
    const hasSections = this.sections.length > 0;
    const view = this.#chosenView ?? 'sections';
    return view === 'sections' && !hasSections ? 'tree' : view;
  });
  isLoading = $state(false);
  filter = $state('');
  currentPath = $state('');
  /** Shows pages and drawings in place of their code. */
  isPreviewing = $state(false);
  readonly foldedFolders = new SvelteSet([QUICK_LOOK_PATH]);
  /** What is being written, by place: it survives a change of file, and a reload. */
  readonly drafts: SvelteMap<string, Draft>;
  /** The lines of the files that were read whole. */
  readonly texts = new SvelteMap<string, string[]>();
  /** Where the screen must go next. The part concerned clears it once it is there. */
  placeToFocus = $state('');
  /** The last thread that the user went to, in the open file. */
  currentThreadId = $state('');
  /** The line that the user looked for. */
  foundLine = $state.raw<Line | null>(null);

  #reviewedKeys = $state.raw(readReviewedKeys());
  // The commit on screen when a suggestion was applied: there is a newer one since
  #appliedOn = $state('');
  readonly conversation = new Conversation(
    async () => (await this.source.discussion?.readThreads()) ?? { threads: [], headSha: '' },
  );
  readonly picker = new RequestPicker(() => this.source);
  readonly #revealedHunks = new SvelteMap<string, Hunk[]>();

  // Apart from the other settings, so that a new colour does not sort the files again
  readonly #quickLook = $derived(this.settings.quickLook);

  // Apart from what is reviewed, so that ticking a file does not draw its diff again
  #contents = $derived.by(() => {
    const files = this.#listFiles();
    return files.map((file) => {
      const threads = this.conversation.threads
        .filter(({ path }) => path === file.path || path === file.oldPath)
        .sort(compareThreads);
      // Someone had something to say about it: it deserves a real look
      const isDiscussed = threads.length > 0;
      const found = findSection(this.sections, file.path);
      const section = isDiscussed && found?.isFolded ? null : found;
      return {
        ...file,
        hunks: this.#revealedHunks.get(file.path) ?? file.hunks,
        threads,
        reviewKey: reviewKeyOf(this.id, file),
        openThreadCount: threads.filter(({ isResolved }) => !isResolved).length,
        section,
        quickReason: isDiscussed ? null : this.#findQuickReason(file, section),
      };
    });
  });
  openFile = $derived(this.#contents.find(({ path }) => path === this.currentPath));

  files: ReviewFile[] = $derived(
    this.#contents.map((file) => ({
      ...file,
      isReviewed: this.#reviewedKeys.has(file.reviewKey),
    })),
  );
  /** From top to bottom, as in the tree. */
  readonly #orderedFiles = $derived(this.#buildTree(this.files).files);
  readonly discussedFiles = $derived(
    this.#orderedFiles.filter(({ threads }) => threads.length > 0),
  );
  isOpenFileReviewed = $derived(
    this.openFile !== undefined && this.#reviewedKeys.has(this.openFile.reviewKey),
  );

  codeMatches = $derived(findCode(this.files, this.filter));

  hasNewCommits = $derived.by(() => {
    const headSha = this.change?.headSha;
    const { latestSha } = this.conversation;
    return headSha !== undefined && (this.#appliedOn === headSha || latestSha !== headSha);
  });

  constructor(
    readonly id: string,
    readonly source: ChangeSource,
  ) {
    this.drafts = new SvelteMap(readDrafts(id));
  }

  /** Also reads everything again, and stays on the same file. */
  load = async () => {
    this.isLoading = true;
    this.error = '';
    try {
      const change = await this.source.load();
      this.sections = await this.#readSections(change);
      this.conversation.show(change);
      this.texts.clear();
      this.#revealedHunks.clear();
      this.change = change;
      const files = this.#orderedFiles;
      const firstFile = findFileToReview(files) ?? files[0];
      if (firstFile && !this.openFile) {
        this.#foldSections(files);
        this.open(firstFile);
      }
    } catch (error) {
      this.error = (error as Error).message;
    }
    this.isLoading = false;
  };

  // From the target branch: a change must not hide its own files. Most projects have no such file
  #readSections = async (change: Change) =>
    readSections(await this.source.readTargetFile(change, SECTION_FILE).catch(() => ''));

  #findQuickReason(file: ChangedFile, section: Section | null) {
    if (section?.isFolded) {
      return section.name;
    }
    return isInPatterns(file, this.#quickLook) ? 'your list' : findQuickReason(file);
  }

  /** Only for who can comment: without a token, GitHub only answers a few times an hour. */
  check = () => {
    if (this.change?.canComment && !document.hidden) {
      this.conversation.check();
    }
  };

  #listFiles(): ChangedFile[] {
    const files = this.change?.files ?? [];
    return [...files, ...findMissingFiles(files, this.conversation.threads)];
  }

  followSettings = async () => {
    ({ settings: this.settings } = await loadState());
  };

  findTree(): Folder {
    const filter = this.filter.trim().toLowerCase();
    const files = this.files.filter(({ path }) => path.toLowerCase().includes(filter));
    return this.#buildTree(files);
  }

  #buildTree(files: ReviewFile[]): Folder {
    if (this.fileView === 'sections') {
      return buildSectionTree(files, this.sections);
    }
    const tree = buildReviewTree(files);
    return this.fileView === 'list' ? flattenTree(tree) : tree;
  }

  // What is finished makes room for the rest
  #foldSections(files: ReviewFile[]) {
    if (this.fileView !== 'sections') {
      return;
    }
    const paths = files.map((file) => findGroupPath(file, 'sections'));
    this.#buildTree(this.files)
      .children.filter(isFolder)
      .filter(({ path }) => paths.includes(path) && path !== QUICK_LOOK_PATH)
      .forEach((folder) => {
        if (folder.section?.isFolded || folder.files.every(({ isReviewed }) => isReviewed)) {
          this.foldedFolders.add(folder.path);
        } else {
          this.foldedFolders.delete(folder.path);
        }
      });
  }

  // A folded folder must not hide what the user searches
  isFolded = (folder: Folder) => !this.filter.trim() && this.foldedFolders.has(folder.path);

  toggleFolder({ path }: Folder) {
    if (!this.foldedFolders.delete(path)) {
      this.foldedFolders.add(path);
    }
  }

  open(file: ReviewFile) {
    const { path } = file;
    this.currentPath = path;
    this.currentThreadId = '';
    this.foundLine = null;
    const groupPath = findGroupPath(file, this.fileView);
    const hidingFolders = [...this.foldedFolders].filter((folder) =>
      groupPath ? folder === groupPath : path.startsWith(folder),
    );
    hidingFolders.forEach((folder) => this.foldedFolders.delete(folder));
  }

  openThread(file: ReviewFile, thread: Thread) {
    this.open(file);
    this.currentThreadId = thread.id;
    this.isPreviewing = false;
    this.placeToFocus = threadPlaceOf(thread);
  }

  goToLine(file: ReviewFile, line: Line) {
    this.open(file);
    this.isPreviewing = false;
    this.foundLine = line;
    this.placeToFocus = FOUND_PLACE;
  }

  scrollToFound = (element: Element) => {
    if (this.placeToFocus === FOUND_PLACE) {
      const scroll = () => element.scrollIntoView({ block: 'center' });
      scroll();
      // A hunk only has its real height once it was on the screen
      setTimeout(scroll, DRAWING_DELAY_MS);
      this.placeToFocus = '';
    }
  };

  openNeighbour(step: 1 | -1) {
    const index = this.#orderedFiles.findIndex(({ path }) => path === this.currentPath);
    const neighbour = this.#orderedFiles[index + step];
    if (neighbour) {
      this.open(neighbour);
    }
  }

  toggleReviewed(files: ReviewFile[]) {
    const keys = files.map(({ reviewKey }) => reviewKey);
    this.#reviewedKeys = saveReviewed(keys, !files.every(({ isReviewed }) => isReviewed));
    this.#foldSections(files);
  }

  finishFile() {
    const files = this.#orderedFiles;
    const index = files.findIndex(({ path }) => path === this.currentPath);
    const file = files[index];
    if (!file) {
      return;
    }
    this.toggleReviewed([file]);
    const nextFile = findFileToReview([...files.slice(index + 1), ...files.slice(0, index)]);
    if (nextFile && !file.isReviewed) {
      this.open(nextFile);
    }
  }

  setLayout(layout: Layout) {
    writeStored(LAYOUT_STORAGE_KEY, layout);
    this.layout = layout;
  }

  setFileView(fileView: FileView) {
    writeStored(FILE_VIEW_STORAGE_KEY, fileView);
    this.#chosenView = fileView;
    this.#foldSections(this.files);
  }

  /** Opens a comment box, or goes back to the one that is already open. */
  write(place: string, { text, from }: Partial<Draft> = {}) {
    this.#closeEmptyBoxes(place);
    const current = this.drafts.get(place);
    this.drafts.set(place, {
      text: current?.text ?? text ?? '',
      from: from ?? current?.from,
    });
    this.placeToFocus = place;
  }

  // Clicking here and there must not leave a trail of empty boxes
  #closeEmptyBoxes(keptPlace: string) {
    [...this.drafts]
      .filter(
        ([place, { text }]) => /^(line|file):/.test(place) && place !== keptPlace && !text.trim(),
      )
      .forEach(([place]) => this.drafts.delete(place));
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
    const places = [
      filePlaceOf({ path }),
      ...threads.flatMap((thread) => [replyPlaceOf(thread), ...thread.comments.map(editPlaceOf)]),
    ];
    return [...this.drafts.keys()].some(
      (place) => place.startsWith(`line:${path}:`) || places.includes(place),
    );
  }

  async revealLines({ path }: OpenFile, gap: { index: number; direction: Direction }) {
    const texts = this.texts.get(path) ?? (await this.#readLines(path));
    this.texts.set(path, texts);
    const { hunks = [] } = this.files.find((file) => file.path === path) ?? {};
    this.#revealedHunks.set(path, revealLines(hunks, texts, gap));
  }

  async readFile(version: FileVersion): Promise<string> {
    return this.change ? this.source.readFile(this.change, version) : '';
  }

  async #readLines(path: string): Promise<string[]> {
    const text = await this.readFile({ path, side: 'new' });
    return text.replace(/\n$/, '').split(/\r?\n/);
  }

  async findAddress(version: FileVersion): Promise<string> {
    return this.change ? this.source.findAddress(this.change, version) : '';
  }

  async renderFile(version: FileVersion) {
    const address = await this.findAddress(version);
    const html = this.change ? await this.source.renderFile(this.change, version) : '';
    return { html, address };
  }

  async readPage(version: FileVersion): Promise<string> {
    const [html, address] = await Promise.all([this.readFile(version), this.findAddress(version)]);
    const page = { html, address, path: version.path };
    return createStillPage(page, (path) => this.readFile({ ...version, path }));
  }

  async drawSchema(version: FileVersion) {
    const [text, draw] = await Promise.all([this.readFile(version), loadDrawSchema()]);
    return draw(text);
  }

  startThread(place: string, thread: Omit<NewThread, 'version'>) {
    const version = this.change?.version;
    return this.#sendDraft(place, async ({ start }) =>
      showsComment(version && (await start({ ...thread, version }))),
    );
  }

  reply = (thread: Thread, text: string) =>
    this.#sendDraft(replyPlaceOf(thread), async (discussion) =>
      showsComment(await discussion.reply(thread, text)),
    );

  findPeople = async (search: string) => (await this.source.discussion?.findPeople(search)) ?? [];

  editComment = (thread: Thread, comment: Comment, text: string) =>
    this.#sendDraft(editPlaceOf(comment), async (discussion) => {
      await discussion.editComment(thread, comment, text);
      return (threads) =>
        threads.some(({ comments }) =>
          comments.some((one) => one.id === comment.id && one.text.trim() === text.trim()),
        );
    });

  deleteComment = (thread: Thread, comment: Comment) =>
    this.#send(deletePlaceOf(comment), async (discussion) => {
      await discussion.deleteComment(thread, comment);
      this.conversation.hideComment(comment.id);
      return () => true;
    });

  async toggleReaction(comment: Comment, reaction: Pick<Reaction, 'name' | 'emoji'>) {
    const { discussion } = this.source;
    if (discussion) {
      await this.conversation.toggleReaction(comment, reaction, () =>
        discussion.toggleReaction(comment, reaction.name),
      );
    }
  }

  preview = async (text: string) => (await this.source.discussion?.preview(text)) ?? '';

  setResolved = (thread: Thread, isResolved: boolean) =>
    this.#send(resolvePlaceOf(thread), async (discussion) => {
      await discussion.setResolved(thread, isResolved);
      return (threads) =>
        threads.some((one) => one.id === thread.id && one.isResolved === isResolved);
    });

  applySuggestion = (suggestion: Suggestion) =>
    this.#send(applyPlaceOf(suggestion), async (discussion) => {
      await discussion.applySuggestion(suggestion);
      this.#appliedOn = this.change?.headSha ?? '';
      return (threads) =>
        threads
          .flatMap(({ comments }) => comments.flatMap(({ suggestions }) => suggestions))
          .some(({ id, isApplied }) => id === suggestion.id && isApplied);
    });

  async #sendDraft(place: string, action: (discussion: Discussion) => Promise<IsShown>) {
    const isSent = await this.#send(place, async (discussion) => {
      const isShown = await action(discussion);
      // Before anything else: a page that closes now must not offer to send it again
      saveDraft(this.id, place);
      return isShown;
    });
    if (isSent) {
      this.drafts.delete(place);
    }
  }

  async #send(place: string, action: (discussion: Discussion) => Promise<IsShown>) {
    const { discussion } = this.source;
    return discussion ? this.conversation.send(place, () => action(discussion)) : false;
  }
}

export type OpenFile = NonNullable<Review['openFile']>;
