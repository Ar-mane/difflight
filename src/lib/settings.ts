import { browser } from 'wxt/browser';
import { GITHUB_SITE } from './sites';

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
  /** Files that the user only wants to look at quickly, such as `*.Designer.cs`, one per line or with commas. */
  quickLook: '',
};

export type Settings = typeof DEFAULT_SETTINGS;

export interface State {
  sites: string[];
  /** Those of the sites that run GitHub. The others run GitLab. */
  githubs: string[];
  settings: Settings;
}

export const NUMBER_LIMITS = {
  addedLineOpacity: { min: 0, max: 50 },
  removedLineOpacity: { min: 0, max: 50 },
  zoom: { min: 80, max: 160 },
};

// Far below the 8 KB that Chrome allows for all the settings
export const MAX_QUICK_LOOK_LENGTH = 1000;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
export const isColor = (value: string) => HEX_COLOR.test(value);

const hasLimits = (name: string): name is keyof typeof NUMBER_LIMITS => name in NUMBER_LIMITS;

function isValidSetting(name: string, value: unknown, defaultValue: unknown): boolean {
  if (typeof value !== typeof defaultValue) {
    return false;
  }
  if (typeof value === 'string' && name === 'quickLook') {
    return value.length <= MAX_QUICK_LOOK_LENGTH;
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

/** What is stored can be old or damaged, and ends up in a style sheet. */
export function cleanSettings(raw?: unknown): Settings {
  const rawSettings = (raw ?? {}) as Record<string, unknown>;
  const entries = Object.entries(DEFAULT_SETTINGS).map(([name, defaultValue]) => {
    const value = rawSettings[name];
    return [name, isValidSetting(name, value, defaultValue) ? value : defaultValue];
  });
  return Object.fromEntries(entries) as Settings;
}

// Version 1.0 kept the settings in profiles
const findSettings = ({ settings, active = 'Default', ...stored }: Record<string, unknown>) =>
  settings ?? stored[`profile:${active}`];

export async function loadState(): Promise<State> {
  const stored = await browser.storage.sync.get<Record<string, unknown>>(null);
  const { sites = [], githubs = [] } = stored as Partial<State>;
  return {
    sites,
    githubs: sites.filter((site) => site === GITHUB_SITE || githubs.includes(site)),
    settings: cleanSettings(findSettings(stored)),
  };
}

export const saveSettings = (settings: Settings) => browser.storage.sync.set({ settings });
