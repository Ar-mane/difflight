import { browser } from 'wxt/browser';

export interface IconRequest {
  kind: 'file' | 'folder';
  name: string;
  isDark: boolean;
  isOpen?: boolean;
}

type Names = Record<string, string>;
interface IconNames {
  fileNames: Names;
  extensions: Names;
  folderNames: Names;
}

const readIconFile = async (path: '/icons/vscode/names.json' | '/icons/vscode/drawings.json') =>
  (await fetch(browser.runtime.getURL(path))).json();

const loadIconFiles = (): Promise<[IconNames, Names]> =>
  Promise.all([
    readIconFile('/icons/vscode/names.json'),
    readIconFile('/icons/vscode/drawings.json'),
  ]);
let iconFiles: ReturnType<typeof loadIconFiles> | undefined;

const readOwn = (map: Names, name = '') => (Object.hasOwn(map, name) ? map[name] : undefined);

function findFileIcon({ fileNames, extensions }: IconNames, fileName: string) {
  // The longest extension first: "cart.spec.ts" is a test before it is TypeScript
  const parts = fileName.split('.').slice(1);
  const candidates = parts.map((_, index) => parts.slice(index).join('.'));
  const extension = candidates.find((candidate) => Object.hasOwn(extensions, candidate));
  return readOwn(fileNames, fileName) ?? readOwn(extensions, extension);
}

// "docs/source" is one row in the tree: the last folder that has an icon gives it
function findFolderIcon({ folderNames }: IconNames, path: string) {
  const name = path.split('/').findLast((folder) => Object.hasOwn(folderNames, folder));
  return readOwn(folderNames, name);
}

/** Finds the drawing of a file or a folder from its name. */
export async function findIcon({ kind, name, isDark, isOpen }: IconRequest): Promise<string> {
  iconFiles ??= loadIconFiles();
  const [names, drawings] = await iconFiles;
  const find = kind === 'folder' ? findFolderIcon : findFileIcon;
  const icon = find(names, name.toLowerCase())?.replaceAll('_', '-');
  const suffix = isOpen ? '-opened' : '';
  const candidates = [
    isDark ? '' : `${kind}-type-light-${icon}${suffix}`,
    `${kind}-type-${icon}${suffix}`,
    `default-${kind}${suffix}`,
  ];
  return candidates.map((candidate) => drawings[candidate]).find(Boolean) ?? '';
}
