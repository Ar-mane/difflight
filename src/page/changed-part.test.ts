import { expect, test } from 'vitest';
import { findChangedPart } from './changed-part';

function changedText(text: string, ...otherTexts: string[]) {
  const part = findChangedPart(text, otherTexts);
  return part && text.slice(part.start, part.end);
}

test('finds nothing when no visible text was added', () => {
  expect(changedText('same', 'same\n')).toBe(null);
  expect(changedText('aa', 'aaa')).toBe(null);
  expect(changedText('', '')).toBe(null);
});

test('compares a line that moved with itself, not with its neighbour', () => {
  const text = '3. Never commit or push';
  expect(changedText(text, '3. The user commits', '2. Never commit or push')).toBe('3');
});

test('takes the whole line when the other lines have too little in common', () => {
  expect(changedText('something else', 'nothing to do with it')).toBe('something else');
});
