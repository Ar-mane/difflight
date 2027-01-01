import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const NAME = /--difflight-[a-z-]+/g;
// Not &#123; which is a character. The pop-up mixes colours for the user: hsl(var(…)) is calculated
const WRITTEN_COLOR = /(?<!&)#[0-9a-f]{3,8}\b|\b(?:rgba?|light-dark)\(|\bhsla?\((?!var\()/gi;

const design = readFileSync('src/design.css', 'utf8');
const names = new Set([...design.matchAll(/(--difflight-[a-z-]+):/g)].map(([, name]) => name));
const styles = globSync('src/**/*.{css,svelte}')
  .filter((path) => !path.endsWith('design.css'))
  .map((path) => ({
    path,
    // The pop-up needs a first value before it reads the colour of the user
    text: readFileSync(path, 'utf8').replace("toHsl('#000000')", ''),
  }));

test('every colour comes from design.css', () => {
  const written = styles.flatMap(({ path, text }) =>
    [...text.matchAll(WRITTEN_COLOR)].map(([color]) => `${path}: ${color}`),
  );
  expect(written).toEqual([]);
});

test('every name exists, and is used', () => {
  const used = new Set(
    [...styles.map(({ text }) => text), design.replace(/--difflight-[a-z-]+:/g, '')].flatMap(
      (text) => text.match(NAME) ?? [],
    ),
  );
  // The comment of the file speaks of all the colours at once
  used.delete('--difflight-color');
  expect([...used].filter((name) => !names.has(name))).toEqual([]);
  expect([...names].filter((name) => !used.has(name as string))).toEqual([]);
});
