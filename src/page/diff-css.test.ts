import { expect, test } from 'vitest';
import { DEFAULT_SETTINGS } from '../lib/settings';
import { buildDiffCss } from './diff-css';

function findRule(selector: string, settings = {}) {
  const css = buildDiffCss({ ...DEFAULT_SETTINGS, ...settings });
  return css.split('\n').find((rule) => rule.includes(selector));
}

test.each([
  ['td[data-change=added]', { addedLine: '#010101' }],
  ['td[data-change=removed]', { removedLine: '#010101' }],
  ['.idiff.addition', { addedBg: '#010101' }],
  ['.idiff.deletion', { removedBg: '#010101' }],
  ['::highlight(difflight-added)', { addedBg: '#010101' }],
  ['::highlight(difflight-removed)', { removedBg: '#010101' }],
])('gives %s its own colour', (selector, settings) => {
  expect(findRule(selector, settings)).toContain('#010101');
});

test('changes the size and the style of the code only when asked', () => {
  expect(findRule('zoom')).toBe(undefined);
  expect(findRule('zoom', { zoom: 120 })).toContain('zoom: 120%');
  expect(findRule('.idiff.addition', { underline: false })).toContain('text-decoration: none');
  expect(findRule('.idiff.addition', { underline: true })).toContain('text-decoration: underline');
});
