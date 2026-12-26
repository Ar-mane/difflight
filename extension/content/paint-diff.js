/* global buildDiffCss, findChangedText, ADDED_HIGHLIGHT, REMOVED_HIGHLIGHT */
/* exported highlightChangedText, paintDiff */

function highlightChangedText(settings) {
  const { added, removed } = findChangedText(settings);
  CSS.highlights.set(ADDED_HIGHLIGHT, new Highlight(...added));
  CSS.highlights.set(REMOVED_HIGHLIGHT, new Highlight(...removed));
}

function paintDiff(styleElement, settings) {
  styleElement.textContent = settings.enabled ? buildDiffCss(settings) : '';
  highlightChangedText(settings);
}
