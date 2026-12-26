/* exported DEFAULT_SETTINGS, DEFAULT_PROFILE_NAME, NUMBER_LIMITS */
/* exported GITHUB_TOKEN_KEY, profileKey, cleanSettings, loadState */

const DEFAULT_SETTINGS = {
  enabled: true,
  addedBg: '#86e5a2',
  addedFg: '#03401b',
  removedBg: '#ffd0a3',
  removedFg: '#7a2e00',
  addedLine: '#2ea043',
  addedLineOpacity: 8,
  removedLine: '#da3633',
  removedLineOpacity: 7,
  bold: true,
  underline: false,
  plainText: false,
  zoom: 100,
  markAdded: true,
  markRemoved: false,
  markWholeFiles: false,
  reviewButton: true,
};

const NUMBER_LIMITS = {
  addedLineOpacity: { min: 0, max: 50 },
  removedLineOpacity: { min: 0, max: 50 },
  zoom: { min: 80, max: 160 },
};

// Kept apart from the settings, which Chrome copies to the user's other computers
const GITHUB_TOKEN_KEY = 'github-token';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const DEFAULT_PROFILE_NAME = 'Default';

// One storage key per profile, because Chrome limits each key to 8 KB
const PROFILE_PREFIX = 'profile:';
const profileKey = (profileName) => `${PROFILE_PREFIX}${profileName}`;

function isValidSetting(name, value) {
  if (typeof value !== typeof DEFAULT_SETTINGS[name]) {
    return false;
  }
  if (typeof value === 'string') {
    return HEX_COLOR.test(value);
  }
  if (typeof value === 'number') {
    const { min, max } = NUMBER_LIMITS[name];
    return value >= min && value <= max;
  }
  return true;
}

// Imported files go through here: their content is not trusted and ends up in a style sheet
function cleanSettings(rawSettings) {
  const entries = Object.entries(DEFAULT_SETTINGS).map(([name, defaultValue]) => {
    const value = rawSettings?.[name];
    return [name, isValidSetting(name, value) ? value : defaultValue];
  });
  return Object.fromEntries(entries);
}

function readProfiles(stored) {
  const profiles = Object.entries(stored)
    .filter(([key]) => key.startsWith(PROFILE_PREFIX))
    .map(([key, settings]) => [key.slice(PROFILE_PREFIX.length), cleanSettings(settings)]);

  if (profiles.length === 0) {
    return { [DEFAULT_PROFILE_NAME]: cleanSettings() };
  }
  return Object.fromEntries(profiles);
}

async function loadState() {
  const stored = await chrome.storage.sync.get(null);
  const profiles = readProfiles(stored);
  const activeProfile = Object.hasOwn(profiles, stored.active)
    ? stored.active
    : Object.keys(profiles)[0];

  return {
    sites: stored.sites ?? [],
    profiles,
    activeProfile,
    settings: profiles[activeProfile],
  };
}
