import { browser } from 'wxt/browser';
import { loadState } from './settings';
import { hasSiteAccess, sitePattern } from './sites';

// WXT builds them from entrypoints/page.content.ts, review.ts and schema.ts
const PAGE_SCRIPT = '/content-scripts/page.js';
export const REVIEW_SCRIPT = '/review.js';
export const SCHEMA_SCRIPT = '/schema.js';

const SCRIPT_ID = 'page';

async function findAllowedPatterns(): Promise<string[]> {
  const { sites } = await loadState();
  const access = await Promise.all(sites.map(hasSiteAccess));
  return sites.filter((_, index) => access[index]).map(sitePattern);
}

async function unregister() {
  const filter = { ids: [SCRIPT_ID] };
  const registered = await browser.scripting.getRegisteredContentScripts(filter);
  if (registered.length > 0) {
    await browser.scripting.unregisterContentScripts(filter);
  }
}

async function startInOpenTab(tabId: number) {
  try {
    await browser.scripting.executeScript({ target: { tabId }, files: [PAGE_SCRIPT] });
  } catch {
    // A sleeping or error page: it gets the script when it loads
  }
}

async function updateRegistration() {
  const matches = await findAllowedPatterns();
  await unregister();
  if (matches.length === 0) {
    return;
  }
  await browser.scripting.registerContentScripts([
    { id: SCRIPT_ID, js: [PAGE_SCRIPT], matches, runAt: 'document_start' },
  ]);
  const tabs = await browser.tabs.query({ url: matches });
  await Promise.all(tabs.map(({ id }) => id !== undefined && startInOpenTab(id)));
}

// Permission and storage events come together: handle them one at a time
let queue = Promise.resolve();

/** Runs the page script on the sites of the user, and only where Chrome allows it. */
export function queueRegistration(): Promise<void> {
  queue = queue.then(updateRegistration).catch(console.error);
  return queue;
}
