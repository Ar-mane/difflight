import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFakeChrome, settle } from './helpers/fake-chrome.js';
import { loadScripts, readExtensionFile } from './helpers/load-scripts.js';

const HTML = readExtensionFile('options/options.html');
const SCRIPTS = [...HTML.matchAll(/<script src="([^"]+)"/g)].map(([, source]) =>
  source.startsWith('../') ? source.slice('../'.length) : `options/${source}`,
);
const SITE = 'https://gitlab.test';

async function openOptions({ search = '', confirms = true, ...browserOptions } = {}) {
  const browser = createFakeChrome(browserOptions);
  const document = loadScripts(SCRIPTS, {
    html: HTML,
    url: `https://difflight.test/${search}`,
    globals: { chrome: browser.chrome, confirm: () => confirms },
  })('document');
  await settle();

  const find = (selector) => document.querySelector(selector);
  const send = async (selector, eventName) => {
    const { Event } = document.defaultView;
    find(selector).dispatchEvent(new Event(eventName, { cancelable: true }));
    await settle();
  };
  return { ...browser, document, find, send };
}

async function addSite(page, address) {
  page.find('#url').value = address;
  await page.send('#site', 'submit');
}

async function saveProfileAs(page, name) {
  page.find('#name').value = name;
  await page.send('#save-as', 'submit');
}

async function importFile(page, content) {
  const file = { text: async () => content };
  Object.defineProperty(page.find('#file'), 'files', { value: [file] });
  await page.send('#file', 'change');
}

function refuseToSave({ chrome }) {
  const refuse = async () => {
    throw new Error('QUOTA');
  };
  Object.assign(chrome.storage.sync, { set: refuse, remove: refuse });
}

test('shows the stored sites, profiles and settings', async () => {
  const { find } = await openOptions({
    stored: { sites: [SITE], active: 'Team', 'profile:Mine': {}, 'profile:Team': { zoom: 120 } },
  });
  assert.match(find('#sites').textContent, /https:\/\/gitlab\.test/);
  assert.equal(find('#profile').value, 'Team');
  assert.equal(find('[name=zoom]').value, '120');
});

test('adds the site of a merge request link', async () => {
  const page = await openOptions();
  await addSite(page, `${SITE}/a/b/-/merge_requests/1`);
  assert.deepEqual(page.stored.sites, [SITE]);
  assert.ok(page.allowed.has(`${SITE}/*`));
  assert.match(page.find('#site-status').textContent, /^Activé sur/);
});

test('does not store a site that the user refuses to allow', async () => {
  const page = await openOptions();
  page.chrome.permissions.request = async () => false;
  await addSite(page, SITE);
  assert.equal(page.stored.sites, undefined);
  assert.match(page.find('#site-status').textContent, /^Accès refusé/);
});

test('says so when Chrome refuses to save a new site', async () => {
  const page = await openOptions();
  refuseToSave(page);
  await addSite(page, SITE);
  assert.equal(page.find('#site-status').textContent, 'Non enregistré : QUOTA');
  assert.equal(page.find('#url').value, SITE);
  assert.equal(page.allowed.size, 0);
});

test('allows again a site that is already in the list, without saving it twice', async () => {
  const page = await openOptions({ stored: { sites: [SITE] } });
  refuseToSave(page);
  await page.send('#sites button.main', 'click');
  assert.ok(page.allowed.has(`${SITE}/*`));
  assert.match(page.find('#site-status').textContent, /^Activé sur/);
});

test('removes a site and its permission', async () => {
  const page = await openOptions({ stored: { sites: [SITE] }, allowedPatterns: [`${SITE}/*`] });
  await page.send('#sites button', 'click');
  assert.deepEqual(page.stored.sites, []);
  assert.equal(page.allowed.size, 0);
});

test('keeps the permission when Chrome refuses to save the removal', async () => {
  const page = await openOptions({ stored: { sites: [SITE] }, allowedPatterns: [`${SITE}/*`] });
  refuseToSave(page);
  await page.send('#sites button', 'click');
  assert.equal(page.allowed.size, 1);
  assert.equal(page.find('#site-status').textContent, 'Non enregistré : QUOTA');
});

