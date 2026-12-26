import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadScripts } from './helpers/load-scripts.js';

const read = loadScripts([
  'shared/settings.js',
  'shared/gitlab-selectors.js',
  'shared/diff-css.js',
]);

function findRule(selector, settings = {}) {
  const css = read('buildDiffCss')({ ...read('DEFAULT_SETTINGS'), ...settings });
  return css.split('\n').find((rule) => rule.includes(selector));
}

test('colours added and removed lines with their opacity', () => {
  const settings = { addedLine: '#010101', addedLineOpacity: 20, removedLine: '#020202' };
  assert.match(findRule('td[data-change=added]', settings), /#010101 20%, transparent/);
  assert.match(findRule('td[data-change=removed]', settings), /#020202 7%, transparent/);
});

test('gives the same colours to the words GitLab marks and to the highlights', () => {
  const settings = {
    addedBg: '#010101',
    addedFg: '#020202',
    removedBg: '#030303',
    removedFg: '#040404',
  };
  for (const selector of ['.idiff.addition', '::highlight(difflight-added)']) {
    assert.match(findRule(selector, settings), /background.*: #010101.* color: #020202/);
  }
  for (const selector of ['.idiff.deletion', '::highlight(difflight-removed)']) {
    assert.match(findRule(selector, settings), /background.*: #030303.* color: #040404/);
  }
});

test('makes changed words bold and underlined when asked', () => {
  const plain = findRule('.idiff.addition', { bold: false, underline: false });
  assert.match(plain, /text-decoration: none.*font-weight: inherit/);
  const strong = findRule('.idiff.addition', { bold: true, underline: true });
  assert.match(strong, /text-decoration: underline.*font-weight: 600/);
});

test('changes the size and the syntax colours only when asked', () => {
  assert.equal(findRule('zoom'), undefined);
  assert.equal(findRule('span'), undefined);
  assert.match(findRule('zoom', { zoom: 120 }), /zoom: 120%/);
  assert.match(findRule('td.rd-line-number', { zoom: 120 }), /line-height: 24px/);
  assert.match(findRule('span', { plainText: true }), /color: inherit !important/);
});
