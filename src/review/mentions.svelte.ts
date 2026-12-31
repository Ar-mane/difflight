import type { Person } from '../hosts/types';
import { applyEdit } from './writing-tools';

const TYPING_DELAY_MS = 150;

export interface Mention {
  /** Where its "@" is. */
  start: number;
  search: string;
}

// Not after a letter, so that an e-mail address is not a mention
const MENTION = /(?<![\p{L}\p{N}_@/])@([\p{L}\p{N}_.-]*)$/u;

export function findMention(textBefore: string): Mention | null {
  const found = MENTION.exec(textBefore);
  return found ? { start: found.index, search: found[1] ?? '' } : null;
}

/** The people proposed while the user writes a name after "@". */
export class MentionSearch {
  people = $state.raw<Person[]>([]);
  current = $state(0);
  #field: HTMLTextAreaElement | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;
  // Two answers can arrive in the wrong order
  #lastAsked = 0;

  constructor(readonly find: (search: string) => Promise<Person[]>) {}

  readonly #actions: Record<string, () => void> = {
    ArrowDown: () => this.#move(1),
    ArrowUp: () => this.#move(-1),
    Enter: () => this.choose(this.people[this.current]),
    Tab: () => this.choose(this.people[this.current]),
    Escape: () => this.close(),
  };

  follow(field: HTMLTextAreaElement) {
    this.#field = field;
    clearTimeout(this.#timer);
    const mention = this.#findMention();
    if (mention) {
      this.#timer = setTimeout(() => this.#ask(mention.search), TYPING_DELAY_MS);
    } else {
      this.close();
    }
  }

  close = () => {
    clearTimeout(this.#timer);
    this.#lastAsked++;
    this.people = [];
  };

  /** Says if the key was for the list. */
  takeKey({ key, ctrlKey, metaKey, shiftKey }: KeyboardEvent): boolean {
    const action = this.#actions[key];
    if (!action || this.people.length === 0 || ctrlKey || metaKey || shiftKey) {
      return false;
    }
    action();
    return true;
  }

  choose(person?: Person) {
    const mention = this.#findMention();
    if (this.#field && mention && person) {
      this.#field.setSelectionRange(mention.start, this.#field.selectionEnd);
      applyEdit(this.#field, { before: `@${person.username} `, content: '', after: '' });
    }
    this.close();
  }

  #findMention() {
    const { value = '', selectionStart = 0, selectionEnd = 0 } = this.#field ?? {};
    return selectionStart === selectionEnd ? findMention(value.slice(0, selectionStart)) : null;
  }

  #move(step: 1 | -1) {
    this.current = (this.current + step + this.people.length) % this.people.length;
  }

  async #ask(search: string) {
    const asked = ++this.#lastAsked;
    // Without an answer, the user can still write the name
    const people = await this.find(search).catch(() => []);
    if (asked === this.#lastAsked) {
      this.people = people;
      this.current = 0;
    }
  }
}
