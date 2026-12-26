/* exported findIcon */

const readIconFile = async (file) =>
  (await fetch(chrome.runtime.getURL(`icons/vscode/${file}`))).json();

let iconFiles;
function loadIconFiles() {
  iconFiles ??= Promise.all([readIconFile('names.json'), readIconFile('drawings.json')]);
  return iconFiles;
}

const readOwn = (map, name) => (Object.hasOwn(map, name) ? map[name] : undefined);

function findFileIcon({ fileNames, extensions }, fileName) {
  // The longest extension first: "cart.spec.ts" is a test before it is TypeScript
  const parts = fileName.split('.').slice(1);
  const candidates = parts.map((_, index) => parts.slice(index).join('.'));
  const extension = candidates.find((candidate) => Object.hasOwn(extensions, candidate));
  return readOwn(fileNames, fileName) ?? readOwn(extensions, extension);
}

// "docs/source" is one row in the tree: the last folder that has an icon gives it
function findFolderIcon({ folderNames }, path) {
  const name = path.split('/').findLast((folder) => Object.hasOwn(folderNames, folder));
  return readOwn(folderNames, name);
}

async function findIcon({ kind, name, isDark, isOpen }) {
  const [names, drawings] = await loadIconFiles();
  const find = kind === 'folder' ? findFolderIcon : findFileIcon;
  const icon = find(names, name.toLowerCase())?.replaceAll('_', '-');
  const suffix = isOpen ? '-opened' : '';
  const lightDrawing = isDark ? undefined : drawings[`${kind}-type-light-${icon}${suffix}`];
  return (
    lightDrawing ??
    drawings[`${kind}-type-${icon}${suffix}`] ??
    drawings[`default-${kind}${suffix}`]
  );
}
