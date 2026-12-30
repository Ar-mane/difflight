import { vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import type { Message } from '../lib/messages';
import { fakeHighlights, prepareBrowser, settle, useFakeTimers } from './browser';
import type { Answers } from './hosts';

interface SentRequest {
  method: string;
  address: string;
  body: any;
}

function createSite(answers: Answers) {
  const requests: SentRequest[] = [];
  const answer = ({ method, address, body }: SentRequest) => {
    requests.push({ method, address, body });
    const request = `${method} ${address} ${body?.query ?? ''}`;
    const [, found = {}] = Object.entries(answers).find(([part]) => request.includes(part)) ?? [];
    return {
      status: 200,
      body: {},
      nextPage: '',
      ...(typeof found === 'function' ? found(body) : found),
    };
  };
  return { requests, answer };
}

type Site = ReturnType<typeof createSite>;

const createFetch =
  (site: Site) =>
  async (address: string, { method = 'GET', body: sent }: { method?: string; body?: string }) => {
    const body = sent && JSON.parse(sent);
    const answer = site.answer({ method, address, body });
    return {
      ok: answer.status < 400,
      status: answer.status,
      json: async () => structuredClone(answer.body),
      text: async () =>
        typeof answer.body === 'string' ? answer.body : JSON.stringify(answer.body),
      headers: new Headers({ 'x-next-page': answer.nextPage }),
    };
  };

// What the background does: it loads the review, and asks GitHub
async function createBackground(site: Site, hasToken: boolean) {
  const { default: reviewScript } = await import('../entrypoints/review');
  const { default: schemaScript } = await import('../entrypoints/schema');
  return async (message: Message) => {
    if (message.type === 'load-review') {
      await reviewScript.main();
      return true;
    }
    if (message.type === 'load-schema') {
      await schemaScript.main();
      return true;
    }
    if (message.type !== 'github-request') {
      return '<svg></svg>';
    }
    const { question } = message;
    const sent =
      'path' in question
        ? { method: question.method ?? 'GET', address: question.path, body: question.body }
        : { method: 'POST', address: 'graphql', body: question };
    const { status, body, nextPage } = site.answer(sent);
    return { status, answer: body, hasNextPage: nextPage !== '', hasToken };
  };
}

const observers: MutationObserver[] = [];

// jsdom has no `execCommand`: this does what Chrome does for `insertText`
function insertText(_command: string, _showUi?: boolean, text = '') {
  const field = findScreen()?.activeElement;
  (field as HTMLTextAreaElement).setRangeText(text);
  field?.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

/** All the tests of a file share one page: this makes it new again. */
export async function resetPage(url: string, html = '') {
  globalThis.difflightReview?.close();
  observers.splice(0).forEach((observer) => observer.disconnect());
  Object.assign(globalThis, {
    difflightPage: undefined,
    difflightReview: undefined,
    difflightDrawSchema: undefined,
  });
  vi.clearAllTimers();
  useFakeTimers();
  vi.resetModules();
  sessionStorage.clear();
  localStorage.clear();
  (globalThis as any).jsdom.reconfigure({ url });
  document.head.innerHTML = '<meta name="csrf-token" content="csrf">';
  document.body.innerHTML = html;
  document.documentElement.querySelectorAll(':scope > style').forEach((style) => style.remove());

  const RealObserver = window.MutationObserver;
  vi.stubGlobal(
    'MutationObserver',
    class extends RealObserver {
      constructor(callback: MutationCallback) {
        super(callback);
        observers.push(this);
      }
    },
  );
  window.matchMedia = () => ({ matches: false }) as MediaQueryList;
  Element.prototype.scrollIntoView = () => {};
  document.execCommand = insertText;
}

export async function startPageScript() {
  const { default: script } = await import('../entrypoints/page.content');
  await script.main({} as never);
  await settle();
}

const findScreen = () => document.querySelector('difflight-review')?.shadowRoot;

function find<Found extends HTMLElement>(selector: string): Found {
  const element = findScreen()?.querySelector<Found>(selector);
  if (!element) {
    throw new Error(`Nothing on the screen for ${selector}`);
  }
  return element;
}
const findAll = <Found extends HTMLElement>(selector: string) => [
  ...(findScreen()?.querySelectorAll<Found>(selector) ?? []),
];
const has = (selector: string) => findAll(selector).length > 0;
const readText = (selector: string) => find(selector).textContent?.trim();
const readTexts = (selector: string) => findAll(selector).map((element) => element.textContent);

async function press(key: string) {
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  await settle();
}

async function click(selector: string, text = '') {
  findAll(selector)
    .find((element) => (element.ariaLabel ?? element.textContent)?.includes(text))
    ?.click();
  await settle();
}

async function type(text: string) {
  const field = find<HTMLTextAreaElement>('textarea');
  field.value = text;
  field.dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
}

export async function clickReviewButton() {
  document.querySelector<HTMLElement>('#difflight-review-button')?.click();
  await settle();
}

interface PageOptions {
  hasToken?: boolean;
  stored?: Record<string, unknown>;
}

/** Opens a page of GitLab or GitHub where Difflight runs. */
export async function openChangePage(url: string, answers: Answers, options: PageOptions = {}) {
  const { hasToken = false, stored = {} } = options;
  await resetPage(url);
  await prepareBrowser({ stored: { sites: [new URL(url).origin], ...stored } });
  fakeHighlights();
  const site = createSite(answers);
  vi.stubGlobal('fetch', createFetch(site));
  Object.assign(fakeBrowser.runtime, { sendMessage: await createBackground(site, hasToken) });
  await startPageScript();

  const findSent = (method: string, end: string) =>
    site.requests.filter((request) => request.method === method && request.address.endsWith(end));
  return { find, findAll, has, readText, readTexts, press, click, type, findSent };
}

export async function openReview(...page: Parameters<typeof openChangePage>) {
  const opened = await openChangePage(...page);
  await clickReviewButton();
  return opened;
}
