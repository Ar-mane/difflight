/* global DEFAULT_SETTINGS, DEFAULT_PROFILE_NAME, cleanSettings, profileKey, loadState */
/* global sitePattern, hasSiteAccess, findIcon, requestGithub */

importScripts('shared/settings.js', 'shared/sites.js', 'icons/find-icon.js', 'hosts/github-api.js');

const CONTENT_SCRIPT_ID = 'diff';
const CONTENT_STYLE_FILES = ['shared/design.css'];

// They share one scope, so a file comes after the ones it uses
const CONTENT_SCRIPT_FILES = [
  'shared/settings.js',
  'shared/create-element.js',
  'shared/gitlab-selectors.js',
  'shared/diff-css.js',
  'content/changed-part.js',
  'content/change-blocks.js',
  'content/changed-text.js',
  'content/paint-diff.js',
  'hosts/change-address.js',
  'content/review-launcher.js',
  'content/main.js',
];

// Only loaded in the pages where a review is opened
const REVIEW_SCRIPT_FILES = [
  'vendor/highlight/highlight.min.js',
  'hosts/parse-patch.js',
  'hosts/gitlab-api.js',
  'hosts/gitlab-decision.js',
  'hosts/gitlab.js',
  'hosts/github.js',
  'review/quick-look.js',
  'review/reviewed-files.js',
  'review/review-tree.js',
  'review/tree-icon.js',
  'review/syntax.js',
  'review/changed-words.js',
  'review/safe-html.js',
  'review/composer.js',
  'review/thread-view.js',
  'review/diff-view.js',
  'review/file-list.js',
  'review/review-resizer.js',
  'review/decision-buttons.js',
  'review/diff-zoom.js',
  'review/title-bar.js',
  'review/review-screen.js',
  'review/review.js',
];

async function findAllowedPatterns() {
  const { sites } = await loadState();
  const access = await Promise.all(sites.map(hasSiteAccess));
  return sites.filter((_, index) => access[index]).map(sitePattern);
}

async function unregisterContentScript() {
  const filter = { ids: [CONTENT_SCRIPT_ID] };
  const registered = await chrome.scripting.getRegisteredContentScripts(filter);
  if (registered.length > 0) {
    await chrome.scripting.unregisterContentScripts(filter);
  }
}

async function startInOpenTab(tabId) {
  const target = { tabId };
  try {
    const [{ result: isRunning }] = await chrome.scripting.executeScript({
      target,
      func: () => Boolean(globalThis.difflight),
    });
    if (!isRunning) {
      await chrome.scripting.insertCSS({ target, files: CONTENT_STYLE_FILES });
      await chrome.scripting.executeScript({ target, files: CONTENT_SCRIPT_FILES });
    }
  } catch {
    // A sleeping or error page: it gets the script when it loads
  }
}

async function updateContentScript() {
  const matches = await findAllowedPatterns();
  await unregisterContentScript();
  if (matches.length === 0) {
    return;
  }
  await chrome.scripting.registerContentScripts([
    {
      id: CONTENT_SCRIPT_ID,
      css: CONTENT_STYLE_FILES,
      js: CONTENT_SCRIPT_FILES,
      matches,
      runAt: 'document_start',
    },
  ]);
  for (const tab of await chrome.tabs.query({ url: matches })) {
    await startInOpenTab(tab.id);
  }
}

// Permission and storage events come together: handle them one at a time
let updateQueue = Promise.resolve();
function queueUpdate() {
  updateQueue = updateQueue.then(updateContentScript).catch(console.error);
  return updateQueue;
}

// Version 2.0 had one address and no profile: its settings were at the top level
async function migrateFromVersion2() {
  const { url, ...oldSettings } = await chrome.storage.sync.get(null);
  if (!url) {
    return;
  }
  await chrome.storage.sync.set({
    sites: [url],
    [profileKey(DEFAULT_PROFILE_NAME)]: cleanSettings(oldSettings),
  });
  await chrome.storage.sync.remove(['url', ...Object.keys(DEFAULT_SETTINGS)]);
}

// The GitHub token is there: pages and content scripts have no reason to read it
chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });

chrome.permissions.onAdded.addListener(queueUpdate);
chrome.permissions.onRemoved.addListener(queueUpdate);
chrome.storage.sync.onChanged.addListener((changes) => {
  if (changes.sites) {
    queueUpdate();
  }
});

async function loadReview(_message, { tab }) {
  const target = { tabId: tab.id };
  const [{ result: isLoaded }] = await chrome.scripting.executeScript({
    target,
    func: () => Boolean(globalThis.openReview),
  });
  if (!isLoaded) {
    await chrome.scripting.executeScript({ target, files: REVIEW_SCRIPT_FILES });
  }
  const style = await fetch(chrome.runtime.getURL('review/review.css'));
  return style.text();
}

const MESSAGE_HANDLERS = {
  'find-icon': ({ icon }) => findIcon(icon),
  'load-review': loadReview,
  'github-request': requestGithub,
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const handler = MESSAGE_HANDLERS[message.type];
  if (!handler) {
    return false;
  }
  handler(message, sender).then(sendResponse, (error) => {
    console.error(error);
    sendResponse(null);
  });
  // Tells Chrome that the answer comes later
  return true;
});

async function openPopup() {
  try {
    await chrome.action.openPopup();
  } catch {
    // Older Chrome, or no window in front: the user clicks the icon instead
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await migrateFromVersion2();
  // Chrome drops registered content scripts on every update
  await queueUpdate();
  const { sites } = await loadState();
  if (sites.length === 0) {
    await openPopup();
  }
});
