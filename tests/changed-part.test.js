import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadScripts } from './helpers/load-scripts.js';

const findChangedPart = loadScripts(['content/changed-part.js'])('findChangedPart');

function changedText(text, ...otherTexts) {
  const part = findChangedPart(text, otherTexts);
  return part && text.slice(part.start, part.end);
}

test('finds the text added at the end of a line', () => {
  assert.equal(changedText('Step 9. After them:', 'Step 9.'), 'After them:');
});

test('finds the text added in the middle of a line', () => {
  assert.equal(changedText('a b c', 'a c'), 'b ');
});

test('takes a whole new line, without the spaces around it', () => {
  assert.equal(changedText('  - new line;\n'), '- new line;');
});

test('finds nothing when no visible text was added', () => {
  assert.equal(changedText('same', 'same\n'), null);
  assert.equal(changedText('aa', 'aaa'), null);
  assert.equal(changedText('', ''), null);
});

test('compares a line that moved with itself, not with its neighbour', () => {
  const text = '3. Never commit or push';
  assert.equal(changedText(text, '3. The user commits', '2. Never commit or push'), '3');
});

test('takes the whole line when the other lines have too little in common', () => {
  assert.equal(changedText('something else', 'nothing to do with it'), 'something else');
});
