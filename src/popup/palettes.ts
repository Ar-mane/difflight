import type { Settings } from '../lib/settings';

type Side<Name extends 'added' | 'removed'> = Pick<
  Settings,
  `${Name}Bg` | `${Name}Fg` | `${Name}Line`
>;
type Palette = Side<'added'> & Side<'removed'>;

const GREEN_AND_RED_LINES = { addedLine: '#2ea043', removedLine: '#da3633' };
const BLUE_AND_ORANGE_LINES = { addedLine: '#1f7ae0', removedLine: '#e8730c' };
const WHITE_TEXT = { addedFg: '#ffffff', removedFg: '#ffffff' };

const COLORS: Record<string, Palette> = {
  'Green and red': {
    addedBg: '#6fdd8b',
    addedFg: '#03351a',
    removedBg: '#ff9d95',
    removedFg: '#570a06',
    ...GREEN_AND_RED_LINES,
  },
  'Blue and orange': {
    addedBg: '#8cc4ff',
    addedFg: '#062a52',
    removedBg: '#ffb566',
    removedFg: '#4d2300',
    ...BLUE_AND_ORANGE_LINES,
  },
  'Teal and pink': {
    addedBg: '#5fdcd0',
    addedFg: '#03332f',
    addedLine: '#0d9488',
    removedBg: '#ff9fcb',
    removedFg: '#5a0831',
    removedLine: '#d6247b',
  },
  'Strong green': {
    addedBg: '#1a7f37',
    removedBg: '#cf222e',
    ...WHITE_TEXT,
    ...GREEN_AND_RED_LINES,
  },
  'Strong blue': {
    addedBg: '#0a5fc2',
    removedBg: '#b84a00',
    ...WHITE_TEXT,
    ...BLUE_AND_ORANGE_LINES,
  },
  'Yellow marker': {
    addedBg: '#ffe600',
    addedFg: '#000000',
    removedBg: '#ffe600',
    removedFg: '#000000',
    ...GREEN_AND_RED_LINES,
  },
};

const LINE_OPACITY = { addedLineOpacity: 14, removedLineOpacity: 14 };

/** A palette sets the words and the lines together, so that their colours always match. */
export const PALETTES = Object.entries(COLORS).map(([name, colors]) => ({
  name,
  settings: { ...colors, ...LINE_OPACITY },
}));
