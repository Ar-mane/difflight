import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFakeChrome } from './helpers/fake-chrome.js';
import { loadScripts, readExtensionFile } from './helpers/load-scripts.js';

const drawings = JSON.parse(readExtensionFile('icons/vscode/drawings.json'));
const findIcon = loadScripts(['icons/find-icon.js'], {
  globals: {
    chrome: createFakeChrome().chrome,
    fetch: async (file) => ({ json: () => JSON.parse(readExtensionFile(file)) }),
  },
})('findIcon');

async function assertIcon(icon, expected) {
  const svg = await findIcon({ isDark: true, ...icon });
  assert.ok(drawings[expected], expected);
  assert.equal(svg, drawings[expected], `${icon.name} is not ${expected}`);
}
const assertFile = (name, expected) => assertIcon({ kind: 'file', name }, expected);

test('finds the icon of a file from its extension, whatever its case', async () => {
  await assertFile('df.go', 'file-type-go');
  await assertFile('Cart.TSX', 'file-type-reactts');
  await assertFile('main.py', 'file-type-python');
});

test('picks the usual language when several share an extension', async () => {
  await assertFile('config.yml', 'file-type-yaml');
  await assertFile('config.yaml', 'file-type-yaml');
  await assertFile('index.html', 'file-type-html');
  await assertFile('style.scss', 'file-type-scss');
  await assertFile('Cart.jsx', 'file-type-reactjs');
  await assertFile('Makefile', 'file-type-gnu');
});

test('prefers the whole name, then the longest extension', async () => {
  await assertFile('package.json', 'file-type-npm');
  await assertFile('Dockerfile', 'file-type-docker');
  await assertFile('.gitlab-ci.yml', 'file-type-gitlab');
  await assertFile('cart.spec.ts', 'file-type-testts');
});

test('has a plain icon for unknown files', async () => {
  await assertFile('data.unknown', 'default-file');
  await assertFile('constructor', 'default-file');
});

test('finds the icon of a folder, open or not', async () => {
  await assertIcon({ kind: 'folder', name: 'src' }, 'folder-type-src');
  await assertIcon({ kind: 'folder', name: 'src', isOpen: true }, 'folder-type-src-opened');
  await assertIcon({ kind: 'folder', name: 'docs/unknown' }, 'folder-type-docs');
  await assertIcon({ kind: 'folder', name: 'unknown', isOpen: true }, 'default-folder-opened');
});

test('uses the drawing made for a light background', async () => {
  await assertIcon({ kind: 'file', name: 'a.toml', isDark: false }, 'file-type-light-toml');
  await assertIcon({ kind: 'file', name: 'a.go', isDark: false }, 'file-type-go');
});

test('has a drawing for every name', () => {
  const names = JSON.parse(readExtensionFile('icons/vscode/names.json'));
  const listDrawings = (kind, map) =>
    Object.values(map).map((icon) => `${kind}-type-${icon.replaceAll('_', '-')}`);
  const wanted = [
    ...listDrawings('file', names.fileNames),
    ...listDrawings('file', names.extensions),
    ...listDrawings('folder', names.folderNames),
  ];
  assert.deepEqual(
    wanted.filter((name) => !drawings[name]),
    [],
  );
});
