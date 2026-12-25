const PRESETS = {
  'Vert vif': { addedBg: '#86e5a2', addedFg: '#03401b', removedBg: '#ffd0a3', removedFg: '#7a2e00' },
  Violet: { addedBg: '#dccbff', addedFg: '#3b1a78', removedBg: '#ffd0a3', removedFg: '#7a2e00' },
  Turquoise: { addedBg: '#93e4de', addedFg: '#064340', removedBg: '#ffd0a3', removedFg: '#7a2e00' },
  Bleu: { addedBg: '#b6d4fe', addedFg: '#0a3069', removedBg: '#ffd0a3', removedFg: '#7a2e00' },
  'Vert et rouge': { addedBg: '#86e5a2', addedFg: '#03401b', removedBg: '#ffb3ad', removedFg: '#6e0b06' },
  Jaune: { addedBg: '#ffe600', addedFg: '#000000', removedBg: '#ffe600', removedFg: '#000000' },
};

const $ = (selector) => document.querySelector(selector);
const inputs = [...document.querySelectorAll('input[name]')];
let state;

const element = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text, ...props });

const showSettings = () => {
  for (const i of inputs) i[i.type === 'checkbox' ? 'checked' : 'value'] = state.settings[i.name];
  $('#diff-style').textContent = state.settings.enabled ? buildCss(state.settings) : '';
};

const show = async () => {
  const items = await Promise.all(state.sites.map(async (site) => {
    const item = element('li');
    item.append(element('span', site));
    if (await allowed(site)) item.append(element('span', 'Activé', { className: 'hint' }));
    else item.append(element('button', 'Autoriser', { type: 'button', className: 'main', onclick: () => addSite(site) }));
    item.append(element('button', 'Retirer', { type: 'button', ariaLabel: `Retirer ${site}`, onclick: () => removeSite(site) }));
    return item;
  }));
  $('#sites').replaceChildren(...items);
  $('#profile').replaceChildren(...Object.keys(state.profiles).map((name) => new Option(name, name, false, name === state.active)));
  $('#delete').disabled = Object.keys(state.profiles).length < 2;
  showSettings();
};

const refresh = async () => { state = await load(); await show(); };

// Says why when Chrome refuses to save (too many profiles or writes)
const store = async (values) => {
  try {
    await chrome.storage.sync.set(values);
    return true;
  } catch (error) {
    $('#profile-status').textContent = `Non enregistré : ${error.message}`;
    return false;
  }
};

const change = async (values, save = true) => {
  Object.assign(state.settings, values);
  showSettings();
  if (save) await store({ [`profile:${state.active}`]: state.settings });
};

async function addSite(address) {
  const site = siteOf(address.trim());
  const status = $('#site-status');
  if (!site) {
    status.textContent = "Ce lien n'est pas une adresse web. Exemple : https://gitlab.exemple.com";
    return;
  }
  // must stay the first await: Chrome only asks right after a click
  if (!await chrome.permissions.request({ origins: [`${site}/*`] })) {
    status.textContent = `Accès refusé : sans lui, Difflight ne peut pas colorer ${site}.`;
    return;
  }
  const { sites } = await load();
  await store({ sites: [...new Set([...sites, site])] });
  $('#url').value = '';
  status.textContent = `Activé sur ${site}. Si une page ouverte ne change pas, recharge-la.`;
  await refresh();
}

async function removeSite(site) {
  await store({ sites: state.sites.filter((s) => s !== site) });
  await chrome.permissions.remove({ origins: [`${site}/*`] });
  $('#site-status').textContent = `${site} retiré.`;
  await refresh();
}

async function saveProfile(name, settings) {
  if (Object.hasOwn(state.profiles, name) && !confirm(`Le profil « ${name} » existe déjà. Le remplacer ?`)) return;
  // the first profile only exists in memory until something is saved
  const current = { [`profile:${state.active}`]: state.settings };
  if (!await store({ ...current, [`profile:${name}`]: settings, active: name })) return;
  $('#profile-status').textContent = `Profil « ${name} » enregistré.`;
  await refresh();
}

for (const i of inputs) {
  const value = () => (i.type === 'checkbox' ? i.checked : i.type === 'range' ? Number(i.value) : i.value);
  // preview while dragging, save once released: Chrome limits writes per minute
  i.addEventListener('input', () => change({ [i.name]: value() }, false));
  i.addEventListener('change', () => change({ [i.name]: value() }));
}

for (const [name, colors] of Object.entries(PRESETS)) {
  const button = element('button', name, { type: 'button', onclick: () => change(colors) });
  button.style.cssText = `background:linear-gradient(100deg, ${colors.addedBg} 70%, ${colors.removedBg} 70%);color:${colors.addedFg}`;
  $('#presets').append(button);
}

$('#site').addEventListener('submit', (event) => { event.preventDefault(); addSite($('#url').value); });
$('#reset').addEventListener('click', () => change(DEFAULTS));
$('#profile').addEventListener('change', async (event) => { await store({ active: event.target.value }); await refresh(); });

$('#save-as').addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = $('#name').value.trim();
  if (!name) return;
  await saveProfile(name, state.settings);
  $('#name').value = '';
});

$('#delete').addEventListener('click', async () => {
  if (!confirm(`Supprimer le profil « ${state.active} » ?`)) return;
  await chrome.storage.sync.remove(`profile:${state.active}`);
  $('#profile-status').textContent = `Profil « ${state.active} » supprimé.`;
  await refresh();
});

$('#export').addEventListener('click', () => {
  const file = new Blob([JSON.stringify({ name: state.active, settings: state.settings }, null, 2)], { type: 'application/json' });
  const link = element('a', '', { href: URL.createObjectURL(file), download: `difflight-${state.active}.json` });
  link.click();
  URL.revokeObjectURL(link.href);
});

$('#import').addEventListener('click', () => $('#file').click());
$('#file').addEventListener('change', async (event) => {
  const [file] = event.target.files;
  if (!file) return;
  try {
    const { name, settings } = JSON.parse(await file.text());
    if (typeof name !== 'string' || !name.trim() || typeof settings !== 'object') throw new Error();
    await saveProfile(name.trim().slice(0, 40), clean(settings));
  } catch {
    $('#profile-status').textContent = "Ce fichier n'est pas un profil Difflight.";
  }
  event.target.value = '';
});

(async () => {
  await refresh();
  const site = siteOf(new URLSearchParams(location.search).get('site') ?? '');
  if (site && !state.sites.includes(site)) $('#url').value = site;
})();
