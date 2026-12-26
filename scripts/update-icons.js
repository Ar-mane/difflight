// Writes extension/icons/vscode from the vscode-icons project: pnpm icons
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const VERSION = 'v13.0.0';
const SOURCE = `https://raw.githubusercontent.com/vscode-icons/vscode-icons/${VERSION}/src/iconsManifest`;
const DRAWINGS = new URL('../node_modules/@iconify-json/vscode-icons/icons.json', import.meta.url);
const OUTPUT = new URL('../extension/icons/vscode/', import.meta.url);

// The lists are TypeScript files that only hold data: without their types they are plain scripts
async function readList(file, name, globals = {}) {
  const response = await fetch(`${SOURCE}/${file}.ts`);
  if (!response.ok) {
    throw new Error(`${file}: ${response.status}`);
  }
  const script = (await response.text())
    .replace(/^import .*$/gm, '')
    .replace(/^export const (\w+)(: \w+)? =/gm, 'var $1 =')
    .replace(/\}( as const)?( satisfies [^;]+)?;\s*$/, '};');
  const context = vm.createContext({ FileFormat: {}, ...globals });
  vm.runInContext(script, context);
  return context[name];
}

const { icons, width: defaultWidth, height: defaultHeight } = JSON.parse(readFileSync(DRAWINGS));
const drawingName = (prefix, icon) => `${prefix}-${icon}`.replaceAll('_', '-');

const listNames = ({ extensions = [], filenamesGlob = [], extensionsGlob = [] }) => [
  ...extensions,
  ...filenamesGlob.flatMap((name) => extensionsGlob.map((extension) => `${name}.${extension}`)),
];

function addNames(target, names, icon) {
  for (const name of names) {
    target[name.toLowerCase()] ??= icon;
  }
}

// VS Code asks which language a file is. Only its name is known here, so when several languages
// share an extension, these choose
const PREFERRED_EXTENSIONS = {
  yml: 'yaml',
  jsx: 'reactjs',
  tsx: 'reactts',
  pcss: 'postcss',
  graphql: 'graphql',
  graphqls: 'graphql',
};
const PREFERRED_FILE_NAMES = { makefile: 'gnu' };

function indexFiles(supported) {
  const fileNames = { ...PREFERRED_FILE_NAMES };
  const extensions = { ...PREFERRED_EXTENSIONS };
  const usable = supported.filter(
    ({ icon, disabled }) => !disabled && icons[drawingName('file-type', icon)],
  );
  const spoken = usable.flatMap(({ icon, languages: iconLanguages = [] }) =>
    iconLanguages.map((language) => ({ icon, ...language })),
  );
  for (const { icon, knownExtensions = [] } of spoken) {
    addNames(
      extensions,
      knownExtensions.filter((extension) => extension === icon),
      icon,
    );
  }
  for (const entry of usable) {
    addNames(entry.filename ? fileNames : extensions, listNames(entry), entry.icon);
  }
  for (const { icon, knownExtensions = [], knownFilenames = [] } of spoken) {
    addNames(extensions, knownExtensions, icon);
    addNames(fileNames, knownFilenames, icon);
  }
  return { fileNames, extensions };
}

function indexFolders(supported) {
  const folderNames = {};
  const usable = supported.filter(
    ({ icon, disabled }) => !disabled && icons[drawingName('folder-type', icon)],
  );
  usable.forEach((entry) => addNames(folderNames, listNames(entry), entry.icon));
  return folderNames;
}

function toSvg({ body, width = defaultWidth, height = defaultHeight }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}

const languages = await readList('languages', 'languages');
const files = await readList('supportedExtensions', 'extensions', { languages });
const folders = await readList('supportedFolders', 'extensions');
const names = { ...indexFiles(files.supported), folderNames: indexFolders(folders.supported) };

const usedIcons = new Set([
  ...[...Object.values(names.fileNames), ...Object.values(names.extensions)].flatMap((icon) => [
    drawingName('file-type', icon),
    drawingName('file-type-light', icon),
  ]),
  ...Object.values(names.folderNames).flatMap((icon) =>
    ['folder-type', 'folder-type-light'].flatMap((prefix) => [
      drawingName(prefix, icon),
      `${drawingName(prefix, icon)}-opened`,
    ]),
  ),
  'default-file',
  'default-folder',
  'default-folder-opened',
]);
const drawings = Object.fromEntries(
  [...usedIcons].filter((name) => icons[name]).map((name) => [name, toSvg(icons[name])]),
);

mkdirSync(OUTPUT, { recursive: true });
writeFileSync(new URL('names.json', OUTPUT), JSON.stringify(names));
writeFileSync(new URL('drawings.json', OUTPUT), JSON.stringify(drawings));
console.log(`${Object.keys(drawings).length} drawings, for`);
Object.entries(names).forEach(([kind, map]) => console.log(Object.keys(map).length, kind));
