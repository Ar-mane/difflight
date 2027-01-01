import type { IconName } from './Icon.svelte';
import { readPathRules } from './path-rules';

/** Where a project says how to split its changes. */
export const SECTION_FILE = '.difflight';

const ICONS = [
  'book',
  'box',
  'browser',
  'card',
  'code',
  'database',
  'flask',
  'folder',
  'globe',
  'heart',
  'hidden',
  'lock',
  'route',
  'search',
  'server',
  'sliders',
  'target',
] as const satisfies IconName[];

const COLORS = ['blue', 'green', 'orange', 'pink', 'purple', 'red', 'teal'] as const;

/** A part of the project, with its files in any folder. */
export interface Section {
  path: string;
  name: string;
  icon: IconName;
  color: (typeof COLORS)[number] | null;
  /** What matters most. */
  isFocused: boolean;
  /** What nobody has to read. */
  isFolded: boolean;
  /** Without folders, even when the others have them. */
  isList: boolean;
  includes: (path: string) => boolean;
}

// [Name] then its options, and nothing stuck to the bracket: [ab].js is a rule
const TITLE = /^\[([^\]]+)\](?:\s+(.*))?$/;

function readTitle(line: string) {
  const [, name, options = ''] = line.trim().match(TITLE) ?? [];
  if (name === undefined) {
    return null;
  }
  const words = options.split(/\s+/);
  const findChoice = <Choice extends string>(option: string, choices: readonly Choice[]) =>
    choices.find((choice) => words.includes(`${option}=${choice}`));
  return {
    name: name.trim(),
    icon: findChoice('icon', ICONS) ?? 'folder',
    color: findChoice('color', COLORS) ?? null,
    isFocused: words.includes('focus'),
    isFolded: words.includes('folded'),
    isList: words.includes('list'),
  };
}

/** The sections in the order of the file. What comes before the first one is left out. */
export function readSections(text: string): Section[] {
  const sections: (NonNullable<ReturnType<typeof readTitle>> & { rules: string[] })[] = [];
  for (const line of text.split(/\r?\n/)) {
    const title = readTitle(line);
    if (title) {
      sections.push({ ...title, rules: [] });
    } else {
      sections.at(-1)?.rules.push(line);
    }
  }
  return sections.map(({ rules, ...title }, index) => ({
    ...title,
    // Not a possible path, so that it never meets a real folder
    path: `//section/${index}/`,
    includes: readPathRules(rules.join('\n')),
  }));
}

/** The last one wins, as for the rules of .gitignore. */
export const findSection = (sections: Section[], path: string): Section | null =>
  sections.findLast(({ includes }) => includes(path)) ?? null;
