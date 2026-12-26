import { browser } from 'wxt/browser';

/** What the page can ask the background, and what it gets back. */
export interface Requests {
  'load-review': { message: { type: 'load-review' }; answer: true };
}

export type Message = Requests[keyof Requests]['message'];

export const askBackground = <Type extends keyof Requests>(
  message: Requests[Type]['message'] & { type: Type },
): Promise<Requests[Type]['answer'] | null> => browser.runtime.sendMessage(message);
