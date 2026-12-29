import type { ChangeSource, OpenRequest, RequestStatus } from '../hosts/types';

const matches = ({ title, reference, branch, author }: OpenRequest, words: string[]) => {
  const text = `${reference} ${title} ${branch} ${author.name} ${author.username}`.toLowerCase();
  return words.every((word) => text.includes(word));
};

// People write #17 or !17 on both sites
const readWords = (text: string) =>
  text
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/^[#!](?=\d)/, ''));

function findPeople(requests: OpenRequest[]) {
  const people = new Map(requests.map(({ author }) => [author.username, author]));
  return [...people.values()].sort((one, other) => one.name.localeCompare(other.name));
}

/** The panel where the user chooses what to review. */
export class RequestPicker {
  isOpen = $state(false);
  text = $state('');
  isOnlyMine = $state(false);
  /** Of the only person to show, or empty. */
  username = $state('');
  requests = $state.raw<OpenRequest[] | null>(null);
  /** By reference. Missing when the site does not tell, such as GitHub without a token. */
  statuses = $state.raw<Map<string, RequestStatus>>();
  error = $state('');

  readonly mineCount = $derived((this.requests ?? []).filter(({ isMine }) => isMine).length);
  readonly people = $derived(findPeople(this.requests ?? []));

  /** The sites give the most recent first. A number that was typed comes before them. */
  readonly shown = $derived.by(() => {
    const words = readWords(this.text);
    const shown = (this.requests ?? []).filter(
      (request) =>
        (!this.isOnlyMine || request.isMine) &&
        (!this.username || request.author.username === this.username) &&
        matches(request, words),
    );
    const isTyped = ({ reference }: OpenRequest) => words.includes(reference.slice(1));
    return shown.sort((one, other) => Number(isTyped(other)) - Number(isTyped(one)));
  });

  constructor(readonly getSource: () => ChangeSource) {}

  /** Reads the list again each time, and shows the last one until then. */
  open = async () => {
    this.isOpen = true;
    this.error = '';
    this.#readStatuses();
    try {
      this.requests = await this.getSource().listRequests();
    } catch (error) {
      this.error = (error as Error).message;
    }
  };

  // The list does without them
  async #readStatuses() {
    this.statuses = await this.getSource()
      .readStatuses()
      .catch(() => undefined);
  }

  close = () => {
    this.isOpen = false;
  };

  toggle = () => (this.isOpen ? this.close() : this.open());

  showOnlyMine(isOnlyMine: boolean) {
    this.isOnlyMine = isOnlyMine;
    this.username = '';
  }

  showPerson(username: string) {
    this.isOnlyMine = false;
    this.username = username;
  }
}
