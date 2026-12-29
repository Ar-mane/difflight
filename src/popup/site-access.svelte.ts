import { browser } from 'wxt/browser';
import { removeGithubToken } from '../lib/github-token';
import { hasSiteAccess, sitePattern } from '../lib/sites';
import type { PopupState } from './popup-state.svelte';

const removeAccess = (site: string) => browser.permissions.remove({ origins: [sitePattern(site)] });

/** The sites that Chrome allows. It only changes from the pop-up while it is open. */
class AllowedSites {
  #sites = $state.raw<string[]>([]);

  has = (site: string) => this.#sites.includes(site);

  async refresh(sites: string[]) {
    const access = await Promise.all(sites.map(hasSiteAccess));
    this.#sites = sites.filter((_, index) => access[index]);
  }
}

export const allowedSites = new AllowedSites();

/** Chrome only asks right after a click: nothing may be awaited before this. */
const requestAccess = (site: string) =>
  browser.permissions.request({ origins: [sitePattern(site)] });

async function showAccess(popup: PopupState, site: string, isAllowed: boolean) {
  if (isAllowed) {
    popup.showStatus(`Active on ${site}. Reload the page if needed.`);
  } else {
    popup.showStatus(`Access denied: Difflight cannot run on ${site}.`, true);
  }
  await popup.refresh();
  return isAllowed;
}

export const allowSite = async (popup: PopupState, site: string) =>
  showAccess(popup, site, await requestAccess(site));

/** Tells whether Difflight now runs on the site. */
export async function addSite(popup: PopupState, site: string, isGithub: boolean) {
  const { sites, githubs } = popup;
  if (sites.includes(site)) {
    return allowSite(popup, site);
  }
  // Chrome's request can close the pop-up, so the site is saved before the answer
  const saving = popup.save({
    sites: [...sites, site],
    githubs: isGithub ? [...githubs, site] : githubs,
  });
  const isAllowed = await requestAccess(site);
  if (!(await saving)) {
    // Do not keep access to a site that the list does not show
    await removeAccess(site);
    return false;
  }
  if (!isAllowed) {
    await popup.save({ sites, githubs });
  }
  return showAccess(popup, site, isAllowed);
}

export async function removeSite(popup: PopupState, site: string) {
  const isKept = (otherSite: string) => otherSite !== site;
  const { sites, githubs } = popup;
  if (await popup.save({ sites: sites.filter(isKept), githubs: githubs.filter(isKept) })) {
    // First, so that nothing can leave the token behind
    await removeGithubToken(site);
    await removeAccess(site);
    popup.showStatus(`${site} removed.`);
    await popup.refresh();
  }
}
