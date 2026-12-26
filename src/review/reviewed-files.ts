import type { ChangedFile } from '../hosts/types';

// Remembers which files were reviewed, in the storage of the site itself.

const REVIEWED_STORAGE_KEY = 'difflight-reviewed-files';
const MAX_REMEMBERED_FILES = 3000;

function hashText(text: string) {
  let hash = 0;
  for (let index = 0; index < text.length; index++) {
    hash = (Math.imul(hash, 31) + text.charCodeAt(index)) | 0;
  }
  return hash.toString(36);
}

// With the content in its key, a file that changed again has to be reviewed again
export const reviewKeyOf = (changeId: string, { path, patch }: ChangedFile) =>
  `${changeId}#${path}#${hashText(patch)}`;

export const readReviewedKeys = (): Set<string> =>
  new Set(JSON.parse(localStorage.getItem(REVIEWED_STORAGE_KEY) ?? '[]'));

export function saveReviewed(keys: string[], isReviewed: boolean) {
  const reviewedKeys = readReviewedKeys();
  for (const key of keys) {
    reviewedKeys.delete(key);
    if (isReviewed) {
      reviewedKeys.add(key);
    }
  }
  const lastKeys = [...reviewedKeys].slice(-MAX_REMEMBERED_FILES);
  localStorage.setItem(REVIEWED_STORAGE_KEY, JSON.stringify(lastKeys));
}