test('keeps the sites that another settings page added', async () => {
  const page = await openOptions({ stored: { sites: [SITE] } });
  page.stored.sites.push('https://other.test');
  await page.send('#sites li button:last-child', 'click');
  assert.deepEqual(page.stored.sites, ['https://other.test']);
});

test('shows what another settings page changed when the user comes back', async () => {
  const page = await openOptions({ stored: { 'profile:Team': {} } });
  page.stored['profile:Team'] = { zoom: 120 };
  Object.defineProperty(page.document, 'hidden', { value: false });
  page.document.dispatchEvent(new page.document.defaultView.Event('visibilitychange'));
  await settle();
  assert.equal(page.find('[name=zoom]').value, '120');
});

test('offers the site given in the address', async () => {
  const { find } = await openOptions({ search: `?site=${encodeURIComponent(SITE)}` });
  assert.equal(find('#url').value, SITE);
});

test('previews a setting while it moves and saves it once released', async () => {
  const page = await openOptions();
  page.find('[name=zoom]').value = '120';
  await page.send('[name=zoom]', 'input');
  assert.match(page.find('#diff-style').textContent, /zoom: 120%/);
  assert.deepEqual(page.stored, {});
  await page.send('[name=zoom]', 'change');
  assert.equal(page.stored['profile:Par défaut'].zoom, 120);
});

test('clears the error once a setting is saved', async () => {
  const page = await openOptions();
  const { set } = page.chrome.storage.sync;
  refuseToSave(page);
  await page.send('[name=zoom]', 'change');
  assert.equal(page.find('#profile-status').textContent, 'Non enregistré : QUOTA');
  page.chrome.storage.sync.set = set;
  await page.send('[name=zoom]', 'change');
  assert.equal(page.find('#profile-status').textContent, '');
});

test('saves the settings as a new profile', async () => {
  const page = await openOptions();
  await saveProfileAs(page, ' Team ');
  assert.equal(page.stored.active, 'Team');
  assert.ok('profile:Par défaut' in page.stored);
  assert.equal(page.find('#name').value, '');
});

test('keeps the typed name when the user declines to replace a profile', async () => {
  const page = await openOptions({ stored: { 'profile:Team': { zoom: 120 } }, confirms: false });
  await saveProfileAs(page, 'Team');
  assert.equal(page.find('#name').value, 'Team');
});

test('deletes the active profile', async () => {
  const page = await openOptions({
    stored: { active: 'Team', 'profile:Mine': {}, 'profile:Team': {} },
  });
  await page.send('#delete', 'click');
  assert.equal('profile:Team' in page.stored, false);
  assert.equal(page.find('#profile').value, 'Mine');
});

test('says so when Chrome refuses to delete a profile', async () => {
  const page = await openOptions({ stored: { 'profile:Mine': {}, 'profile:Team': {} } });
  refuseToSave(page);
  await page.send('#delete', 'click');
  assert.equal(page.find('#profile-status').textContent, 'Non enregistré : QUOTA');
});

test('imports a profile, without its invalid settings', async () => {
  const page = await openOptions();
  const settings = { zoom: 140, addedBg: 'red' };
  await importFile(page, JSON.stringify({ name: 'x'.repeat(50), settings }));
  const imported = page.stored[`profile:${'x'.repeat(40)}`];
  assert.equal(imported.zoom, 140);
  assert.equal(imported.addedBg, '#86e5a2');
});

for (const content of [
  'not json',
  '{"name":" ","settings":{}}',
  '{"name":"Team"}',
  '{"name":"Team","settings":null}',
  '{"name":"Team","settings":[]}',
]) {
  test(`refuses to import ${content}`, async () => {
    const page = await openOptions();
    await importFile(page, content);
    assert.deepEqual(page.stored, {});
    assert.match(page.find('#profile-status').textContent, /n'est pas un profil/);
  });
}
