import { vi } from 'vitest';
import type { Browser } from 'wxt/browser';
import { fakeBrowser } from 'wxt/testing/fake-browser';

export interface FakeTab {
  id: number;
  url?: string;
  isErrorPage?: boolean;
  /** Set once a script ran there. */
  isRunning?: boolean;
  answer?: (message: unknown) => unknown;
}

interface BrowserOptions {
  stored?: Record<string, unknown>;
  allowedPatterns?: string[];
  tabs?: FakeTab[];
}

type Script = Browser.scripting.RegisteredContentScript;

function createPermissions(allowed: Set<string>) {
  const event = { addListener: () => {} };
  return {
    onAdded: event,
    onRemoved: event,
    contains: async ({ origins }: { origins: string[] }) =>
      origins.every((origin) => allowed.has(origin)),
    request: async ({ origins }: { origins: string[] }) => {
      origins.forEach((origin) => allowed.add(origin));
      return true;
    },
    remove: async ({ origins }: { origins: string[] }) =>
      origins.every((origin) => allowed.delete(origin)),
  };
}

function createScripting(tabs: FakeTab[], registered: Script[]) {
  return {
    getRegisteredContentScripts: async () => [...registered],
    unregisterContentScripts: async () => void registered.splice(0),
    registerContentScripts: async (scripts: Script[]) => {
      if (registered.length > 0) {
        throw new Error('Duplicate script ID');
      }
      registered.push(...scripts);
    },
    executeScript: async ({ target }: { target: { tabId: number } }) => {
      const tab = tabs.find(({ id }) => id === target.tabId);
      if (!tab || tab.isErrorPage) {
        throw new Error('Cannot access this page');
      }
      tab.isRunning = true;
    },
  };
}

const createTabs = (tabs: FakeTab[]) => ({
  query: async () => tabs,
  sendMessage: async (tabId: number, message: unknown) => {
    const tab = tabs.find(({ id }) => id === tabId);
    if (!tab?.answer) {
      throw new Error('Receiving end does not exist');
    }
    return tab.answer(message);
  },
});

/** Completes WXT's fake browser with the other parts that Difflight uses. */
export async function prepareBrowser(options: BrowserOptions = {}) {
  const { stored = {}, allowedPatterns = [], tabs = [] } = options;
  fakeBrowser.reset();
  const allowed = new Set(allowedPatterns);
  const registered: Script[] = [];
  const openPopup = vi.fn(async () => {});
  Object.assign(fakeBrowser.permissions, createPermissions(allowed));
  Object.assign(fakeBrowser.scripting, createScripting(tabs, registered));
  Object.assign(fakeBrowser.tabs, createTabs(tabs));
  Object.assign(fakeBrowser.action, { openPopup });
  Object.assign(fakeBrowser.storage.local, { setAccessLevel: vi.fn(async () => {}) });
  await fakeBrowser.storage.sync.set(stored);
  return { allowed, registered, openPopup, tabs };
}

export const readStored = () => fakeBrowser.storage.sync.get<Record<string, any>>(null);

/** Lets everything that an event started finish. */
export async function settle() {
  for (let turn = 0; turn < 30; turn++) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

/** Goes past the delays that group quick changes. Needs `useFakeTimers`. */
export async function skipDelays() {
  vi.advanceTimersByTime(300);
  await settle();
}

export const useFakeTimers = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

/** Chrome's `Highlight`, which jsdom does not have. */
export function fakeHighlights(): Map<string, string[]> {
  const highlights = new Map<string, string[]>();
  vi.stubGlobal('CSS', { highlights });
  vi.stubGlobal(
    'Highlight',
    class extends Array<string> {
      constructor(...ranges: Range[]) {
        super();
        this.push(...ranges.map(String));
      }
    },
  );
  return highlights;
}
