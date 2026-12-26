// Comments are written by other people: only harmless tags and links are kept.
/* global createElement */
/* exported createSafeContent */

const KEPT_TAGS = new Set(
  `A B BLOCKQUOTE BR CODE DEL DETAILS EM H1 H2 H3 H4 H5 H6 HR I IMG LI OL P PRE S STRONG SUB SUMMARY SUP
   TABLE TBODY TD TH THEAD TR UL`.split(/\s+/),
);
const DROPPED_TAGS = new Set(
  'BUTTON IFRAME LINK MATH META NOSCRIPT OBJECT SCRIPT STYLE SVG TEMPLATE TEXTAREA'.split(' '),
);

function readWebAddress(address) {
  if (!address || !URL.canParse(address, window.location.href)) {
    return '';
  }
  const { href, protocol } = new URL(address, window.location.href);
  return ['http:', 'https:'].includes(protocol) ? href : '';
}

function createLink(link) {
  const href = readWebAddress(link.getAttribute('href'));
  return href
    ? createElement('a', { href, target: '_blank', rel: 'noopener noreferrer' })
    : createElement('span');
}

// GitLab loads its pictures late, and keeps their address in data-src until then
const createPicture = (image) =>
  createElement('img', {
    src: readWebAddress(image.dataset.src ?? image.getAttribute('src')),
    alt: image.alt,
    loading: 'lazy',
  });

// GitHub shows a suggestion as a table of its own, one row per line
function createSuggestion(table) {
  const lines = [...table.querySelectorAll('.blob-code-inner')].map((cell) => {
    const kind = cell.matches('.blob-code-deletion') ? 'removed' : 'added';
    return createElement('span', { className: kind }, cell.textContent.trimEnd());
  });
  return createElement('pre', { className: 'suggestion' }, ...lines);
}

function copyElement(element) {
  if (element.tagName === 'A') {
    return createLink(element);
  }
  return element.tagName === 'IMG' ? createPicture(element) : createElement(element.tagName);
}

function copyChildren(source, target) {
  for (const node of source.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      target.append(node.data);
    } else if (node.tagName === 'TABLE' && node.querySelector('.blob-code-inner')) {
      target.append(createSuggestion(node));
    } else if (KEPT_TAGS.has(node.tagName)) {
      const copy = copyElement(node);
      copyChildren(node, copy);
      target.append(copy);
    } else if (
      node.nodeType === Node.ELEMENT_NODE &&
      !DROPPED_TAGS.has(node.tagName.toUpperCase())
    ) {
      copyChildren(node, target);
    }
  }
}

function createSafeContent(html) {
  const content = createElement('div', { className: 'content' });
  copyChildren(new DOMParser().parseFromString(html, 'text/html').body, content);
  return content;
}
