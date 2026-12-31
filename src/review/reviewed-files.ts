import type { ChangedFile } from '../hosts/types';
import { readStored, writeStored } from '../lib/site-storage';
import { hashText } from './hash-text';

// Remembers which files were reviewed, in the storage of the site itself.

const REVIEWED_STORAGE_KEY = 'difflight-reviewed-files';
const MAX_REMEMBERED_FILES = 3000;

// Where a hunk starts moves when the target branch does, and says nothing about the change
const HUNK_HEADERS = /^@@ .*$/gm;

// With the content in its key, a file that changed again has to be reviewed again
export const reviewKeyOf = (changeId: string, { path, patch }: ChangedFile) =>
  `${changeId}#${path}#${hashText(patch.replace(HUNK_HEADERS, '@@'))}`;

export const readReviewedKeys = (): Set<string> =>
  new Set(readStored(REVIEWED_STORAGE_KEY, Array.isArray));

/** A file that was reviewed again after a change counts once. */
export function countReviewedFiles(changeId: string): number {
  const keys = [...readReviewedKeys()].filter((key) => key.startsWith(`${changeId}#`));
  return new Set(keys.map((key) => key.slice(0, key.lastIndexOf('#')))).size;
}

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
