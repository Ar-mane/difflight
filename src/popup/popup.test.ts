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
const PROFILE = '[aria-label="Name of the new profile"]';
const CODE = '[aria-label="Received profile"]';
const ADDRESS = '[aria-label="Link to a site"]';
const TOKEN = '[aria-label="GitHub token"]';

let popup: ReturnType<typeof mount> | undefined;

beforeEach(async () => {
  if (popup) {
    await unmount(popup);
  }
  document.head.innerHTML = '';
  vi.clearAllTimers();
  useFakeTimers();
});

// jsdom shows no dialog: this one answers as soon as it opens
function answerDialogs(answer: string) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    setImmediate(() => {
      this.returnValue = answer;
      this.dispatchEvent(new Event('close'));
    });
  };
}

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

type PopupOptions = Parameters<typeof prepareBrowser>[0] & { confirms?: boolean };

async function openPopup({ confirms = true, ...options }: PopupOptions = {}) {
  const browser = await prepareBrowser(options);
  const highlights = fakeHighlights();
  answerDialogs(confirms ? 'confirm' : 'cancel');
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

test('shows the stored sites, profiles and settings', async () => {
  await openPopup({
    stored: { sites: [SITE], active: 'Team', 'profile:Mine': {}, 'profile:Team': { zoom: 120 } },
  });
  expect(readText('[aria-label=Sites] ul')).toMatch(SITE);
  expect(find('[name=profile]:checked').value).toBe('Team');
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

test('changes the words and the lines together with a palette', async () => {
  await openPopup();
  await click('.palettes button', 'Blue and orange');
  await skipDelays();
  expect((await readStored())['profile:Default']).toMatchObject({
    addedBg: '#8cc4ff',
    addedLine: '#1f7ae0',
    removedLine: '#e8730c',
  });
});

test('changes a colour with the sliders', async () => {
  await openPopup();
  await fill('[name=hue]', '0');
  await fill('[name=saturation]', '100');
  await fill('[name=lightness]', '50');
  await skipDelays();
  expect((await readStored())['profile:Default'].addedBg).toBe('#ff0000');
  expect(find('.hex input').value).toBe('#ff0000');
});

test('keeps the hue while the colour goes through grey', async () => {
  await openPopup();
  await fill('[name=hue]', '200');
  await fill('[name=saturation]', '0');
  expect(find('[name=hue]').value).toBe('200');
});

test('takes a colour code with or without its #, and nothing else', async () => {
  await openPopup();
  await fill('.hex input', '112233');
  await fill('.hex input', '#zzz');
  await skipDelays();
  expect((await readStored())['profile:Default'].addedBg).toBe('#112233');
  expect(find('.hex input').getAttribute('aria-invalid')).toBe('true');
});

test('warns when the text is hard to read on its background', async () => {
  await openPopup();
  expect(readText('.contrast')).toMatch(/easy to read/);
  await fill('.hex input', '#03351a');
  expect(readText('.contrast')).toBe('Contrast 1.0, hard to read');
});

test('saves a change that is still pending when the pop-up closes', async () => {
  await openPopup();
  await fill('[name=zoom]', '120');
  expect(await readStored()).toEqual({});
  window.dispatchEvent(new Event('pagehide'));
  expect((await readStored())['profile:Default'].zoom).toBe(120);
});

test('saves a pending change in its own profile before using another one', async () => {
  await openPopup({ stored: { 'profile:Mine': {}, 'profile:Team': {} } });
  await fill('[name=zoom]', '120');
  await click('[name=profile][value=Team]');
  expect(await readStored()).toMatchObject({ active: 'Team', 'profile:Mine': { zoom: 120 } });
  expect(find('[name=zoom]').value).toBe('100');
});

test('saves the settings as a new profile', async () => {
  await openPopup();
  await submit(PROFILE, ' Team ');
  const stored = await readStored();
  expect(stored.active).toBe('Team');
  expect(stored).toHaveProperty(['profile:Default']);
  expect(find(PROFILE).value).toBe('');
});

test('replaces a profile only when the user confirms', async () => {
  await openPopup({ stored: { 'profile:Team': { zoom: 120 } }, confirms: false });
  await submit(PROFILE, 'Team');
  expect((await readStored())['profile:Team']).toEqual({ zoom: 120 });
});

const twoProfiles = { active: 'Team', 'profile:Mine': {}, 'profile:Team': {} };

test('keeps a profile when the user does not confirm', async () => {
  await openPopup({ stored: twoProfiles, confirms: false });
  await click('[aria-label="Delete Team"]');
  expect(await readStored()).toHaveProperty(['profile:Team']);
});

test('deletes a profile once the user confirms', async () => {
  await openPopup({ stored: twoProfiles });
  await fill('[name=zoom]', '120');
  await click('[aria-label="Delete Team"]');
  expect(await readStored()).not.toHaveProperty(['profile:Team']);
  expect(find('[name=profile]:checked').value).toBe('Mine');
});

test('copies a profile that another person can import', async () => {
  await openPopup({ stored: { 'profile:Team': { zoom: 120 } } });
  const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
  Object.assign(navigator, { clipboard: { writeText } });
  await click('button', 'Copy the profile');

  await unmount(popup ?? {});
  await openPopup();
  await submit(CODE, writeText.mock.lastCall?.[0] ?? '');
  expect(await readStored()).toMatchObject({ active: 'Team', 'profile:Team': { zoom: 120 } });
  expect(find(CODE).value).toBe('');
});

test('imports a profile without its invalid settings', async () => {
  await openPopup();
  const settings = { zoom: 140, addedBg: 'red' };
  await submit(CODE, JSON.stringify({ name: 'x'.repeat(50), settings }));
  expect((await readStored())[`profile:${'x'.repeat(40)}`]).toMatchObject({
    zoom: 140,
    addedBg: '#6fdd8b',
  });
});

test.each(['not json', '{"name":"Team","settings":null}'])('refuses to import %s', async (code) => {
  await openPopup();
  await submit(CODE, code);
  expect(await readStored()).toEqual({});
  expect(readStatus()).toMatch(/is not a Difflight profile/);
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

test('keeps the GitHub token in this browser, without showing it again', async () => {
  await openPopup();
  await submit(TOKEN, ' secret ');
  expect(await readGithubToken()).toBe('secret');
  expect(JSON.stringify(await readStored())).not.toContain('secret');
  expect(find(TOKEN).value).toBe('');
  await click('form:has([type=password]) button', 'Remove');
  expect(await readGithubToken()).toBe('');
});
