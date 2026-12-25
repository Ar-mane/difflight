// Loaded by the content script, the options page and the service worker.
const DEFAULTS = {
  enabled: true,
  addedBg: '#86e5a2', addedFg: '#03401b',
  removedBg: '#ffd0a3', removedFg: '#7a2e00',
  addedLine: '#2ea043', addedLineOpacity: 8,
  removedLine: '#da3633', removedLineOpacity: 7,
  bold: true, underline: false, plainText: false, zoom: 100,
  markAdded: true, markRemoved: false, markWholeFiles: false,
};
const LIMITS = { addedLineOpacity: [0, 50], removedLineOpacity: [0, 50], zoom: [80, 160] };
const DEFAULT_PROFILE = 'Par défaut';

// Keeps only known settings with a valid value: an imported file is not trusted.
function clean(raw) {
  const valid = (key, value) => {
    if (typeof value !== typeof DEFAULTS[key]) return false;
    if (typeof value === 'string') return /^#[0-9a-f]{6}$/i.test(value);
    return !LIMITS[key] || (value >= LIMITS[key][0] && value <= LIMITS[key][1]);
  };
  return Object.fromEntries(Object.entries(DEFAULTS).map(([k, d]) => [k, valid(k, raw?.[k]) ? raw[k] : d]));
}

// Stored as: sites, active, and one `profile:<name>` key each, since Chrome limits a key to 8 KB.
async function load() {
  const raw = await chrome.storage.sync.get(null);
  const profiles = Object.fromEntries(Object.entries(raw)
    .filter(([key]) => key.startsWith('profile:'))
    .map(([key, value]) => [key.slice(8), clean(value)]));
  if (!Object.keys(profiles).length) profiles[DEFAULT_PROFILE] = clean();
  const active = Object.hasOwn(profiles, raw.active) ? raw.active : Object.keys(profiles)[0];
  return { sites: raw.sites ?? [], profiles, active, settings: profiles[active] };
}

// Recent GitLab first, then the page of older versions
const ROW = 'tr.rd-hunk-lines, .line_holder';
const CELL = {
  added: 'td.rd-line-content[data-change=added], .line_content.new',
  removed: 'td.rd-line-content[data-change=removed], .line_content.old',
};

function buildCss(s) {
  const tint = (color, percent) => `background: color-mix(in srgb, ${color} ${percent}%, transparent) !important;`;
  const line = s.underline ? 'underline' : 'none';
  const word = (bg, fg) =>
    `{ background: ${bg} !important; color: ${fg} !important; text-decoration: ${line} !important; font-weight: ${s.bold ? 600 : 'inherit'} !important; }`;
  const zone = (bg, fg) => `{ background-color: ${bg}; color: ${fg}; text-decoration: ${line}; }`;
  // :not(#_) outranks GitLab's own !important backgrounds
  return `
${s.plainText ? ':is(td.rd-line-content, .line_content):not(#_) span { color: inherit !important; }' : ''}
${s.zoom === 100 ? '' : `:is(pre.rd-line-text, .line_content) { zoom: ${s.zoom}%; }`}
:is(td[data-change=added], .line_content.new, .diff-line-num.new):not(#_) { ${tint(s.addedLine, s.addedLineOpacity)} }
:is(td[data-change=removed], .line_content.old, .diff-line-num.old):not(#_) { ${tint(s.removedLine, s.removedLineOpacity)} }
:is(.idiff.addition, .line_content.new .idiff):not(#_), :is(.idiff.addition, .line_content.new .idiff):not(#_) * ${word(s.addedBg, s.addedFg)}
:is(.idiff.deletion, .line_content.old .idiff):not(#_), :is(.idiff.deletion, .line_content.old .idiff):not(#_) * ${word(s.removedBg, s.removedFg)}
::highlight(difflight-added) ${zone(s.addedBg, s.addedFg)}
::highlight(difflight-removed) ${zone(s.removedBg, s.removedFg)}`;
}

function common(text, other) {
  const max = Math.min(text.length, other.length);
  let start = 0, end = 0;
  while (start < max && text[start] === other[start]) start++;
  while (end < max - start && text.at(-1 - end) === other.at(-1 - end)) end++;
  return [start, end];
}

// The part of `text` that the closest line of `others` does not have, as [from, to], or null.
// shortcut: one zone per line; use a word diff if zones get too wide.
function changedZone(text, others) {
  text = text.trimEnd();
  let best = [0, 0];
  for (const other of others) {
    const o = other.trimEnd();
    const c = common(text, o);
    const size = c[0] + c[1];
    // under half in common, it is another line and not an edit of this one
    if (size > best[0] + best[1] && size * 2 >= Math.min(text.length, o.length)) best = c;
  }
  let [from, end] = best;
  const to = text.length - end;
  while (from < to && /\s/.test(text[from])) from++;
  return from < to ? [from, to] : null;
}

// Any address of the GitLab (a merge request too) gives its site; null when it is not a web address.
function siteOf(address) {
  try {
    const { protocol, hostname } = new URL(address.includes('://') ? address : `https://${address}`);
    return /^https?:$/.test(protocol) && hostname ? `${protocol}//${hostname}` : null;
  } catch {
    return null;
  }
}

const allowed = (site) => chrome.permissions.contains({ origins: [`${site}/*`] });
