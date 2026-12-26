import { cleanSettings, type Settings } from '../lib/settings';

export const MAX_NAME_LENGTH = 40;

const isPlainObject = (value: unknown) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads a profile that somebody else copied. Throws when it is something else. */
export function parseProfile(code: string): { name: string; settings: Settings } {
  const { name, settings } = JSON.parse(code);
  if (typeof name !== 'string' || !name.trim() || !isPlainObject(settings)) {
    throw new Error('Not a Difflight profile');
  }
  return {
    name: name.trim().slice(0, MAX_NAME_LENGTH),
    settings: cleanSettings(settings),
  };
}
