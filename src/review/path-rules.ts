// The rules of .gitignore. They come from the project, which the user may not know. So nothing is
// turned into a RegExp: one rule could make it very slow.

const ANYTHING = 'anything';
type Part = typeof ANYTHING | ((item: string) => boolean);

interface Rule {
  parts: Part[];
  isIncluded: boolean;
  isOnlyFolder: boolean;
}

// The same for the letters of a name and for the folders of a path
function matches(items: string[], parts: Part[]): boolean {
  let item = 0;
  let part = 0;
  let retry: { item: number; part: number } | null = null;
  while (item < items.length) {
    const test = parts[part];
    if (test === ANYTHING) {
      part++;
      retry = { item, part };
    } else if (test?.(items[item] ?? '')) {
      item++;
      part++;
    } else if (retry) {
      retry.item++;
      ({ item, part } = retry);
    } else {
      return false;
    }
  }
  return parts.slice(part).every((test) => test === ANYTHING);
}

// What is between the brackets of [a-z]
function readLetters(text: string) {
  const ranges = [...text.matchAll(/(.)-(.)|(.)/gsu)].map(([, first, last, only]) => ({
    first: first ?? only ?? '',
    last: last ?? only ?? '',
  }));
  return (letter: string) => ranges.some(({ first, last }) => first <= letter && letter <= last);
}

function readLetterPart([token, escaped, not, letters]: RegExpMatchArray): Part {
  if (letters !== undefined) {
    const isInside = readLetters(letters);
    return (letter) => isInside(letter) !== Boolean(not);
  }
  if (token.startsWith('*')) {
    return ANYTHING;
  }
  return token === '?' ? () => true : (letter) => letter === (escaped ?? token);
}

function readNamePart(pattern: string): Part {
  if (pattern === '**') {
    return ANYTHING;
  }
  const tokens = pattern.matchAll(/\\(.)|\[([!^]?)(\]?[^\]]*)\]|\*+|./gsu);
  const parts = [...tokens].map(readLetterPart);
  return (name) => matches([...name], parts);
}

function readRule(line: string): Rule[] {
  const text = line.replace(/(?<!\\)\s+$/, '');
  if (!text || text.startsWith('#')) {
    return [];
  }
  const isIncluded = !text.startsWith('!');
  const pattern = isIncluded ? text : text.slice(1);
  const names = pattern.replace(/\/$/, '').replace(/^\//, '').split('/');
  // Without a "/" before its end, a rule is about a name in any folder
  const isAnywhere = !pattern.slice(0, -1).includes('/');
  const isInside = names.length > 1 && names.at(-1) === '**';
  return [
    {
      parts: [...(isAnywhere ? ['**'] : []), ...names, ...(isInside ? ['*'] : [])].map(
        readNamePart,
      ),
      isIncluded,
      isOnlyFolder: pattern.endsWith('/'),
    },
  ];
}

/** Tells which paths the rules are about. As for Git, nothing takes a file out of a whole folder. */
export function readPathRules(text: string): (path: string) => boolean {
  const rules = text.split(/\r?\n/).flatMap(readRule);
  const isIncluded = (names: string[], isFolder: boolean) =>
    rules.findLast((rule) => (isFolder || !rule.isOnlyFolder) && matches(names, rule.parts))
      ?.isIncluded ?? false;
  return (path) => {
    const names = path.split('/');
    return names.some((_, index) =>
      isIncluded(names.slice(0, index + 1), index < names.length - 1),
    );
  };
}
