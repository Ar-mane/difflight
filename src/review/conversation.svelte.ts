import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import type { Comment, Reaction, Thread, ThreadList } from '../hosts/types';
import { applyReaction, hasMyReaction, type ExpectedReaction } from './reactions';

// Just after a change, a site can still answer with what it knew before: ask again, a bit later
export const REFRESH_DELAYS_MS = [0, 400, 1000, 2500];

export const wait = (delay: number) =>
  delay > 0 ? new Promise((resolve) => setTimeout(resolve, delay)) : undefined;

export const reactPlaceOf = ({ id }: Comment, name = '') => `react:${id}:${name}`;

/** Tells if the threads that were just read include what was sent. */
export type IsShown = (threads: Thread[]) => boolean;

/** The threads, and what is being sent about them. */
export class Conversation {
  /** Something was sent, but the site does not show it yet. */
  isLate = $state(false);
  /** The last commit of the change, which can be newer than the one on screen. */
  latestSha = $state('');

  // Two answers can arrive in the wrong order
  #lastAsked = 0;
  #lastShown = 0;
  #received = $state.raw<Thread[]>([]);
  // Hidden at once, whatever a late answer says
  readonly #deletedIds = new SvelteSet<string>();
  readonly #expectedReactions = new SvelteMap<string, ExpectedReaction>();
  readonly #busyPlaces = new SvelteSet<string>();
  readonly #errors = new SvelteMap<string, string>();

  threads: Thread[] = $derived(
    this.#received
      .map((thread) => ({
        ...thread,
        comments: thread.comments
          .filter(({ id }) => !this.#deletedIds.has(id))
          .map((comment) => [...this.#expectedReactions.values()].reduce(applyReaction, comment)),
      }))
      .filter(({ comments }) => comments.length > 0),
  );

  constructor(readonly read: () => Promise<ThreadList>) {}

  isBusy = (place: string) => this.#busyPlaces.has(place);
  errorAt = (place: string) => this.#errors.get(place) ?? '';

  show({ threads, headSha }: ThreadList) {
    // The same answer again must not draw the whole file again
    if (JSON.stringify(threads) !== JSON.stringify(this.#received)) {
      this.#received = threads;
    }
    this.latestSha = headSha;
    this.isLate = false;
  }

  hideComment(id: string) {
    this.#deletedIds.add(id);
  }

  /** Shows the reaction at once, and takes it back if the site refuses it. */
  async toggleReaction(
    comment: Comment,
    { name, emoji }: Pick<Reaction, 'name' | 'emoji'>,
    action: () => Promise<unknown>,
  ) {
    const place = reactPlaceOf(comment, name);
    if (this.isBusy(place)) {
      return;
    }
    const isMine = !hasMyReaction(comment, name);
    this.#expectedReactions.set(place, { commentId: comment.id, name, emoji, isMine });
    const send = async (): Promise<IsShown> => {
      await action();
      return (threads) =>
        threads.some(({ comments }) =>
          comments.some((one) => one.id === comment.id && hasMyReaction(one, name) === isMine),
        );
    };
    await this.send(place, send, reactPlaceOf(comment));
    this.#expectedReactions.delete(place);
  }

  /** One thing at a time in each place, so that nothing is sent twice. Says if it was sent. */
  async send(place: string, action: () => Promise<IsShown>, errorPlace = place): Promise<boolean> {
    if (this.isBusy(place)) {
      return false;
    }
    this.#busyPlaces.add(place);
    this.#errors.delete(errorPlace);
    try {
      await this.refresh(await action());
      return true;
    } catch (error) {
      this.#errors.set(errorPlace, (error as Error).message);
      return false;
    } finally {
      this.#busyPlaces.delete(place);
    }
  }

  /** Looks for new commits and comments. Without an answer, the screen stays as it is. */
  check = async () => {
    await this.#readLatest();
  };

  /** Never fails: what was sent is sent, even when it cannot be read again. */
  async refresh(isShown: IsShown = () => true) {
    for (const delay of REFRESH_DELAYS_MS) {
      await wait(delay);
      const list = await this.#readLatest();
      if (list && isShown(list.threads)) {
        return;
      }
    }
    this.isLate = true;
  }

  async #readLatest() {
    const asked = ++this.#lastAsked;
    const list = await this.read().catch(() => null);
    if (list && asked > this.#lastShown) {
      this.#lastShown = asked;
      this.show(list);
    }
    return list;
  }
}
