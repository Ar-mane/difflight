/* exported toSite, sitePattern, hasSiteAccess */

// The port is left out: Chrome's site patterns then match every port
function toSite(address) {
  try {
    const url = new URL(address.includes('://') ? address : `https://${address}`);
    const isWebAddress = ['http:', 'https:'].includes(url.protocol) && url.hostname !== '';
    return isWebAddress ? `${url.protocol}//${url.hostname}` : null;
  } catch {
    return null;
  }
}

const sitePattern = (site) => `${site}/*`;

const hasSiteAccess = (site) => chrome.permissions.contains({ origins: [sitePattern(site)] });
