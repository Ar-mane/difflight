/* global toSite, sitePattern, hasSiteAccess, page, createElement, showStatus */
/* global state, refresh, save */
/* exported findCurrentSite, showSites, connectSites */

let currentSite = null;

async function findCurrentSite() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentSite = toSite(tab?.url ?? '');
}

const removeAccess = (site) => chrome.permissions.remove({ origins: [sitePattern(site)] });

async function allowSite(site) {
  const { sites } = state;
  const isNew = !sites.includes(site);
  // Chrome's request can close the pop-up, so the site is saved before the answer. The save is
  // not awaited yet, because Chrome only asks right after a click.
  const saving = isNew ? save({ sites: [...sites, site] }) : true;
  const isAllowed = await chrome.permissions.request({ origins: [sitePattern(site)] });

  const isSaved = await saving;
  if (!isSaved) {
    // Do not keep access to a site that the list does not show
    await removeAccess(site);
    return;
  }
  if (!isAllowed) {
    await save({ sites });
    showStatus(`Accès refusé : Difflight ne peut pas colorer ${site}.`, 'error');
    return;
  }
  page.siteForm.reset();
  showStatus(`Actif sur ${site}. Au besoin, recharge la page.`);
  await refresh();
}

function addTypedSite() {
  const site = toSite(page.siteInput.value.trim());
  if (site) {
    allowSite(site);
  } else {
    showStatus("Ce lien n'est pas une adresse web. Exemple : gitlab.exemple.com", 'error');
  }
}

async function removeSite(site) {
  const isSaved = await save({ sites: state.sites.filter((otherSite) => otherSite !== site) });
  if (isSaved) {
    await removeAccess(site);
    showStatus(`${site} retiré.`);
    await refresh();
  }
}

async function createSiteItem(site) {
  const allowButton = createElement(
    'button',
    { type: 'button', onclick: () => allowSite(site), hidden: await hasSiteAccess(site) },
    'Autoriser',
  );
  const removeButton = createElement(
    'button',
    {
      type: 'button',
      className: 'quiet',
      ariaLabel: `Retirer ${site}`,
      onclick: () => removeSite(site),
    },
    'Retirer',
  );
  return createElement('li', {}, createElement('span', {}, site), allowButton, removeButton);
}

function describeCurrentSite(isActive) {
  if (!currentSite) {
    return "Ouvre ton GitLab pour l'activer ici.";
  }
  return isActive ? 'Difflight est actif ici.' : "C'est ton GitLab ?";
}

async function showCurrentSite() {
  const isActive = state.sites.includes(currentSite) && (await hasSiteAccess(currentSite));
  page.currentSite.dataset.active = isActive;
  page.currentSiteName.textContent = currentSite ?? 'Aucun site ouvert';
  page.currentSiteHint.textContent = describeCurrentSite(isActive);
  page.activateButton.hidden = !currentSite || isActive;
}

async function showSites() {
  await showCurrentSite();
  page.siteList.replaceChildren(...(await Promise.all(state.sites.map(createSiteItem))));
}

function connectSites() {
  page.activateButton.addEventListener('click', () => allowSite(currentSite));
  page.siteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addTypedSite();
  });
}
