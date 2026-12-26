import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadScripts } from './helpers/load-scripts.js';

const read = loadScripts(['popup/color.js']);
const [toHex, toHsl, measureContrast] = ['toHex', 'toHsl', 'measureContrast'].map(read);

const COLORS = [
  ['#000000', { hue: 0, saturation: 0, lightness: 0 }],
  ['#ffffff', { hue: 0, saturation: 0, lightness: 100 }],
  ['#ff0000', { hue: 0, saturation: 100, lightness: 50 }],
  ['#00ff00', { hue: 120, saturation: 100, lightness: 50 }],
  ['#0000ff', { hue: 240, saturation: 100, lightness: 50 }],
  ['#ff00ff', { hue: 300, saturation: 100, lightness: 50 }],
];

for (const [hex, hsl] of COLORS) {
  test(`converts ${hex} both ways`, () => {
    assert.deepEqual({ ...toHsl(hex) }, hsl);
    assert.equal(toHex(hsl), hex);
  });
}

test('measures contrast as WCAG does, in any order', () => {
  assert.equal(measureContrast('#000000', '#ffffff'), 21);
  assert.equal(measureContrast('#ffffff', '#000000'), 21);
  assert.equal(measureContrast('#777777', '#ffffff').toFixed(2), '4.48');
});
