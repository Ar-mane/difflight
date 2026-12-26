/* global DEFAULT_SETTINGS, cleanSettings, profileKey, loadState */
/* global toSite, sitePattern, hasSiteAccess, buildDiffCss, COLOR_PRESETS */

const query = (selector) => document.querySelector(selector);

const page = {
  siteForm: query('#site'),
  siteInput: query('#url'),
  siteStatus: query('#site-status'),
  siteList: query('#sites'),
  profileSelect: query('#profile'),
  profileStatus: query('#profile-status'),
  saveAsForm: query('#save-as'),
  profileNameInput: query('#name'),
  deleteButton: query('#delete'),
  exportButton: query('#export'),
  importButton: query('#import'),
  importInput: query('#file'),
  presets: query('#presets'),
  resetButton: query('#reset'),
  previewStyle: query('#diff-style'),
  settingInputs: [...document.querySelectorAll('input[name]')],
};

let state;

function createElement(tag, text, properties = {}) {
  return Object.assign(document.createElement(tag), { textContent: text, ...properties });
}

function showSettings() {
  const { settings } = state;
  for (const input of page.settingInputs) {
    const property = input.type === 'checkbox' ? 'checked' : 'value';
    input[property] = settings[input.name];
  }
  page.previewStyle.textContent = settings.enabled ? buildDiffCss(settings) : '';
}

async function createSiteItem(site) {
  const accessElement = (await hasSiteAccess(site))
    ? createElement('span', 'Activé', { className: 'hint' })
    : createElement('button', 'Autoriser', {
        type: 'button',
        className: 'main',
        onclick: () => addSite(site),
      });
  const removeButton = createElement('button', 'Retirer', {
    type: 'button',
    ariaLabel: `Retirer ${site}`,
    onclick: () => removeSite(site),
  });

  const item = createElement('li');
  item.append(createElement('span', site), accessElement, removeButton);
  return item;
}

async function showSites() {
  page.siteList.replaceChildren(...(await Promise.all(state.sites.map(createSiteItem))));
}

function showProfiles() {
  const names = Object.keys(state.profiles);
  const options = names.map((name) => new Option(name, name, false, name === state.activeProfile));
  page.profileSelect.replaceChildren(...options);
  page.deleteButton.disabled = names.length < 2;
}

async function refresh() {
  state = await loadState();
  await showSites();
  showProfiles();
  showSettings();
}

// Chrome refuses to write when there are too many profiles or writes
async function tryToWrite(write, statusElement) {
  statusElement.textContent = '';
  try {
    await write();
    return true;
  } catch (error) {
    statusElement.textContent = `Non enregistré : ${error.message}`;
    return false;
  }
}

const save = (values, statusElement) =>
  tryToWrite(() => chrome.storage.sync.set(values), statusElement);

function previewSettings(changes) {
  Object.assign(state.settings, changes);
  showSettings();
}

async function changeSettings(changes) {
  previewSettings(changes);
  await save({ [profileKey(state.activeProfile)]: state.settings }, page.profileStatus);
}

async function addSite(address) {
  const site = toSite(address.trim());
  if (!site) {
    page.siteStatus.textContent =
      "Ce lien n'est pas une adresse web. Exemple : https://gitlab.exemple.com";
    return;
  }
  // Must stay the first await: Chrome only asks right after a click
  const isAllowed = await chrome.permissions.request({ origins: [sitePattern(site)] });
  if (!isAllowed) {
    page.siteStatus.textContent = `Accès refusé : sans lui, Difflight ne peut pas colorer ${site}.`;
    return;
  }
  const { sites } = await loadState();
  const isSaved =
    sites.includes(site) || (await save({ sites: [...sites, site] }, page.siteStatus));
  if (!isSaved) {
    // Do not keep access to a site that the list does not show
    await chrome.permissions.remove({ origins: [sitePattern(site)] });
    return;
  }
  page.siteInput.value = '';
  page.siteStatus.textContent = `Activé sur ${site}. Si une page ouverte ne change pas, recharge-la.`;
  await refresh();
}

async function removeSite(site) {
  const { sites } = await loadState();
  const otherSites = sites.filter((otherSite) => otherSite !== site);
  const isSaved = await save({ sites: otherSites }, page.siteStatus);
  if (!isSaved) {
    return;
  }
  await chrome.permissions.remove({ origins: [sitePattern(site)] });
  page.siteStatus.textContent = `${site} retiré.`;
  await refresh();
}

