import { expect, test } from 'vitest';
import { DEFAULT_SETTINGS } from '../lib/settings';
import { measureContrast } from './color';
import { PALETTES } from './palettes';

test.each(PALETTES)('$name is easy to read', ({ settings }) => {
  expect(measureContrast(settings.addedBg, settings.addedFg)).toBeGreaterThan(4.5);
  expect(measureContrast(settings.removedBg, settings.removedFg)).toBeGreaterThan(4.5);
});

test('starts with the first palette', () => {
  expect(DEFAULT_SETTINGS).toMatchObject(PALETTES[0]?.settings ?? {});
});
