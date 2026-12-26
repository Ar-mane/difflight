/* global refresh, savePendingSettings, showPreview, connectPreview, showColors, connectColors */
/* global showOptions, connectOptions, showProfiles, connectProfiles */
/* global findCurrentSite, showSites, connectSites */
/* exported showSettings, showEverything */

function showSettings() {
  showPreview();
  showColors();
  showOptions();
}

async function showEverything() {
  showSettings();
  showProfiles();
  await showSites();
}

async function start() {
  connectPreview();
  connectColors();
  connectOptions();
  connectProfiles();
  connectSites();
  // The pop-up closes as soon as the user clicks elsewhere
  window.addEventListener('pagehide', savePendingSettings);

  await findCurrentSite();
  await refresh();
}

start();
