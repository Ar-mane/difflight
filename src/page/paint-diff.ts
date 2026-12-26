import type { Settings } from '../lib/settings';
import { findChangedText } from './changed-text';
import { ADDED_HIGHLIGHT, buildDiffCss, REMOVED_HIGHLIGHT } from './diff-css';

export function highlightChangedText(settings: Settings) {
  const { added, removed } = findChangedText(settings);
  CSS.highlights.set(ADDED_HIGHLIGHT, new Highlight(...added));
  CSS.highlights.set(REMOVED_HIGHLIGHT, new Highlight(...removed));
}

export function paintDiff(styleElement: Element, settings: Settings) {
  styleElement.textContent = settings.enabled ? buildDiffCss(settings) : '';
  highlightChangedText(settings);
}
