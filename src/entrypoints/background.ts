import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { requestGithub, type GithubQuestion } from '../hosts/github-api';
import { findIcon } from '../lib/find-icon';
import { protectGithubToken } from '../lib/github-token';
import type { Message } from '../lib/messages';
import { queueRegistration, REVIEW_SCRIPT, SCHEMA_SCRIPT } from '../lib/registration';
import { cleanSettings, DEFAULT_SETTINGS, loadState } from '../lib/settings';

type Sender = Parameters<Parameters<typeof browser.runtime.onMessage.addListener>[0]>[1];

// Version 2.0 had one address, and its settings were at the top level
async function migrateFromVersion2() {
  const { url, ...oldSettings } = await browser.storage.sync.get<Record<string, unknown>>(null);
  if (!url) {
    return;
  }
  await browser.storage.sync.set({
    sites: [url],
    settings: cleanSettings(oldSettings),
  });
  await browser.storage.sync.remove(['url', ...Object.keys(DEFAULT_SETTINGS)]);
}

async function loadScript(
  file: typeof REVIEW_SCRIPT | typeof SCHEMA_SCRIPT,
  tabId?: number,
): Promise<boolean> {
  if (tabId === undefined) {
    return false;
  }
  await browser.scripting.executeScript({ target: { tabId }, files: [file] });
  return true;
}

// A page only reaches its own GitHub, and only if the user added it
async function answerGithub(question: GithubQuestion, origin = '') {
  const { githubs } = await loadState();
  return githubs.includes(origin) ? requestGithub(origin, question) : null;
}

function answer(message: Message, { tab, origin }: Sender): Promise<unknown> | null {
  switch (message.type) {
    case 'load-review':
      return loadScript(REVIEW_SCRIPT, tab?.id);
    case 'load-schema':
      return loadScript(SCHEMA_SCRIPT, tab?.id);
    case 'find-icon':
      return findIcon(message.icon);
    case 'github-request':
      return answerGithub(message.question, origin);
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
    const pending = answer(message, sender);
    pending?.then(sendResponse, (error) => {
      console.error(error);
      sendResponse(null);
    });
    // Tells Chrome that the answer comes later
    return pending !== null;
  });
});
