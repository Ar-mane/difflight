import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const STYLED_FILES = [
  'popup/popup.css',
  'review/review-page-css.js',
  'review/review-panel-css.js',
  'review/review-comment-css.js',
];
const readExtensionFile = (path) =>
  readFileSync(new URL(`../extension/${path}`, import.meta.url), 'utf8');
const designNames = new Set(
  [...readExtensionFile('shared/design.css').matchAll(/(--difflight-[\w-]+):/g)].map(
    ([, name]) => name,
  ),
);

for (const path of STYLED_FILES) {
  test(`takes every colour of ${path} from design.css`, () => {
    assert.deepEqual(readExtensionFile(path).match(/#[\da-f]{3,8}\b(?=[^{]*;)/gi) ?? [], []);
  });

  test(`uses only names that design.css has in ${path}`, () => {
    const usedNames = [...readExtensionFile(path).matchAll(/var\((--difflight-[\w-]+)/g)];
    const unknownNames = usedNames
      .map(([, name]) => name)
      .filter((name) => !designNames.has(name) && name !== '--difflight-files-width');
    assert.deepEqual(unknownNames, []);
  });
}
