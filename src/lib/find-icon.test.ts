import { readFileSync } from 'node:fs';
import { beforeAll, expect, test, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { findIcon } from './find-icon';

const readPublicFile = (path: string) => JSON.parse(readFileSync(`public${path}`, 'utf8'));
const drawings = readPublicFile('/icons/vscode/drawings.json');

beforeAll(() => {
  fakeBrowser.runtime.getURL = (path: string) => path;
  vi.stubGlobal('fetch', async (path: string) => ({ json: async () => readPublicFile(path) }));
});

test.each([
  ['Cart.TSX', 'file-type-reactts'],
  ['cart.spec.ts', 'file-type-testts'],
  ['package.json', 'file-type-npm'],
  ['constructor', 'default-file'],
])('finds the icon of %s', async (name, drawing) => {
  expect(drawings).toHaveProperty([drawing]);
  expect(await findIcon({ kind: 'file', name, isDark: true })).toBe(drawings[drawing]);
});
