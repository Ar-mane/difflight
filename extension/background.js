importScripts('shared.js');

const SCRIPT = { id: 'diff', js: ['shared.js', 'diff.js'], runAt: 'document_start' };

async function register() {
  const { sites } = await load();
  const matches = [];
  for (const site of sites) if (await allowed(site)) matches.push(`${site}/*`);
  if ((await chrome.scripting.getRegisteredContentScripts({ ids: [SCRIPT.id] })).length) {
    await chrome.scripting.unregisterContentScripts({ ids: [SCRIPT.id] });
  }
  if (!matches.length) return;
  await chrome.scripting.registerContentScripts([{ ...SCRIPT, matches }]);
  // pages already open: no reload needed
  for (const tab of await chrome.tabs.query({ url: matches })) {
    const target = { tabId: tab.id };
    try {
      const [{ result }] = await chrome.scripting.executeScript({ target, func: () => !!globalThis.difflight });
      if (!result) await chrome.scripting.executeScript({ target, files: SCRIPT.js });
    } catch { /* a sleeping or error page: it gets the script when it loads */ }
  }
}

// one at a time: permission and storage events come together
let queue = Promise.resolve();
const update = () => (queue = queue.then(register).catch(console.error));

chrome.permissions.onAdded.addListener(update);
chrome.permissions.onRemoved.addListener(update);
chrome.storage.sync.onChanged.addListener((changes) => { if (changes.sites) update(); });

// The click gives access to the current tab's address: offer it in the settings
chrome.action.onClicked.addListener(async (tab) => {
  const site = siteOf(tab.url ?? '');
  chrome.tabs.create({ url: `options.html${site ? `?site=${encodeURIComponent(site)}` : ''}` });
});

// Chrome drops registered content scripts on every update
chrome.runtime.onInstalled.addListener(async () => {
  const { url, ...old } = await chrome.storage.sync.get(null);
  if (url) { // version 2.0 had one address and no profile
    await chrome.storage.sync.set({ sites: [url], [`profile:${DEFAULT_PROFILE}`]: clean(old) });
    await chrome.storage.sync.remove(['url', ...Object.keys(DEFAULTS)]);
  }
  await update();
  if (!(await load()).sites.length) chrome.runtime.openOptionsPage();
});
