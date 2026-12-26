import { setImmediate as nextTurn } from 'node:timers/promises';

/** Lets the extension finish what an event started. */
export const settle = () => nextTurn();

function createEvent() {
  const listeners = [];
  return {
    addListener: (listener) => listeners.push(listener),
    emit: (...details) => listeners.forEach((listener) => listener(...details)),
  };
}

const createStorageArea = (stored) => ({
  get: async () => structuredClone(stored),
  set: async (values) => void Object.assign(stored, structuredClone(values)),
  remove: async (keys) => [keys].flat().forEach((key) => delete stored[key]),
  setAccessLevel: async () => {},
  onChanged: createEvent(),
});

function createPermissions(allowedPatterns) {
  return {
    contains: async ({ origins }) => origins.every((origin) => allowedPatterns.has(origin)),
    request: async ({ origins }) => {
      origins.forEach((origin) => allowedPatterns.add(origin));
      return true;
    },
    remove: async ({ origins }) => origins.forEach((origin) => allowedPatterns.delete(origin)),
    onAdded: createEvent(),
    onRemoved: createEvent(),
  };
}

function createScripting(tabs, registeredScripts) {
  return {
    getRegisteredContentScripts: async () => [...registeredScripts],
    unregisterContentScripts: async () => void registeredScripts.splice(0),
    registerContentScripts: async (scripts) => {
      if (registeredScripts.length > 0) {
        throw new Error('Duplicate script ID');
      }
      registeredScripts.push(...structuredClone(scripts));
    },
    insertCSS: async () => {},
    executeScript: async ({ target, files }) => {
      const tab = tabs.find(({ id }) => id === target.tabId);
      if (tab.isErrorPage) {
        throw new Error('Cannot access this page');
      }
      const wasRunning = Boolean(tab.isRunning);
      tab.isRunning ||= Boolean(files);
      return [{ result: wasRunning }];
    },
  };
}

/** The parts of Chrome's API that Difflight uses, kept in memory. */
export function createFakeChrome({
  stored = {},
  local = {},
  allowedPatterns = [],
  tabs = [],
} = {}) {
  const allowed = new Set(allowedPatterns);
  const registeredScripts = [];
  const chrome = {
    storage: { sync: createStorageArea(stored), local: createStorageArea(local) },
    permissions: createPermissions(allowed),
    scripting: createScripting(tabs, registeredScripts),
    tabs: {
      query: async () => tabs,
      sendMessage: async (tabId, message) => {
        const tab = tabs.find(({ id }) => id === tabId);
        if (!tab.answer) {
          throw new Error('Receiving end does not exist');
        }
        return tab.answer(message);
      },
    },
    action: { openPopup: async () => {} },
    runtime: {
      onInstalled: createEvent(),
      onMessage: createEvent(),
      getURL: (file) => file,
      sendMessage: async () => '<svg></svg>',
    },
  };
  return { chrome, stored, local, allowed, tabs, registeredScripts };
}
