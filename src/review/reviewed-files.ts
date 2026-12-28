import type { ChangedFile } from '../hosts/types';
import { readStored, writeStored } from '../lib/site-storage';
import { hashText } from './hash-text';

// Remembers which files were reviewed, in the storage of the site itself.

const REVIEWED_STORAGE_KEY = 'difflight-reviewed-files';
const MAX_REMEMBERED_FILES = 3000;

// With the content in its key, a file that changed again has to be reviewed again
export const reviewKeyOf = (changeId: string, { path, patch }: ChangedFile) =>
  `${changeId}#${path}#${hashText(patch)}`;

export const readReviewedKeys = (): Set<string> =>
  new Set(readStored(REVIEWED_STORAGE_KEY, Array.isArray));

/** Starts from what is stored now, because another tab can review at the same time. */
export function saveReviewed(keys: string[], isReviewed: boolean): Set<string> {
  const reviewedKeys = readReviewedKeys();
  for (const key of keys) {
    reviewedKeys.delete(key);
    if (isReviewed) {
      reviewedKeys.add(key);
    }
  }
  const lastKeys = [...reviewedKeys].slice(-MAX_REMEMBERED_FILES);
  writeStored(REVIEWED_STORAGE_KEY, lastKeys);
  return reviewedKeys;
}
