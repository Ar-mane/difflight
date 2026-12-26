import { browser } from 'wxt/browser';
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

/** Tells whether Difflight now runs on the site. */
export async function allowSite(popup: PopupState, site: string): Promise<boolean> {
  const { sites } = popup;
  const isNew = !sites.includes(site);
  // Chrome's request can close the pop-up, so the site is saved before the answer. The save is
  // not awaited yet, because Chrome only asks right after a click.
  const saving = isNew ? popup.save({ sites: [...sites, site] }) : true;
  const isAllowed = await browser.permissions.request({ origins: [sitePattern(site)] });

  if (!(await saving)) {
    // Do not keep access to a site that the list does not show
    await removeAccess(site);
    return false;
  }
  if (!isAllowed) {
    await popup.save({ sites });
    popup.showStatus(`Access denied: Difflight cannot colour ${site}.`, true);
    return false;
  }
  popup.showStatus(`Active on ${site}. Reload the page if needed.`);
  await popup.refresh();
  return true;
}

export async function removeSite(popup: PopupState, site: string) {
  const sites = popup.sites.filter((otherSite) => otherSite !== site);
  if (await popup.save({ sites })) {
    await removeAccess(site);
    popup.showStatus(`${site} removed.`);
    await popup.refresh();
  }
}
