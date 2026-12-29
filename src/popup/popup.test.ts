import { mount, unmount } from 'svelte';
import { beforeEach, expect, test, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { readGithubToken } from '../lib/github-token';
import {
  fakeHighlights,
  prepareBrowser,
  readStored,
  settle,
  skipDelays,
  useFakeTimers,
} from '../test/browser';
import Popup from './Popup.svelte';

const SITE = 'https://gitlab.test';
const ADDRESS = '[aria-label="Link to a GitLab"]';
const TOKEN = '[aria-label="Token of https://github.com"]';

let popup: ReturnType<typeof mount> | undefined;

beforeEach(async () => {
  if (popup) {
    await unmount(popup);
  }
  document.head.innerHTML = '';
  vi.clearAllTimers();
  useFakeTimers();
});

function find<Found extends HTMLElement = HTMLInputElement>(selector: string): Found {
  const element = document.querySelector<Found>(selector);
  if (!element) {
    throw new Error(`Nothing in the pop-up for ${selector}`);
  }
  return element;
}
const readText = (selector: string) => find(selector).textContent?.trim();
const readStatus = () => readText('.status');

async function click(selector: string, text = '') {
  [...document.querySelectorAll<HTMLElement>(selector)]
    .find((element) => element.textContent?.includes(text))
    ?.click();
  await settle();
}

async function fill(selector: string, value: string) {
  find(selector).value = value;
  find(selector).dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
}

async function submit(selector: string, value: string) {
  await fill(selector, value);
  find(selector).closest('form')?.requestSubmit();
  await settle();
}

async function openPopup(options: Parameters<typeof prepareBrowser>[0] = {}) {
  const browser = await prepareBrowser(options);
  const highlights = fakeHighlights();
  popup = mount(Popup, { target: document.body });
  await settle();
  return { ...browser, highlights };
}

const refuse = async () => {
  throw new Error('QUOTA');
};
const refuseToSave = () => [
  vi.spyOn(fakeBrowser.storage.sync, 'set').mockImplementation(refuse),
  vi.spyOn(fakeBrowser.storage.sync, 'remove').mockImplementation(refuse),
];

test('shows the stored sites and settings', async () => {
  await openPopup({
    stored: { sites: [SITE], settings: { zoom: 120 } },
  });
  expect(readText('[aria-label=GitLab] ul')).toMatch('gitlab.test');
  expect(find('[name=zoom]').value).toBe('120');
});

test('activates the site of the current tab in one click', async () => {
  const { allowed } = await openPopup({ tabs: [{ id: 1, url: `${SITE}/a/b/-/merge_requests/1` }] });
  expect(readText('.current-site strong')).toBe(SITE);
  await click('.current-site button', 'Turn on');
  expect((await readStored()).sites).toEqual([SITE]);
  expect(allowed.has(`${SITE}/*`)).toBe(true);
  expect(readText('.current-site button')).toBe('Review mode');
});

test('says what it reads before the user turns a site on', async () => {
  await openPopup({ tabs: [{ id: 1, url: SITE }] });
  expect(readText('.current-site + .hint')).toMatch(/reads the code changes and comments/);
  await click('.current-site button', 'Turn on');
  expect(document.querySelector('.current-site + .hint')).toBeNull();
});

test('has already saved the site when Chrome asks, as the pop-up may close', async () => {
  await openPopup();
  Object.assign(fakeBrowser.permissions, { request: () => new Promise(() => {}) });
  await submit(ADDRESS, `${SITE}/a/b`);
  expect((await readStored()).sites).toEqual([SITE]);
});

test('forgets a site that the user refuses to allow', async () => {
  await openPopup();
  Object.assign(fakeBrowser.permissions, { request: async () => false });
  await submit(ADDRESS, SITE);
  expect((await readStored()).sites).toEqual([]);
  expect(readStatus()).toMatch(/^Access denied/);
});

test('gives the access back when Chrome refuses to save a new site', async () => {
  const { allowed } = await openPopup();
  refuseToSave();
  await submit(ADDRESS, SITE);
  expect(readStatus()).toBe('Not saved: QUOTA');
  expect(find(ADDRESS).value).toBe(SITE);
  expect(allowed.size).toBe(0);
});

test('allows again a site that is already in the list', async () => {
  const { allowed } = await openPopup({ stored: { sites: [SITE] } });
  refuseToSave();
  await click('[aria-label=Sites] li button', 'Allow');
  expect(allowed.has(`${SITE}/*`)).toBe(true);
  expect(readStatus()).toMatch(/^Active on/);
});

test('refuses an address that is not a website', async () => {
  await openPopup();
  await submit(ADDRESS, 'chrome://extensions');
  expect(await readStored()).toEqual({});
  expect(readStatus()).toMatch(/not a web address/);
});

const allowedSite = { stored: { sites: [SITE] }, allowedPatterns: [`${SITE}/*`] };

test('removes a site and its permission', async () => {
  const { allowed } = await openPopup(allowedSite);
  await click('[aria-label=Sites] li button', 'Remove');
  expect((await readStored()).sites).toEqual([]);
  expect(allowed.size).toBe(0);
});

test('keeps the permission when Chrome refuses to save the removal', async () => {
  const { allowed } = await openPopup(allowedSite);
  refuseToSave();
  await click('[aria-label=Sites] li button', 'Remove');
  expect(allowed.size).toBe(1);
  expect(readStatus()).toBe('Not saved: QUOTA');
});

test('paints the preview with the code that runs on GitLab', async () => {
  const { highlights } = await openPopup();
  const readAdded = () => [...(highlights.get('difflight-added') ?? [])];
  expect(readAdded()).toEqual(['* (1 + tax)']);
  await click('[name=markWholeFiles]');
  expect(readAdded()).toEqual(['* (1 + tax)', 'const FRANCE = 0.2;']);
});

test('edits the colour that is clicked in the preview', async () => {
  await openPopup();
  await click('.preview .idiff.deletion');
  expect(find('[name=color]:checked').value).toBe('removedBg');
  expect(find('.hex input').value).toBe('#ff9d95');
  await click('.preview .resolved');
  expect(find('[name=color]:checked').value).toBe('resolved');
});

const openEditor = () => click('.palette.new');

test('changes the words and the lines together with a palette', async () => {
  await openPopup();
  await click('.palette', 'Blue and orange');
  await skipDelays();
  expect((await readStored()).settings).toMatchObject({
    addedBg: '#8cc4ff',
    addedLine: '#1f7ae0',
    removedLine: '#e8730c',
  });
});

test('changes a colour with the sliders', async () => {
  await openPopup();
  await openEditor();
  await fill('[name=hue]', '0');
  await fill('[name=saturation]', '100');
  await fill('[name=lightness]', '50');
  await skipDelays();
  expect((await readStored()).settings.addedBg).toBe('#ff0000');
  expect(find('.hex input').value).toBe('#ff0000');
});

test('keeps the hue while the colour goes through grey', async () => {
  await openPopup();
  await openEditor();
  await fill('[name=hue]', '200');
  await fill('[name=saturation]', '0');
  expect(find('[name=hue]').value).toBe('200');
});

test('takes a colour code with or without its #, and nothing else', async () => {
  await openPopup();
  await openEditor();
  await fill('.hex input', '112233');
  await fill('.hex input', '#zzz');
  await skipDelays();
  expect((await readStored()).settings.addedBg).toBe('#112233');
  expect(find('.hex input').getAttribute('aria-invalid')).toBe('true');
});

test('warns when the text is hard to read on its background', async () => {
  await openPopup();
  await openEditor();
  expect(readText('.contrast')).toMatch(/easy to read/);
  await fill('.hex input', '#03351a');
  expect(readText('.contrast')).toBe('Contrast 1.0, hard to read');
});

const NAME = '[aria-label="Name of the combination"]';
const OWN = '[aria-label="Your combinations"]';

test('keeps a combination in the gallery, changes it, then removes it', async () => {
  await openPopup();
  await openEditor();
  await fill('.hex input', '#112233');
  await submit(NAME, 'Night');
  expect(readText(`${OWN} [aria-pressed=true]`)).toMatch(/Night$/);

  await click('.preview .idiff.addition');
  await fill('.hex input', '#445566');
  expect(find(NAME).value).toBe('Night');
  await submit(NAME, 'Night');
  expect((await readStored()).palettes).toMatchObject([
    { name: 'Night', settings: { addedBg: '#445566' } },
  ]);

  await click('[aria-label="Remove Night"]');
  expect((await readStored()).palettes).toEqual([]);
  expect(readText(`${OWN} [aria-pressed=true]`)).toMatch(/not saved$/);
});

test('saves a change that is still pending when the pop-up closes', async () => {
  await openPopup();
  await fill('[name=zoom]', '120');
  expect(await readStored()).toEqual({});
  window.dispatchEvent(new Event('pagehide'));
  expect((await readStored()).settings.zoom).toBe(120);
});

const activeTab = { id: 7, url: `${SITE}/merge_requests/1/diffs` };

test('starts a review in the open tab, then gets out of the way', async () => {
  const answer = vi.fn(() => true);
  await openPopup({ ...allowedSite, tabs: [{ ...activeTab, answer }] });
  const close = vi.spyOn(window, 'close').mockImplementation(() => {});
  await click('.current-site button', 'Review mode');
  expect(answer).toHaveBeenCalledWith('enter-review');
  expect(close).toHaveBeenCalledOnce();
});

const GITHUB = { stored: { sites: ['https://github.com'] } };

test('keeps the GitHub token in this browser, without showing it again', async () => {
  await openPopup(GITHUB);
  await submit(TOKEN, ' secret ');
  expect(await readGithubToken('https://github.com')).toBe('secret');
  expect(JSON.stringify(await readStored())).not.toContain('secret');
  expect(document.body.innerHTML).not.toContain('secret');
  await click('.token button', 'Remove token');
  expect(await readGithubToken('https://github.com')).toBe('');
});

test('erases the GitHub token with the site, even if Chrome keeps the access', async () => {
  await openPopup(GITHUB);
  await submit(TOKEN, 'secret');
  const remove = vi.fn(() => new Promise(() => {}));
  Object.assign(fakeBrowser.permissions, { remove });
  await click('[aria-label=Sites] li button', 'Remove');
  expect(remove).toHaveBeenCalledOnce();
  expect(await readGithubToken('https://github.com')).toBe('');
});

test('adds several GitHubs, each with its own token', async () => {
  await openPopup(GITHUB);
  await submit('[aria-label="Link to a GitHub"]', 'git.acme.test/team/shop');
  expect(await readStored()).toMatchObject({
    sites: ['https://github.com', 'https://git.acme.test'],
    githubs: ['https://github.com', 'https://git.acme.test'],
  });
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.token a:first-child')];
  expect(links.map(({ href }) => new URL(href).origin)).toEqual([
    'https://github.com',
    'https://git.acme.test',
  ]);
  await submit('[aria-label="Token of https://git.acme.test"]', 'acme');
  expect(await readGithubToken('https://git.acme.test')).toBe('acme');
  expect(await readGithubToken('https://github.com')).toBe('');
});

test('refuses a GitHub without encryption, as its token would travel in clear', async () => {
  await openPopup();
  await submit('[aria-label="Link to a GitHub"]', 'http://git.acme.test');
  expect(await readStored()).toEqual({});
  expect(readStatus()).toMatch(/needs a link in https/);
});

test.each([
  ['https://github.acme.test/team/shop', ['https://github.acme.test']],
  ['https://code.test/team/shop/pull/7', ['https://code.test']],
  ['https://gitlab.test/team/shop/-/merge_requests/7', []],
])('turns %s on as the right kind of site', async (url, githubs) => {
  await openPopup({ tabs: [{ id: 1, url }] });
  await click('.current-site button', 'Turn on');
  expect((await readStored()).githubs).toEqual(githubs);
});

test('does not hide that a site is in the other list', async () => {
  await openPopup({ stored: { sites: ['https://git.acme.test'] } });
  await submit('[aria-label="Link to a GitHub"]', 'git.acme.test');
  expect(readStatus()).toMatch(/is in the other list/);
  expect((await readStored()).sites).toEqual(['https://git.acme.test']);
});
