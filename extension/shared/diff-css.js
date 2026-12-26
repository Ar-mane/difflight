/* global GITLAB */
/* exported ADDED_HIGHLIGHT, REMOVED_HIGHLIGHT, buildDiffCss */

const ADDED_HIGHLIGHT = 'difflight-added';
const REMOVED_HIGHLIGHT = 'difflight-removed';

// Matches the same elements, but the id makes it win over GitLab's own `!important` rules
const outrankGitlab = (selector) => `:is(${selector}):not(#_)`;

function lineRule(selector, color, opacity) {
  const background = `color-mix(in srgb, ${color} ${opacity}%, transparent)`;
  return `${outrankGitlab(selector)} { background: ${background} !important; }`;
}

function wordRule(selector, colors, { bold, underline }) {
  const word = outrankGitlab(selector);
  const declarations = [
    `background: ${colors.background} !important;`,
    `color: ${colors.text} !important;`,
    `text-decoration: ${underline ? 'underline' : 'none'} !important;`,
    `font-weight: ${bold ? 600 : 'inherit'} !important;`,
  ];
  return `${word}, ${word} * { ${declarations.join(' ')} }`;
}

// No bold here: browsers ignore font-weight in ::highlight()
function highlightRule(highlightName, colors, { underline }) {
  const declarations = [
    `background-color: ${colors.background};`,
    `color: ${colors.text};`,
    `text-decoration: ${underline ? 'underline' : 'none'};`,
  ];
  return `::highlight(${highlightName}) { ${declarations.join(' ')} }`;
}

function plainTextRule({ plainText }) {
  return plainText ? `${outrankGitlab(GITLAB.codeCell)} span { color: inherit !important; }` : '';
}

function zoomRule({ zoom }) {
  if (zoom === 100) {
    return '';
  }
  const lineHeight = (GITLAB.codeLineHeight * zoom) / 100;
  return [
    `:is(${GITLAB.codeText}) { zoom: ${zoom}%; }`,
    `${GITLAB.codeMargin} { line-height: ${lineHeight}px !important; }`,
  ].join('\n');
}

function buildDiffCss(settings) {
  const added = { background: settings.addedBg, text: settings.addedFg };
  const removed = { background: settings.removedBg, text: settings.removedFg };

  return [
    plainTextRule(settings),
    zoomRule(settings),
    lineRule(GITLAB.addedLine, settings.addedLine, settings.addedLineOpacity),
    lineRule(GITLAB.removedLine, settings.removedLine, settings.removedLineOpacity),
    wordRule(GITLAB.addedWord, added, settings),
    wordRule(GITLAB.removedWord, removed, settings),
    highlightRule(ADDED_HIGHLIGHT, added, settings),
    highlightRule(REMOVED_HIGHLIGHT, removed, settings),
  ].join('\n');
}
