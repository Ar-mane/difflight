import { cleanSettings, type Settings } from '../lib/settings';

type Side<Name extends 'added' | 'removed'> = Pick<
  Settings,
  `${Name}Bg` | `${Name}Fg` | `${Name}Line`
>;
type Colors = Side<'added'> & Side<'removed'>;

/** Sets the words and the lines together, so that their colours always match. */
export interface Palette {
  name: string;
  settings: Colors & Pick<Settings, 'addedLineOpacity' | 'removedLineOpacity'>;
}

const ADDED = {
  green: { addedBg: '#6fdd8b', addedFg: '#03351a', addedLine: '#2ea043' },
  blue: { addedBg: '#8cc4ff', addedFg: '#062a52', addedLine: '#1f7ae0' },
  teal: { addedBg: '#5fdcd0', addedFg: '#03332f', addedLine: '#0d9488' },
  purple: { addedBg: '#c9b3ff', addedFg: '#2a0f63', addedLine: '#7c4ddb' },
  softGreen: { addedBg: '#c5ebcf', addedFg: '#12401f', addedLine: '#5aa872' },
  yellow: { addedBg: '#ffe600', addedFg: '#000000', addedLine: '#2ea043' },
  strongGreen: { addedBg: '#1a7f37', addedFg: '#ffffff', addedLine: '#2ea043' },
  strongBlue: { addedBg: '#0a5fc2', addedFg: '#ffffff', addedLine: '#1f7ae0' },
  strongTeal: { addedBg: '#0b6e69', addedFg: '#ffffff', addedLine: '#0d9488' },
};
const REMOVED = {
  red: { removedBg: '#ff9d95', removedFg: '#570a06', removedLine: '#da3633' },
  orange: { removedBg: '#ffb566', removedFg: '#4d2300', removedLine: '#e8730c' },
  pink: { removedBg: '#ff9fcb', removedFg: '#5a0831', removedLine: '#d6247b' },
  amber: { removedBg: '#ffcf5c', removedFg: '#452e00', removedLine: '#d19200' },
  grey: { removedBg: '#c9ced6', removedFg: '#2a2f37', removedLine: '#868d98' },
  softRed: { removedBg: '#f9cfcb', removedFg: '#5c1a15', removedLine: '#d0736b' },
  yellow: { removedBg: '#ffe600', removedFg: '#000000', removedLine: '#da3633' },
  strongRed: { removedBg: '#cf222e', removedFg: '#ffffff', removedLine: '#da3633' },
  strongOrange: { removedBg: '#b84a00', removedFg: '#ffffff', removedLine: '#e8730c' },
  strongPink: { removedBg: '#b3246b', removedFg: '#ffffff', removedLine: '#d6247b' },
};

const combine = (
  name: string,
  added: keyof typeof ADDED,
  removed: keyof typeof REMOVED,
): Palette => ({
  name,
  settings: {
    ...ADDED[added],
    ...REMOVED[removed],
    addedLineOpacity: 14,
    removedLineOpacity: 14,
  },
});

export const PALETTES = [
  combine('Green and red', 'green', 'red'),
  combine('Blue and orange', 'blue', 'orange'),
  combine('Teal and pink', 'teal', 'pink'),
  combine('Blue and red', 'blue', 'red'),
  combine('Purple and orange', 'purple', 'orange'),
  combine('Teal and amber', 'teal', 'amber'),
  combine('Soft green', 'softGreen', 'softRed'),
  combine('Green and grey', 'green', 'grey'),
  combine('Yellow marker', 'yellow', 'yellow'),
  combine('Strong green', 'strongGreen', 'strongRed'),
  combine('Strong blue', 'strongBlue', 'strongOrange'),
  combine('Strong teal', 'strongTeal', 'strongPink'),
];

export function toPalette(name: string, settings: Settings): Palette {
  const { addedBg, addedFg, addedLine, addedLineOpacity } = settings;
  const { removedBg, removedFg, removedLine, removedLineOpacity } = settings;
  return {
    name,
    settings: {
      addedBg,
      addedFg,
      addedLine,
      addedLineOpacity,
      removedBg,
      removedFg,
      removedLine,
      removedLineOpacity,
    },
  };
}

export const cleanPalettes = (stored: Palette[] = []) =>
  stored.map(({ name, settings }) => toPalette(name, cleanSettings(settings)));

export const isUsed = (palette: Palette, settings: Settings) =>
  Object.entries(palette.settings).every(
    ([name, value]) => settings[name as keyof Settings] === value,
  );
