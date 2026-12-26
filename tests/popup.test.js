import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFakeChrome, settle } from './helpers/fake-chrome.js';
import { answerDialogs, createHighlightGlobals } from './helpers/fake-page.js';
import { loadScripts, readExtensionFile } from './helpers/load-scripts.js';

const HTML = readExtensionFile('popup/popup.html');
const SCRIPTS = [...HTML.matchAll(/<script src="([^"]+)"/g)].map(([, source]) =>
  source.startsWith('../') ? source.slice('../'.length) : `popup/${source}`,
);
const SITE = 'https://gitlab.test';

async function openPopup({ confirms = true, ...browserOptions } = {}) {
  const browser = createFakeChrome(browserOptions);
  const { highlights, globals } = createHighlightGlobals();
  const document = loadScripts(SCRIPTS, {
    html: HTML,
    globals: {
      ...globals,
      chrome: browser.chrome,
      setTimeout: setImmediate,
      clearTimeout: clearImmediate,
    },
  })('document');
  const window = document.defaultView;
  answerDialogs(window, confirms ? 'confirm' : 'cancel');
  await settle();

  const find = (selector) => document.querySelector(selector);
  const send = async (selector, eventName) => {
    const event = new window.Event(eventName, { bubbles: true, cancelable: true });
    find(selector).dispatchEvent(event);
    await settle();
    await settle();
    await settle();
  };
  const fill = async (selector, value) => {
    find(selector).value = value;
    await send(selector, 'input');
  };
  const readStatus = () => find('#status').textContent;
  return { ...browser, highlights, window, find, send, fill, readStatus };
}

async function addSite(page, address) {
  page.find('#site-address').value = address;
  await page.send('#add-site', 'submit');
}

async function saveProfileAs(page, name) {
  page.find('#profile-name').value = name;
  await page.send('#save-as', 'submit');
}

async function importProfile(page, code) {
  page.find('#profile-code').value = code;
  await page.send('#import', 'submit');
}

function refuseToSave({ chrome }) {
  const refuse = async () => {
    throw new Error('QUOTA');
  };
  Object.assign(chrome.storage.sync, { set: refuse, remove: refuse });
}

test('shows the stored sites, profiles and settings', async () => {
  const { find } = await openPopup({
    stored: { sites: [SITE], active: 'Team', 'profile:Mine': {}, 'profile:Team': { zoom: 120 } },
  });
  assert.match(find('#sites').textContent, /https:\/\/gitlab\.test/);
  assert.equal(find('[name=profile]:checked').value, 'Team');
  assert.equal(find('[data-setting=zoom]').value, '120');
});

test('activates the site of the current tab in one click', async () => {
  const page = await openPopup({ tabs: [{ id: 1, url: `${SITE}/a/b/-/merge_requests/1` }] });
  assert.equal(page.find('#current-site-name').textContent, SITE);
  await page.send('#activate', 'click');
  assert.deepEqual(page.stored.sites, [SITE]);
  assert.ok(page.allowed.has(`${SITE}/*`));
  assert.equal(page.find('#activate').hidden, true);
});

test('offers nothing on a tab that is not a website', async () => {
  const { find } = await openPopup({ tabs: [{ id: 1, url: 'chrome://extensions' }] });
  assert.equal(find('#activate').hidden, true);
  assert.equal(find('#current-site-name').textContent, 'No site open');
});

test('has already saved the site when Chrome asks, as the pop-up may close', async () => {
  const page = await openPopup();
  page.chrome.permissions.request = () => new Promise(() => {});
  await addSite(page, `${SITE}/a/b`);
  assert.deepEqual(page.stored.sites, [SITE]);
});

test('forgets a site that the user refuses to allow', async () => {
  const page = await openPopup();
  page.chrome.permissions.request = async () => false;
  await addSite(page, SITE);
  assert.deepEqual(page.stored.sites, []);
  assert.match(page.readStatus(), /^Access denied/);
});

test('gives the access back when Chrome refuses to save a new site', async () => {
  const page = await openPopup();
  refuseToSave(page);
  await addSite(page, SITE);
  assert.equal(page.readStatus(), 'Not saved: QUOTA');
  assert.equal(page.find('#site-address').value, SITE);
  assert.equal(page.allowed.size, 0);
});

test('allows again a site that is already in the list', async () => {
  const page = await openPopup({ stored: { sites: [SITE] } });
  refuseToSave(page);
  await page.send('#sites button', 'click');
  assert.ok(page.allowed.has(`${SITE}/*`));
  assert.match(page.readStatus(), /^Active on/);
});

