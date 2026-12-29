import { browser } from 'wxt/browser';
import { GITHUB_SITE } from './sites';

// Version 1.0 only knew github.com, and kept its token without the address
const storageKey = (site: string) =>
  site === GITHUB_SITE ? 'github-token' : `github-token:${site}`;

/** Kept apart from the settings, which Chrome copies to the user's other computers. */
export async function readGithubToken(site: string): Promise<string> {
  const key = storageKey(site);
  const stored = await browser.storage.local.get<Record<string, string>>(key);
  return stored[key] ?? '';
}

export const saveGithubToken = (site: string, token: string) =>
  browser.storage.local.set({ [storageKey(site)]: token });

export const removeGithubToken = (site: string) => browser.storage.local.remove(storageKey(site));

/** Pages and content scripts have no reason to read it. */
export const protectGithubToken = () =>
  browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
