/* global toSite, sitePattern, hasSiteAccess, page, createElement, showStatus */
/* global state, refresh, save */
/* exported findCurrentSite, showSites, connectSites */

let currentSite = null;
let currentTabId;

async function findCurrentSite() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentSite = toSite(tab?.url ?? '');
  currentTabId = tab?.id;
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
    showStatus(`Access denied: Difflight cannot colour ${site}.`, 'error');
    return;
  }
  page.siteForm.reset();
  showStatus(`Active on ${site}. Reload the page if needed.`);
  await refresh();
}

function addTypedSite() {
  const site = toSite(page.siteInput.value.trim());
  if (site) {
    allowSite(site);
  } else {
    showStatus('This link is not a web address. Example: gitlab.example.com', 'error');
  }
}

async function removeSite(site) {
  const isSaved = await save({ sites: state.sites.filter((otherSite) => otherSite !== site) });
  if (isSaved) {
    await removeAccess(site);
    showStatus(`${site} removed.`);
    await refresh();
  }
}

async function createSiteItem(site) {
  const allowButton = createElement(
    'button',
    { type: 'button', onclick: () => allowSite(site), hidden: await hasSiteAccess(site) },
    'Allow',
  );
  const removeButton = createElement(
    'button',
    {
      type: 'button',
      className: 'quiet',
      ariaLabel: `Remove ${site}`,
      onclick: () => removeSite(site),
    },
    'Remove',
  );
  return createElement('li', {}, createElement('span', {}, site), allowButton, removeButton);
}

function describeCurrentSite(isActive) {
  if (!currentSite) {
    return 'Open GitLab or GitHub to turn it on here.';
  }
  return isActive ? 'Difflight is active here.' : 'Turn it on for this site?';
}

async function showCurrentSite() {
  const isActive = state.sites.includes(currentSite) && (await hasSiteAccess(currentSite));
  page.currentSite.dataset.active = isActive;
  page.currentSiteName.textContent = currentSite ?? 'No site open';
  page.currentSiteHint.textContent = describeCurrentSite(isActive);
  page.activateButton.hidden = !currentSite || isActive;
  page.reviewButton.hidden = !isActive;
}

async function enterReview() {
  // Chrome refuses the message when the page does not run Difflight yet
  const isReviewing = await chrome.tabs
    .sendMessage(currentTabId, 'enter-review')
    .catch(() => false);
  if (isReviewing) {
    window.close();
  } else {
    showStatus('First open a merge request, a pull request or a commit.', 'error');
  }
}

async function showSites() {
  await showCurrentSite();
  page.siteList.replaceChildren(...(await Promise.all(state.sites.map(createSiteItem))));
}

function connectSites() {
  page.activateButton.addEventListener('click', () => allowSite(currentSite));
  page.reviewButton.addEventListener('click', enterReview);
  page.siteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    addTypedSite();
  });
}