test('refuses an address that is not a website', async () => {
  const page = await openPopup();
  await addSite(page, 'chrome://extensions');
  assert.equal(page.stored.sites, undefined);
  assert.match(page.readStatus(), /not a web address/);
});

test('removes a site and its permission', async () => {
  const page = await openPopup({ stored: { sites: [SITE] }, allowedPatterns: [`${SITE}/*`] });
  await page.send('#sites button.quiet', 'click');
  assert.deepEqual(page.stored.sites, []);
  assert.equal(page.allowed.size, 0);
});

test('keeps the permission when Chrome refuses to save the removal', async () => {
  const page = await openPopup({ stored: { sites: [SITE] }, allowedPatterns: [`${SITE}/*`] });
  refuseToSave(page);
  await page.send('#sites button.quiet', 'click');
  assert.equal(page.allowed.size, 1);
  assert.equal(page.readStatus(), 'Not saved: QUOTA');
});

test('paints the preview with the code that runs on GitLab', async () => {
  const page = await openPopup();
  const readAdded = () => page.highlights.get('difflight-added').texts;
  assert.deepEqual(readAdded(), ['* (1 + tax)']);
  page.find('[data-setting=markWholeFiles]').checked = true;
  await page.send('[data-setting=markWholeFiles]', 'input');
  assert.deepEqual(readAdded(), ['* (1 + tax)', 'const FRANCE = 0.2;']);
});

test('edits the colour that is clicked in the preview', async () => {
  const page = await openPopup();
  await page.send('#preview .idiff.deletion', 'click');
  assert.equal(page.find('[name=color]:checked').value, 'removedBg');
  assert.equal(page.find('#hex').value, '#ffd0a3');
});

test('changes a colour with the sliders', async () => {
  const page = await openPopup();
  await page.fill('#hue', '0');
  await page.fill('#saturation', '100');
  await page.fill('#lightness', '50');
  assert.equal(page.stored['profile:Default'].addedBg, '#ff0000');
  assert.equal(page.find('#hex').value, '#ff0000');
});

test('keeps the hue while the colour goes through grey', async () => {
  const page = await openPopup();
  await page.fill('#hue', '200');
  await page.fill('#saturation', '0');
  assert.equal(page.find('#hue').value, '200');
});

test('takes a colour code with or without its #, and nothing else', async () => {
  const page = await openPopup();
  await page.fill('#hex', '112233');
  assert.equal(page.stored['profile:Default'].addedBg, '#112233');
  await page.fill('#hex', '#zzz');
  assert.equal(page.stored['profile:Default'].addedBg, '#112233');
  assert.equal(page.find('#hex').ariaInvalid, 'true');
});

test('warns when the text is hard to read on its background', async () => {
  const page = await openPopup();
  assert.match(page.find('#contrast').textContent, /easy to read/);
  await page.fill('#hex', '#03401b');
  assert.equal(page.find('#contrast').textContent, 'Contrast 1.0, hard to read');
});

test('applies a palette and shows which one is used', async () => {
  const page = await openPopup();
  await page.send('#palettes button:nth-child(2)', 'click');
  assert.equal(page.stored['profile:Default'].addedBg, '#dccbff');
  assert.equal(page.find('#palettes [aria-pressed=true]').textContent, 'Purple');
});

test('saves a change that is still pending when the pop-up closes', async () => {
  const page = await openPopup();
  page.window.setTimeout = () => {};
  await page.fill('[data-setting=zoom]', '120');
  assert.deepEqual(page.stored, {});
  page.window.dispatchEvent(new page.window.Event('pagehide'));
  assert.equal(page.stored['profile:Default'].zoom, 120);
});

test('saves a pending change in its own profile before using another one', async () => {
  const page = await openPopup({ stored: { 'profile:Mine': {}, 'profile:Team': {} } });
  page.window.setTimeout = () => {};
  await page.fill('[data-setting=zoom]', '120');
  await page.send('[name=profile][value=Team]', 'change');
  assert.equal(page.stored['profile:Mine'].zoom, 120);
  assert.equal(page.stored.active, 'Team');
  assert.equal(page.find('[data-setting=zoom]').value, '100');
});

test('replaces the error once a setting is saved', async () => {
  const page = await openPopup();
  const { set } = page.chrome.storage.sync;
  refuseToSave(page);
  await page.fill('[data-setting=zoom]', '120');
  assert.equal(page.readStatus(), 'Not saved: QUOTA');
  page.chrome.storage.sync.set = set;
  await page.fill('[data-setting=zoom]', '125');
  assert.equal(page.readStatus(), 'Saved.');
});

