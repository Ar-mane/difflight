import { browser } from 'wxt/browser';

const STORAGE_KEY = 'github-token';

/** Kept apart from the settings, which Chrome copies to the user's other computers. */
export async function readGithubToken(): Promise<string> {
  const stored = await browser.storage.local.get<Record<string, string>>(STORAGE_KEY);
  return stored[STORAGE_KEY] ?? '';
}

export const saveGithubToken = (token: string) =>
  browser.storage.local.set({ [STORAGE_KEY]: token });

export const removeGithubToken = () => browser.storage.local.remove(STORAGE_KEY);

/** Pages and content scripts have no reason to read it. */
export const protectGithubToken = () =>
  browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
