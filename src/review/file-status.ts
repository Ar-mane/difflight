import type { ChangedFile } from '../hosts/types';

/** What the list of files says about a file. Most are modified: nothing to say. */
export const FILE_STATUSES: Record<ChangedFile['status'], { letter: string; label: string }> = {
  added: { letter: 'A', label: 'New file' },
  deleted: { letter: 'D', label: 'Deleted file' },
  renamed: { letter: 'R', label: 'Renamed file' },
  modified: { letter: '', label: '' },
};
