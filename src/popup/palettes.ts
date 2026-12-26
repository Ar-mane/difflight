import type { Settings } from '../lib/settings';

type Palette = Pick<Settings, 'addedBg' | 'addedFg' | 'removedBg' | 'removedFg'>;

const GREEN = { addedBg: '#86e5a2', addedFg: '#03401b' };
const ORANGE = { removedBg: '#ffd0a3', removedFg: '#7a2e00' };

export const PALETTES: Record<string, Palette> = {
  'Bright green': { ...GREEN, ...ORANGE },
  Purple: { addedBg: '#dccbff', addedFg: '#3b1a78', ...ORANGE },
  Turquoise: { addedBg: '#93e4de', addedFg: '#064340', ...ORANGE },
  Blue: { addedBg: '#b6d4fe', addedFg: '#0a3069', ...ORANGE },
  'Green and red': { ...GREEN, removedBg: '#ffb3ad', removedFg: '#6e0b06' },
  Yellow: { addedBg: '#ffe600', addedFg: '#000000', removedBg: '#ffe600', removedFg: '#000000' },
};