function offerSiteFromAddress() {
  const site = toSite(new URLSearchParams(location.search).get('site') ?? '');
  if (site && !state.sites.includes(site)) {
    page.siteInput.value = site;
  }
}

async function saveProfile(name, settings) {
  const alreadyExists = Object.hasOwn(state.profiles, name);
  if (alreadyExists && !confirm(`Le profil « ${name} » existe déjà. Le remplacer ?`)) {
    return false;
  }
  const values = {
    // The first profile only exists in memory until something is saved
    [profileKey(state.activeProfile)]: state.settings,
    [profileKey(name)]: settings,
    active: name,
  };
  const isSaved = await save(values, page.profileStatus);
  if (isSaved) {
    page.profileStatus.textContent = `Profil « ${name} » enregistré.`;
    await refresh();
  }
  return isSaved;
}

async function deleteActiveProfile() {
  const name = state.activeProfile;
  if (!confirm(`Supprimer le profil « ${name} » ?`)) {
    return;
  }
  const isDeleted = await tryToWrite(
    () => chrome.storage.sync.remove(profileKey(name)),
    page.profileStatus,
  );
  if (isDeleted) {
    page.profileStatus.textContent = `Profil « ${name} » supprimé.`;
    await refresh();
  }
}

function exportActiveProfile() {
  const { activeProfile: name, settings } = state;
  const file = new Blob([JSON.stringify({ name, settings }, null, 2)], {
    type: 'application/json',
  });
  const link = createElement('a', '', {
    href: URL.createObjectURL(file),
    download: `difflight-${name}.json`,
  });
  link.click();
  URL.revokeObjectURL(link.href);
}

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function parseProfile(json) {
  const { name, settings } = JSON.parse(json);
  if (typeof name !== 'string' || !name.trim() || !isPlainObject(settings)) {
    throw new Error('Not a Difflight profile');
  }
  return {
    name: name.trim().slice(0, page.profileNameInput.maxLength),
    settings: cleanSettings(settings),
  };
}

async function importProfile(file) {
  try {
    const { name, settings } = parseProfile(await file.text());
    await saveProfile(name, settings);
  } catch {
    page.profileStatus.textContent = "Ce fichier n'est pas un profil Difflight.";
  }
}

function readInput(input) {
  switch (input.type) {
    case 'checkbox':
      return input.checked;
    case 'range':
      return Number(input.value);
    default:
      return input.value;
  }
}

function connectSettingInputs() {
  for (const input of page.settingInputs) {
    // Preview while dragging, save once released: Chrome limits writes per minute
    input.addEventListener('input', () => previewSettings({ [input.name]: readInput(input) }));
    input.addEventListener('change', () => changeSettings({ [input.name]: readInput(input) }));
  }
}

function createPresetButton([name, colors]) {
  const button = createElement('button', name, {
    type: 'button',
    onclick: () => changeSettings(colors),
  });
  const gradient = `linear-gradient(100deg, ${colors.addedBg} 70%, ${colors.removedBg} 70%)`;
  button.style.cssText = `background:${gradient};color:${colors.addedFg}`;
  return button;
}

function connectSites() {
  page.siteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addSite(page.siteInput.value);
  });
}

function connectProfiles() {
  page.profileSelect.addEventListener('change', async () => {
    await save({ active: page.profileSelect.value }, page.profileStatus);
    await refresh();
  });
  page.saveAsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = page.profileNameInput.value.trim();
    if (name && (await saveProfile(name, state.settings))) {
      page.profileNameInput.value = '';
    }
  });
  page.deleteButton.addEventListener('click', deleteActiveProfile);
  page.exportButton.addEventListener('click', exportActiveProfile);
  page.importButton.addEventListener('click', () => page.importInput.click());
  page.importInput.addEventListener('change', async () => {
    const [file] = page.importInput.files;
    if (file) {
      await importProfile(file);
      page.importInput.value = ''; // so that the same file can be chosen again
    }
  });
}

// The icon opens a new settings page each time: another one may have changed the settings
function refreshWhenShownAgain() {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      refresh();
    }
  });
}

async function start() {
  page.presets.append(...Object.entries(COLOR_PRESETS).map(createPresetButton));
  page.resetButton.addEventListener('click', () => changeSettings(DEFAULT_SETTINGS));
  connectSettingInputs();
  connectSites();
  connectProfiles();
  refreshWhenShownAgain();
  await refresh();
  offerSiteFromAddress();
}

start();
