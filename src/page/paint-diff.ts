import type { Settings } from '../lib/settings';
import { findChangedText } from './changed-text';
import { ADDED_HIGHLIGHT, buildDiffCss, REMOVED_HIGHLIGHT } from './diff-css';
import { GITLAB } from './gitlab-selectors';

const DIFF = `${GITLAB.file}, ${GITLAB.row}`;
const holdsDiff = (node: Partial<Element>) =>
  Boolean(node.matches?.(DIFF) || node.querySelector?.(DIFF));

/** Most changes of a page are elsewhere, and reading every line again is slow. */
export const touchesDiff = ({ target, addedNodes }: MutationRecord) =>
  Boolean((target as Partial<Element>).closest?.(DIFF)) ||
  [...addedNodes].some((node) => holdsDiff(node as Partial<Element>));

export function highlightChangedText(settings: Settings) {
  const { added, removed } = findChangedText(settings);
  CSS.highlights.set(ADDED_HIGHLIGHT, new Highlight(...added));
  CSS.highlights.set(REMOVED_HIGHLIGHT, new Highlight(...removed));
}

export function paintDiff(styleElement: Element, settings: Settings) {
  styleElement.textContent = settings.enabled ? buildDiffCss(settings) : '';
  highlightChangedText(settings);
}
