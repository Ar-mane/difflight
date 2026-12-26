import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { requestGithub } from '../hosts/github-api';
import { findIcon } from '../lib/find-icon';
import { protectGithubToken } from '../lib/github-token';
import type { Message } from '../lib/messages';
import { queueRegistration, REVIEW_SCRIPT } from '../lib/registration';
import {
  cleanSettings,
  DEFAULT_PROFILE_NAME,
  DEFAULT_SETTINGS,
  loadState,
  profileKey,
} from '../lib/settings';

// Version 2.0 had one address and no profile: its settings were at the top level
async function migrateFromVersion2() {
  const { url, ...oldSettings } = await browser.storage.sync.get<Record<string, unknown>>(null);
  if (!url) {
    return;
  }
  await browser.storage.sync.set({
    sites: [url],
    [profileKey(DEFAULT_PROFILE_NAME)]: cleanSettings(oldSettings),
  });
  await browser.storage.sync.remove(['url', ...Object.keys(DEFAULT_SETTINGS)]);
}

async function loadReview(tabId: number): Promise<true> {
  await browser.scripting.executeScript({ target: { tabId }, files: [REVIEW_SCRIPT] });
  return true;
}

function answer(message: Message, tabId?: number): Promise<unknown> | null {
  switch (message.type) {
    case 'load-review':
      return tabId === undefined ? null : loadReview(tabId);
    case 'find-icon':
      return findIcon(message.icon);
    case 'github-request':
      return requestGithub(message.question);
    default:
      return null;
  }
}

async function start() {
  await migrateFromVersion2();
  // Chrome drops registered content scripts on every update
  await queueRegistration();
  const { sites } = await loadState();
  if (sites.length === 0) {
    // Older Chrome, or no window in front: the user clicks the icon instead
    await browser.action.openPopup().catch(() => {});
  }
}

export default defineBackground(() => {
  protectGithubToken();
  browser.permissions.onAdded.addListener(queueRegistration);
  browser.permissions.onRemoved.addListener(queueRegistration);
  browser.storage.sync.onChanged.addListener((changes) => {
    if (changes.sites) {
      queueRegistration();
    }
  });
  browser.runtime.onInstalled.addListener(start);
  browser.runtime.onMessage.addListener((message: Message, sender, sendResponse) => {
    const pending = answer(message, sender.tab?.id);
    pending?.then(sendResponse, (error) => {
      console.error(error);
      sendResponse(null);
    });
    // Tells Chrome that the answer comes later
    return pending !== null;
  });
});
