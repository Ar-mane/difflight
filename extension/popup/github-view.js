/* global page, showStatus, GITHUB_TOKEN_KEY */
/* exported showGithubToken, connectGithubToken */

// The token itself is never shown again
async function showGithubToken() {
  const stored = await chrome.storage.local.get(GITHUB_TOKEN_KEY);
  const hasToken = Boolean(stored[GITHUB_TOKEN_KEY]);
  page.tokenInput.placeholder = hasToken ? 'Saved in this browser' : 'Paste a token';
  page.removeTokenButton.hidden = !hasToken;
}

async function saveToken() {
  await chrome.storage.local.set({ [GITHUB_TOKEN_KEY]: page.tokenInput.value.trim() });
  page.tokenForm.reset();
  showStatus('Token saved in this browser. Reload GitHub to use it.');
  await showGithubToken();
}

async function removeToken() {
  await chrome.storage.local.remove(GITHUB_TOKEN_KEY);
  showStatus('Token removed.');
  await showGithubToken();
}

function connectGithubToken() {
  page.tokenForm.addEventListener('submit', (event) => {
    event.preventDefault();
    saveToken();
  });
  page.removeTokenButton.addEventListener('click', removeToken);
}
