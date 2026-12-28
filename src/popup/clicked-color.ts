import { ADDED_HIGHLIGHT, REMOVED_HIGHLIGHT } from '../page/diff-css';
import { GITLAB } from '../page/gitlab-selectors';

export type ColorName =
  'addedBg' | 'addedFg' | 'addedLine' | 'removedBg' | 'removedFg' | 'removedLine' | 'resolved';

function isInHighlight(name: string, { clientX, clientY }: MouseEvent) {
  const ranges = [...(CSS.highlights.get(name) ?? [])] as Range[];
  return ranges
    .flatMap((range) => [...range.getClientRects()])
    .some(
      ({ left, right, top, bottom }) =>
        clientX >= left && clientX <= right && clientY >= top && clientY <= bottom,
    );
}

export function findClickedColor(click: MouseEvent): ColorName | undefined {
  const isIn = (selector: string) => (click.target as Element).closest(selector) !== null;
  const colors: [ColorName, () => boolean][] = [
    ['addedBg', () => isIn(GITLAB.addedWord)],
    ['removedBg', () => isIn(GITLAB.removedWord)],
    ['resolved', () => isIn('.resolved')],
    ['addedBg', () => isInHighlight(ADDED_HIGHLIGHT, click)],
    ['removedBg', () => isInHighlight(REMOVED_HIGHLIGHT, click)],
    ['addedLine', () => isIn(GITLAB.addedLine)],
    ['removedLine', () => isIn(GITLAB.removedLine)],
  ];
  return colors.find(([, isClicked]) => isClicked())?.[0];
}
