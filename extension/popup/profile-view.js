/* global cleanSettings, profileKey, page, createElement, showStatus, askConfirmation */
/* global state, refresh, save, tryToWrite, savePendingSettings */
/* exported showProfiles, connectProfiles */

async function useProfile(name) {
  await savePendingSettings();
  await save({ active: name });
  await refresh();
}

async function deleteProfile(name) {
  if (!(await askConfirmation(`Supprimer le profil « ${name} » ?`, 'Supprimer'))) {
    return;
  }
  await savePendingSettings();
  if (await tryToWrite(() => chrome.storage.sync.remove(profileKey(name)))) {
    showStatus(`Profil « ${name} » supprimé.`);
    await refresh();
  }
}

async function saveProfile(name, settings) {
  const alreadyExists = Object.hasOwn(state.profiles, name);
  const question = `Le profil « ${name} » existe déjà. Le remplacer ?`;
  if (alreadyExists && !(await askConfirmation(question, 'Remplacer'))) {
    return false;
  }
  await savePendingSettings();
  const isSaved = await save({
    // The first profile only exists in memory until something is saved
    [profileKey(state.activeProfile)]: state.settings,
    [profileKey(name)]: settings,
    active: name,
  });
  if (isSaved) {
    showStatus(`Profil « ${name} » enregistré.`);
    await refresh();
  }
  return isSaved;
}

function createProfileItem(name) {
  const choice = createElement('input', {
    type: 'radio',
    name: 'profile',
    value: name,
    checked: name === state.activeProfile,
    onchange: () => useProfile(name),
  });
  const deleteButton = createElement(
    'button',
    {
      type: 'button',
      className: 'quiet',
      ariaLabel: `Supprimer ${name}`,
      hidden: Object.keys(state.profiles).length === 1,
      onclick: () => deleteProfile(name),
    },
    'Supprimer',
  );
  return createElement('li', {}, createElement('label', {}, choice, name), deleteButton);
}

function showProfiles() {
  page.profileList.replaceChildren(...Object.keys(state.profiles).map(createProfileItem));
}

async function copyActiveProfile() {
  const { activeProfile: name, settings } = state;
  await navigator.clipboard.writeText(JSON.stringify({ name, settings }, null, 2));
  showStatus(`Profil « ${name} » copié.`);
}

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function parseProfile(code) {
  const { name, settings } = JSON.parse(code);
  if (typeof name !== 'string' || !name.trim() || !isPlainObject(settings)) {
    throw new Error('Not a Difflight profile');
  }
  return {
    name: name.trim().slice(0, page.profileNameInput.maxLength),
    settings: cleanSettings(settings),
  };
}

async function importProfile(code) {
  try {
    const { name, settings } = parseProfile(code);
    return await saveProfile(name, settings);
  } catch {
    showStatus("Ce texte n'est pas un profil Difflight.", 'error');
    return false;
  }
}

function connectProfiles() {
  page.saveAsForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const name = page.profileNameInput.value.trim();
    if (name && (await saveProfile(name, state.settings))) {
      page.saveAsForm.reset();
    }
  });
  page.importForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (await importProfile(page.profileCodeInput.value)) {
      page.importForm.reset();
    }
  });
  page.copyButton.addEventListener('click', copyActiveProfile);
}
