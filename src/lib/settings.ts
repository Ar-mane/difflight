import { browser } from 'wxt/browser';

export const DEFAULT_SETTINGS = {
  enabled: true,
  addedBg: '#6fdd8b',
  addedFg: '#03351a',
  removedBg: '#ff9d95',
  removedFg: '#570a06',
  addedLine: '#2ea043',
  addedLineOpacity: 14,
  removedLine: '#da3633',
  removedLineOpacity: 14,
  resolved: '#2ea043',
  bold: true,
  underline: false,
  plainText: false,
  zoom: 100,
  markAdded: true,
  markRemoved: false,
  markWholeFiles: false,
  reviewButton: true,
};

export type Settings = typeof DEFAULT_SETTINGS;

export interface State {
  sites: string[];
  profiles: Record<string, Settings>;
  activeProfile: string;
  settings: Settings;
}

export const NUMBER_LIMITS = {
  addedLineOpacity: { min: 0, max: 50 },
  removedLineOpacity: { min: 0, max: 50 },
  zoom: { min: 80, max: 160 },
};

export const DEFAULT_PROFILE_NAME = 'Default';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
export const isColor = (value: string) => HEX_COLOR.test(value);

// One storage key per profile, because Chrome limits each key to 8 KB
const PROFILE_PREFIX = 'profile:';
export const profileKey = (profileName: string) => `${PROFILE_PREFIX}${profileName}`;

const hasLimits = (name: string): name is keyof typeof NUMBER_LIMITS => name in NUMBER_LIMITS;

function isValidSetting(name: string, value: unknown, defaultValue: unknown): boolean {
  if (typeof value !== typeof defaultValue) {
    return false;
  }
  if (typeof value === 'string') {
    return isColor(value);
  }
  if (typeof value === 'number' && hasLimits(name)) {
    const { min, max } = NUMBER_LIMITS[name];
    return value >= min && value <= max;
  }
  return true;
}

/** Imported profiles go through here: they are not trusted, and end up in a style sheet. */
export function cleanSettings(raw?: unknown): Settings {
  const rawSettings = (raw ?? {}) as Record<string, unknown>;
  const entries = Object.entries(DEFAULT_SETTINGS).map(([name, defaultValue]) => {
    const value = rawSettings[name];
    return [name, isValidSetting(name, value, defaultValue) ? value : defaultValue];
  });
  return Object.fromEntries(entries) as Settings;
}

function readProfiles(stored: Record<string, unknown>): Record<string, Settings> {
  const profiles = Object.entries(stored)
    .filter(([key]) => key.startsWith(PROFILE_PREFIX))
    .map(([key, settings]) => [key.slice(PROFILE_PREFIX.length), cleanSettings(settings)]);

  return profiles.length === 0
    ? { [DEFAULT_PROFILE_NAME]: cleanSettings() }
    : Object.fromEntries(profiles);
}

export async function loadState(): Promise<State> {
  const stored = await browser.storage.sync.get<Record<string, unknown>>(null);
  const profiles = readProfiles(stored);
  const wantedProfile = String(stored.active);
  const [firstProfile = DEFAULT_PROFILE_NAME] = Object.keys(profiles);
  const activeProfile = Object.hasOwn(profiles, wantedProfile) ? wantedProfile : firstProfile;

  return {
    sites: (stored.sites as string[] | undefined) ?? [],
    profiles,
    activeProfile,
    settings: profiles[activeProfile] ?? cleanSettings(),
  };
}
