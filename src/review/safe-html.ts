// Comments are written by other people: only harmless tags and links are kept.

const KEPT_TAGS = new Set(
  `A B BLOCKQUOTE BR CODE DEL DETAILS EM H1 H2 H3 H4 H5 H6 HR I IMG INPUT LI OL P PRE S STRONG SUB SUMMARY SUP
   TABLE TBODY TD TH THEAD TR UL`.split(/\s+/),
);
const DROPPED_TAGS = new Set(
  'BUTTON IFRAME LINK MATH META NOSCRIPT OBJECT SCRIPT STYLE SVG TEMPLATE TEXTAREA'.split(' '),
);

function readWebAddress(address: string | null | undefined, base: string): string {
  if (!address || !URL.canParse(address, base)) {
    return '';
  }
  const { href, protocol } = new URL(address, base);
  return ['http:', 'https:'].includes(protocol) ? href : '';
}

function createLink(link: HTMLElement, base: string) {
  const address = link.getAttribute('href');
  const href = readWebAddress(address, base);
  // The titles of a page lose their anchors here
  if (!href || address?.startsWith('#')) {
    return document.createElement('span');
  }
  const copy = document.createElement('a');
  return Object.assign(copy, { href, target: '_blank', rel: 'noopener noreferrer' });
}

// GitLab loads its pictures late, and keeps their address in data-src until then
const createPicture = (image: HTMLImageElement, base: string) =>
  Object.assign(document.createElement('img'), {
    src: readWebAddress(image.dataset.src ?? image.getAttribute('src'), base),
    alt: image.alt,
    loading: 'lazy',
  });

// GitHub shows a suggestion as a table of its own, one row per line
function createSuggestion(table: HTMLElement) {
  const suggestion = document.createElement('pre');
  suggestion.className = 'suggestion';
  for (const cell of table.querySelectorAll('.blob-code-inner')) {
    const line = document.createElement('span');
    line.className = cell.matches('.blob-code-deletion') ? 'removed' : 'added';
    line.textContent = cell.textContent?.trimEnd() ?? '';
    suggestion.append(line);
  }
  return suggestion;
}

// GitLab shows a suggestion as a block of code
function createSuggestedCode(block: HTMLElement) {
  const suggestion = document.createElement('pre');
  suggestion.className = 'suggestion';
  for (const text of (block.textContent ?? '').replace(/\n$/, '').split('\n')) {
    const line = document.createElement('span');
    line.className = 'added';
    line.textContent = text;
    suggestion.append(line);
  }
  return suggestion;
}

// Of a list of tasks
function createTick({ checked }: HTMLInputElement): HTMLElement {
  const tick = document.createElement('span');
  tick.textContent = checked ? '☑ ' : '☐ ';
  return tick;
}

function copyElement(element: HTMLElement, base: string): HTMLElement {
  if (element instanceof HTMLImageElement) {
    return createPicture(element, base);
  }
  if (element instanceof HTMLInputElement) {
    return createTick(element);
  }
  const copy =
    element.tagName === 'A' ? createLink(element, base) : document.createElement(element.tagName);
  copyChildren(element, copy, base);
  return copy;
}

function copyChildren(source: HTMLElement, target: ParentNode, base: string) {
  for (const node of source.childNodes) {
    if (node instanceof Text) {
      target.append(node.data);
    } else if (!(node instanceof HTMLElement) || DROPPED_TAGS.has(node.tagName)) {
      continue;
    } else if (node.matches('table:has(.blob-code-inner)')) {
      target.append(createSuggestion(node));
    } else if (node.matches('pre.language-suggestion')) {
      target.append(createSuggestedCode(node));
    } else if (KEPT_TAGS.has(node.tagName)) {
      target.append(copyElement(node, base));
    } else {
      copyChildren(node, target, base);
    }
  }
}

/** `base` is the address that the links and the pictures start from. */
export function createSafeContent(html: string, base = window.location.href): DocumentFragment {
  const content = document.createDocumentFragment();
  copyChildren(new DOMParser().parseFromString(html, 'text/html').body, content, base);
  return content;
}
