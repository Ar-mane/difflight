/* global createElement */
/* exported createTreeIcon */

const iconSources = new Map();

async function requestIcon(icon) {
  try {
    const svg = await chrome.runtime.sendMessage({ type: 'find-icon', icon });
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  } catch {
    // Difflight was updated since the page loaded: the tree works without icons
    return '';
  }
}

// Images rather than inline SVG, because the drawings reuse the same ids
function createTreeIcon(icon) {
  const key = JSON.stringify(icon);
  const image = createElement('img', {
    className: 'icon',
    alt: '',
    src: iconSources.get(key) ?? '',
  });
  if (!iconSources.has(key)) {
    requestIcon(icon).then((source) => {
      iconSources.set(key, source);
      image.src = source;
    });
  }
  return image;
}
