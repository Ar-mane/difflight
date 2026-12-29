import { browser } from 'wxt/browser';

export const GITHUB_SITE = 'https://github.com';

/** The port is left out: Chrome's site patterns then match every port. */
export function toSite(address: string): string | null {
  const link = address.includes('://') ? address : `https://${address}`;
  if (!URL.canParse(link)) {
    return null;
  }
  const { protocol, hostname } = new URL(link);
  const isWebAddress = ['http:', 'https:'].includes(protocol) && hostname !== '';
  return isWebAddress ? `${protocol}//${hostname}` : null;
}

export const sitePattern = (site: string) => `${site}/*`;

/** A company can host GitHub at its own address: only the user really knows what a site is. */
export const looksLikeGithub = (address: string) =>
  /^https:\/\/(?:[^/]*\b(?:github|ghe)\b|(?:[^/]+\/){3}pulls?\b)/.test(address);

export const hasSiteAccess = (site: string) =>
  browser.permissions.contains({ origins: [sitePattern(site)] });
