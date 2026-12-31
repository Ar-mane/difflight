import type { ChangedFile } from '../hosts/types';
import { isIndentationMeaningful } from './quick-look';

/** Files where exactly the same lines were added and removed. */
export interface SameChange {
  path: string;
  name: string;
}

// Not possible paths, so that they never meet a real folder
export const SAME_CHANGE_PATH = '//same-change/';
const MIN_FILES = 3;

const readChange = (file: ChangedFile) =>
  file.hunks
    .flatMap(({ lines }) => lines)
    .filter(({ kind }) => kind !== 'same')
    .map(({ kind, text }) => {
      const code = isIndentationMeaningful(file) ? text : text.trim();
      return `${kind === 'added' ? '+' : '−'} ${code}`;
    });

export function findSameChanges(files: ChangedFile[]): Map<ChangedFile, SameChange> {
  const candidates = files.filter(({ status, hunks }) => status === 'modified' && hunks.length > 0);
  const groups = Map.groupBy(candidates, (file) => readChange(file).join('\n'));
  const found = [...groups.values()].filter((group) => group.length >= MIN_FILES);
  return new Map(
    found.flatMap((group, index) => {
      const [name = ''] = group.slice(0, 1).map((file) => readChange(file)[0] ?? '');
      return group.map((file) => [file, { path: `${SAME_CHANGE_PATH}${index}/`, name }] as const);
    }),
  );
}
