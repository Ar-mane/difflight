type ReadFile = (path: string) => Promise<string>;

// Only to resolve the paths of the project, such as "../style.css"
const PROJECT_ROOT = 'https://project.invalid/';

function findProjectPath(address: string, pagePath: string): string | null {
  const page = new URL(pagePath, PROJECT_ROOT);
  if (!URL.canParse(address, page)) {
    return null;
  }
  const { href, pathname } = new URL(address, page);
  return href.startsWith(PROJECT_ROOT) ? decodeURIComponent(pathname.slice(1)) : null;
}

// The sites send the files of a project as plain text, which is not a style for the browser
async function insertStyle(link: HTMLLinkElement, pagePath: string, readFile: ReadFile) {
  const path = findProjectPath(link.getAttribute('href') ?? '', pagePath);
  const text = path && (await readFile(path).catch(() => null));
  if (text) {
    const style = link.ownerDocument.createElement('style');
    style.media = link.media;
    style.textContent = text;
    link.replaceWith(style);
  }
}

interface PageFile {
  html: string;
  path: string;
  /** Where its pictures start from. */
  address: string;
}

/** Makes a page that shows what it needs once in a frame. The frame itself runs no script. */
export async function createStillPage({ html, path, address }: PageFile, readFile: ReadFile) {
  const page = new DOMParser().parseFromString(html, 'text/html');
  const styles = page.querySelectorAll<HTMLLinkElement>('link[rel~=stylesheet]');
  await Promise.all([...styles].map((link) => insertStyle(link, path, readFile)));
  for (const link of page.querySelectorAll('a[href^="#"]')) {
    link.setAttribute('href', `about:srcdoc${link.getAttribute('href')}`);
  }
  // The frame opens no window, so the other links stay where they are
  const base = Object.assign(page.createElement('base'), { href: address, target: '_blank' });
  page.head.prepend(base);
  return `<!doctype html>${page.documentElement.outerHTML}`;
}
