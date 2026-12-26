import { expect, test } from 'vitest';
import { toHex, toHsl } from './color';

test('gives back the same colour after the sliders', () => {
  for (const color of ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ff00ff']) {
    expect(toHex(toHsl(color))).toBe(color);
  }
});
