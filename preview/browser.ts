// Plays the part of Chrome and of the background: `pnpm preview` puts it in place of `wxt/browser`.
import { findIcon } from '../src/lib/find-icon';
import type { Message } from '../src/lib/messages';

type Listener = (changes: Record<string, unknown>) => void;

const STORAGE_KEY = 'difflight-preview';
const listeners = new Set<Listener>();

const readStorage = (): Record<string, unknown> => ({
  sites: ['https://github.com'],
  ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'),
});

/** The server of the preview asks GitHub or GitLab, and keeps the answer. */
export async function askServer(question: object) {
  const response = await fetch('/ask-host', { method: 'POST', body: JSON.stringify(question) });
  return response.json();
}

async function answer(message: Message): Promise<unknown> {
  switch (message.type) {
    case 'find-icon':
      return findIcon(message.icon);
    case 'github-request':
      return askServer(message.question);
    case 'load-schema': {
      const { drawSchema } = await import('../src/review/draw-schema');
      globalThis.difflightDrawSchema = drawSchema;
      return true;
    }
    default:
      return null;
  }
}

export const browser = {
  runtime: {
    getURL: (path: string) => path,
    sendMessage: answer,
  },
  storage: {
    sync: {
      get: async () => readStorage(),
      async set(values: Record<string, unknown>) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readStorage(), ...values }));
        listeners.forEach((listener) => listener(values));
      },
      onChanged: {
        addListener: (listener: Listener) => listeners.add(listener),
        removeListener: (listener: Listener) => listeners.delete(listener),
      },
    },
  },
};
