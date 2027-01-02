// How many numbers follow each letter of an SVG path
const NUMBER_COUNTS = new Map([
  ['m', 2],
  ['l', 2],
  ['h', 1],
  ['v', 1],
  ['c', 6],
  ['s', 4],
  ['q', 4],
  ['t', 2],
  ['a', 7],
  ['z', 0],
]);
const MAX_LENGTH = 2000;

// In an arc, the 4th and the 5th are 0 or 1, and can touch the next one: "a2 2 0 012 2"
const isFlag = (letter: string, index: number) => letter === 'a' && [3, 4].includes(index % 7);

/** How many numbers are in the text, or -1 when there is something else. */
function countNumbers(letter: string, text: string) {
  let count = 0;
  let rest = text.replace(/^[\s,]+/, '');
  while (rest) {
    const [number] =
      rest.match(isFlag(letter, count) ? /^[01]/ : /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)/) ?? [];
    if (!number) {
      return -1;
    }
    rest = rest.slice(number.length).replace(/^[\s,]+/, '');
    count += 1;
  }
  return count;
}

function isStepRight(step: string) {
  const letter = step.charAt(0).toLowerCase();
  const expected = NUMBER_COUNTS.get(letter);
  const count = countNumbers(letter, step.slice(1));
  return expected === 0 ? count === 0 : count > 0 && count % (expected ?? NaN) === 0;
}

/** Whether a project meant to draw, rather than to write a name. */
export const looksLikeDrawing = (text: string) => /^\s*m\s*[-+.\d]/i.test(text);

/** Whether the text is the path of an SVG, and nothing else: it comes from a project that the user
    may not know. */
export const isDrawing = (text: string) =>
  text.length <= MAX_LENGTH &&
  looksLikeDrawing(text) &&
  text
    .trim()
    .split(/(?=[a-z])/i)
    .every(isStepRight);
