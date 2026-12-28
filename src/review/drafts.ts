import { readStored, writeStored } from '../lib/site-storage';

// Keeps the comments that were not sent, in the storage of the site itself.

export interface Draft {
  text: string;
  /** The place of the first line, for a comment on several lines. */
  from?: string;
}

const DRAFTS_STORAGE_KEY = 'difflight-drafts';
const MAX_REMEMBERED_CHANGES = 50;

type DraftsByChange = Record<string, Record<string, Draft>>;

const isObject = (value: unknown): value is DraftsByChange =>
  typeof value === 'object' && value !== null;

const readAllDrafts = () => readStored(DRAFTS_STORAGE_KEY, isObject) ?? {};

export const readDrafts = (changeId: string): [string, Draft][] =>
  Object.entries(readAllDrafts()[changeId] ?? {});

/** Without a draft, or with an empty one, there is nothing left to keep at this place. */
export function saveDraft(changeId: string, place: string, draft?: Draft) {
  const allDrafts = readAllDrafts();
  const drafts = { ...allDrafts[changeId] };
  delete drafts[place];
  if (draft?.text.trim()) {
    drafts[place] = draft;
  }
  // Written again, this change is the last one, so the last to be forgotten
  delete allDrafts[changeId];
  if (Object.keys(drafts).length > 0) {
    allDrafts[changeId] = drafts;
  }
  const lastChanges = Object.entries(allDrafts).slice(-MAX_REMEMBERED_CHANGES);
  writeStored(DRAFTS_STORAGE_KEY, Object.fromEntries(lastChanges));
}
