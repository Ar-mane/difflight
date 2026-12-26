/* exported COLOR_PRESETS */

const GREEN = { addedBg: '#86e5a2', addedFg: '#03401b' };
const ORANGE = { removedBg: '#ffd0a3', removedFg: '#7a2e00' };

const COLOR_PRESETS = {
  'Vert vif': { ...GREEN, ...ORANGE },
  Violet: { addedBg: '#dccbff', addedFg: '#3b1a78', ...ORANGE },
  Turquoise: { addedBg: '#93e4de', addedFg: '#064340', ...ORANGE },
  Bleu: { addedBg: '#b6d4fe', addedFg: '#0a3069', ...ORANGE },
  'Vert et rouge': { ...GREEN, removedBg: '#ffb3ad', removedFg: '#6e0b06' },
  Jaune: { addedBg: '#ffe600', addedFg: '#000000', removedBg: '#ffe600', removedFg: '#000000' },
};