test('saves the settings as a new profile', async () => {
  const page = await openPopup();
  await saveProfileAs(page, ' Team ');
  assert.equal(page.stored.active, 'Team');
  assert.ok('profile:Default' in page.stored);
  assert.equal(page.find('#profile-name').value, '');
});

test('keeps the typed name when the user declines to replace a profile', async () => {
  const page = await openPopup({ stored: { 'profile:Team': { zoom: 120 } }, confirms: false });
  await saveProfileAs(page, 'Team');
  assert.equal(page.find('#profile-name').value, 'Team');
});

test('deletes a profile once the user confirms', async () => {
  const stored = { active: 'Team', 'profile:Mine': {}, 'profile:Team': {} };
  const declined = await openPopup({ stored: structuredClone(stored), confirms: false });
  await declined.send('[aria-label="Delete Team"]', 'click');
  assert.ok('profile:Team' in declined.stored);

  const confirmed = await openPopup({ stored });
  await confirmed.fill('[data-setting=zoom]', '120');
  await confirmed.send('[aria-label="Delete Team"]', 'click');
  assert.equal('profile:Team' in confirmed.stored, false);
  assert.equal(confirmed.find('[name=profile]:checked').value, 'Mine');
});

test('says so when Chrome refuses to delete a profile', async () => {
  const page = await openPopup({ stored: { 'profile:Mine': {}, 'profile:Team': {} } });
  refuseToSave(page);
  await page.send('[aria-label="Delete Mine"]', 'click');
  assert.equal(page.readStatus(), 'Not saved: QUOTA');
});

test('copies a profile that another person can import', async () => {
  const sender = await openPopup({ stored: { 'profile:Team': { zoom: 120 } } });
  let copied = '';
  sender.window.navigator.clipboard = { writeText: async (text) => void (copied = text) };
  await sender.send('#copy', 'click');

  const receiver = await openPopup();
  await importProfile(receiver, copied);
  assert.equal(receiver.stored.active, 'Team');
  assert.equal(receiver.stored['profile:Team'].zoom, 120);
  assert.equal(receiver.find('#profile-code').value, '');
});

test('imports a profile without its invalid settings', async () => {
  const page = await openPopup();
  const settings = { zoom: 140, addedBg: 'red' };
  await importProfile(page, JSON.stringify({ name: 'x'.repeat(50), settings }));
  const imported = page.stored[`profile:${'x'.repeat(40)}`];
  assert.equal(imported.zoom, 140);
  assert.equal(imported.addedBg, '#86e5a2');
});

for (const code of [
  'not json',
  '{"name":" ","settings":{}}',
  '{"name":"Team"}',
  '{"name":"Team","settings":null}',
  '{"name":"Team","settings":[]}',
]) {
  test(`refuses to import ${code}`, async () => {
    const page = await openPopup();
    await importProfile(page, code);
    assert.deepEqual(page.stored, {});
    assert.match(page.readStatus(), /is not a Difflight profile/);
  });
}

const activeTab = { id: 7, url: `${SITE}/merge_requests/1/diffs` };
const allowedSite = { stored: { sites: [SITE] }, allowedPatterns: [`${SITE}/*`] };

test('starts a review in the open tab, then gets out of the way', async () => {
  const messages = [];
  const answer = (message) => messages.push(message) > 0;
  const { find, send, window } = await openPopup({
    ...allowedSite,
    tabs: [{ ...activeTab, answer }],
  });
  let isClosed = false;
  window.close = () => (isClosed = true);
  assert.equal(find('#review').hidden, false);
  await send('#review', 'click');
  assert.deepEqual(messages, ['enter-review']);
  assert.equal(isClosed, true);
});

test('explains where a review can start', async () => {
  const { readStatus, send } = await openPopup({ ...allowedSite, tabs: [activeTab] });
  await send('#review', 'click');
  assert.match(readStatus(), /merge request/);
});

test('offers a review only where Difflight is active', async () => {
  const { find } = await openPopup({ tabs: [activeTab] });
  assert.equal(find('#review').hidden, true);
});

test('keeps the GitHub token in this browser, without showing it again', async () => {
  const { local, stored, find, send } = await openPopup();
  assert.equal(find('#remove-token').hidden, true);
  find('#token').value = ' secret ';
  await send('#github-token', 'submit');
  assert.equal(local['github-token'], 'secret');
  assert.ok(!JSON.stringify(stored).includes('secret'));
  assert.equal(find('#token').value, '');
  await send('#remove-token', 'click');
  assert.deepEqual(local, {});
});
