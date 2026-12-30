import { browser } from 'wxt/browser';
import type { GithubAnswer, GithubQuestion } from '../hosts/github-api';
import type { IconRequest } from './find-icon';

/** What a page can ask the background, and what it gets back. */
interface Requests {
  'load-review': { type: 'load-review' };
  'load-schema': { type: 'load-schema' };
  'find-icon': { type: 'find-icon'; icon: IconRequest };
  'github-request': { type: 'github-request'; question: GithubQuestion };
}

interface Answers {
  'load-review': true;
  'load-schema': true;
  'find-icon': string;
  'github-request': GithubAnswer;
}

export type Message = Requests[keyof Requests];

/** The answer is `null` when the background failed, or when Chrome just updated the extension. */
export const askBackground = <Type extends keyof Requests>(
  message: Requests[Type] & { type: Type },
): Promise<Answers[Type] | null> =>
  Promise.resolve()
    .then(() => browser.runtime.sendMessage(message))
    .catch(() => null);
