import { createFakeChrome, settle } from './fake-chrome.js';
import { createHighlightGlobals } from './fake-page.js';
import { loadScripts } from './load-scripts.js';

const REVIEW_SCRIPTS = loadScripts(['background.js'], {
  globals: { chrome: createFakeChrome().chrome },
})('[...CONTENT_SCRIPT_FILES, ...REVIEW_SCRIPT_FILES]');

/** Lets several requests that wait for each other finish. */
export async function settleAll() {
  for (let turn = 0; turn < 12; turn++) {
    await settle();
  }
}

/** From a part of an address or of a query, to an answer or a function that builds one. */
function createSite(answers) {
  const requests = [];
  const answer = ({ method = 'GET', address, body }) => {
    requests.push({ method, address, body });
    const request = `${method} ${address} ${body?.query ?? ''}`;
    const part = Object.keys(answers).find((key) => request.includes(key));
    const found = answers[part] ?? {};
    return { status: 200, body: {}, ...(typeof found === 'function' ? found() : found) };
  };
  return { requests, answer };
}

const createFetch = (site) => async (address, options) => {
  const { method, body: sent } = options;
  const { status, body } = site.answer({ method, address, body: sent && JSON.parse(sent) });
  return {
    ok: status < 400,
    status,
    json: async () => structuredClone(body),
    headers: new Headers(),
  };
};

// What the background does: it asks GitHub, and gives the style of the review
const createBackground = (site, hasToken) => async (message) => {
  if (message.type !== 'github-request') {
    return '';
  }
  const { status, body } = site.answer({ address: message.path ?? 'graphql', body: message });
  return { status, answer: body, hasNextPage: false, hasToken };
};

function loadPage(url, globals) {
  const read = loadScripts(REVIEW_SCRIPTS, {
    html: '<head><meta name="csrf-token" content="csrf"></head><body></body>',
    url,
    globals: { ...createHighlightGlobals().globals, ...globals },
  });
  const window = read('window');
  window.Element.prototype.scrollIntoView = () => {};
  window.matchMedia = () => ({ matches: false });
  return { window, document: read('document') };
}

function createHands({ document, window }) {
  const findScreen = () => document.querySelector('difflight-review').shadowRoot;
  const find = (selector) => findScreen().querySelector(selector);
  const findAll = (selector) => [...findScreen().querySelectorAll(selector)];
  const readTexts = (selector) => findAll(selector).map((element) => element.textContent);
  const press = async (key) => {
    document.body.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }));
    await settleAll();
  };
  const click = async (selector, text = '') => {
    findAll(selector)
      .find((element) => element.textContent.includes(text))
      .click();
    await settleAll();
  };
  const type = async (text) => {
    find('textarea').value = text;
    find('textarea').dispatchEvent(new window.Event('input'));
    await settleAll();
  };
  return { find, findAll, readTexts, press, click, type };
}

/** Opens a page of GitLab or GitHub where Difflight runs. */
export async function openChangePage(url, { hasToken = false, ...answers }, { stored = {} } = {}) {
  const browser = createFakeChrome({ stored });
  const site = createSite(answers);
  browser.chrome.runtime.sendMessage = createBackground(site, hasToken);
  const page = loadPage(url, {
    chrome: browser.chrome,
    fetch: createFetch(site),
    setTimeout: (run) => setImmediate(run),
    clearTimeout: clearImmediate,
  });
  await settleAll();
  return { ...browser, ...page, ...createHands(page), requests: site.requests };
}

export async function openReview(...page) {
  const opened = await openChangePage(...page);
  opened.document.querySelector('#difflight-review-button').click();
  await settleAll();
  return opened;
}
