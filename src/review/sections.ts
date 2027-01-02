import { JSON_SCHEMA, loadAll, YAMLException } from 'js-yaml';
import type { ChangedFile } from '../hosts/types';
import { isDrawing, looksLikeDrawing } from './drawing';
import type { IconName } from './Icon.svelte';
import { readPathRules } from './path-rules';
import { CHANGE_RULES } from './quick-look';

/** Where a project says how to split its changes. */
export const SECTION_FILE = '.difflight.yml';

// difflight.schema.json tells these lists and names to the editors: change them together
export const ICONS = [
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

export const COLORS = ['blue', 'green', 'orange', 'pink', 'purple', 'red', 'teal'] as const;

export const FILE_FIELDS = ['quick-look', 'hidden', 'sections'];
export const SECTION_FIELDS = ['name', 'icon', 'color', 'focus', 'list', 'files'];

type IsIncluded = (file: ChangedFile) => boolean;

/** A part of the project, with its files in any folder. */
export interface Section {
  path: string;
  name: string;
  icon: IconName;
  /** In place of the icon, when the project prefers one. */
  emoji: string;
  /** The path of an SVG, in place of the icon too. */
  drawing: string;
  color: (typeof COLORS)[number] | null;
  /** What matters most. */
  isFocused: boolean;
  /** What nobody has to read. */
  isFolded: boolean;
  /** Without folders, even when the others have them. */
  isList: boolean;
  includes: IsIncluded;
}

/** What the file of a project says. */
export interface ProjectRules {
  sections: Section[];
  /** In place of what Difflight finds quick to read by itself. */
  isQuickLook: IsIncluded | null;
  /** What is wrong in the file, for who wrote it. The rest of the file still counts. */
  mistakes: string[];
}

export const NO_RULES: ProjectRules = { sections: [], isQuickLook: null, mistakes: [] };

type Fields = Record<string, unknown>;
const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Only one, so that it fits. Some are written without the sign that asks for their colours
const isEmoji = (value: unknown): value is string =>
  typeof value === 'string' &&
  [value, `${value}\uFE0F`].some((text) => /^\p{RGI_Emoji}$/v.test(text));

class ProjectFile {
  readonly mistakes: string[] = [];

  read(content: unknown): ProjectRules {
    if (!isFields(content)) {
      this.mistakes.push('It needs quick-look, hidden or sections');
      return { ...NO_RULES, mistakes: this.mistakes };
    }
    this.#checkNames(content, FILE_FIELDS, 'The file');
    const { 'quick-look': quickLook, hidden, sections = [] } = content;
    if (!Array.isArray(sections)) {
      this.mistakes.push('sections: needs a list');
    }
    const ownSections = Array.isArray(sections) ? sections.flatMap(this.#readSection) : [];
    return {
      sections: [...ownSections, ...(hidden === undefined ? [] : [this.#readHidden(hidden)])],
      isQuickLook: quickLook === undefined ? null : this.#readRules(quickLook, 'quick-look'),
      mistakes: this.mistakes,
    };
  }

  #checkNames(fields: Fields, names: string[], place: string) {
    for (const name of Object.keys(fields).filter((field) => !names.includes(field))) {
      this.mistakes.push(`${place}: “${name}” is unknown. Possible: ${names.join(', ')}`);
    }
  }

  #readRules(value: unknown, place: string): IsIncluded {
    const isText = typeof value === 'string';
    if (!isText && !Array.isArray(value)) {
      this.mistakes.push(`${place}: needs rules, one per line`);
      return () => false;
    }
    const lines = (isText ? value.split(/\r?\n/) : value.map(String)).map((line) => line.trim());
    const changeRules = lines.flatMap((line) => CHANGE_RULES[line] ?? []);
    for (const line of lines.filter((text) => text.startsWith('is:') && !CHANGE_RULES[text])) {
      const names = Object.keys(CHANGE_RULES).join(', ');
      this.mistakes.push(`${place}: “${line}” is unknown. Possible: ${names}`);
    }
    const isInPaths = readPathRules(lines.join('\n'));
    return (file) => isInPaths(file.path) || changeRules.some((isMet) => isMet(file));
  }

  #readChoice<Choice extends string>(value: unknown, choices: readonly Choice[], place: string) {
    const choice = choices.find((possible) => possible === value);
    if (value !== undefined && !choice) {
      this.mistakes.push(`${place}: “${value}” is unknown. Possible: ${choices.join(', ')}`);
    }
    return choice;
  }

  #readIcon(value: unknown, place: string): Pick<Section, 'icon' | 'emoji' | 'drawing'> {
    const noIcon = { icon: 'folder', emoji: '', drawing: '' } as const;
    if (isEmoji(value)) {
      return { ...noIcon, emoji: value };
    }
    if (typeof value === 'string' && looksLikeDrawing(value)) {
      if (isDrawing(value)) {
        return { ...noIcon, drawing: value };
      }
      this.mistakes.push(`${place}: this drawing is not the path of an SVG`);
      return noIcon;
    }
    return { ...noIcon, icon: this.#readChoice(value, ICONS, place) ?? 'folder' };
  }

  #readSection = (fields: unknown, index: number): Section[] => {
    if (!isFields(fields) || fields.name === undefined) {
      this.mistakes.push(`sections: number ${index + 1} needs a name`);
      return [];
    }
    const name = String(fields.name);
    this.#checkNames(fields, SECTION_FIELDS, name);
    return [
      {
        // Not a possible path, so that it never meets a real folder
        path: `//section/${index}/`,
        name,
        ...this.#readIcon(fields.icon, `${name}, icon`),
        color: this.#readChoice(fields.color, COLORS, `${name}, color`) ?? null,
        isFocused: fields.focus === true,
        isFolded: false,
        isList: fields.list === true,
        includes: this.#readRules(fields.files, `${name}, files`),
      },
    ];
  };

  #readHidden = (rules: unknown): Section => ({
    path: '//section/hidden/',
    name: 'Hidden',
    icon: 'hidden',
    emoji: '',
    drawing: '',
    color: null,
    isFocused: false,
    isFolded: true,
    isList: true,
    includes: this.#readRules(rules, 'hidden'),
  });
}

// For YAML, a "*" or a "!" at the start of a value has another meaning
const NEEDS_QUOTES = /^\s*(-|[\w-]+:)\s+[*!&[{@`%]/;

function explainYaml({ reason, mark }: YAMLException, text: string) {
  if (!mark) {
    return reason;
  }
  const line = text.split('\n')[mark.line] ?? '';
  const advice = NEEDS_QUOTES.test(line) ? 'put this rule between quotes' : reason;
  return `Line ${mark.line + 1}: ${advice}`;
}

/** Reads the file of a project, and never throws: a mistake must not stop a review. */
export function readProjectRules(text: string): ProjectRules {
  try {
    const [content] = loadAll(text, { schema: JSON_SCHEMA });
    return content === undefined || content === null ? NO_RULES : new ProjectFile().read(content);
  } catch (error) {
    const mistake = error instanceof YAMLException ? explainYaml(error, text) : String(error);
    return { ...NO_RULES, mistakes: [mistake] };
  }
}

/** Whether the project has sections of its own, and not only files to hide. */
export const hasOwnSections = (sections: Section[]) => sections.some(({ isFolded }) => !isFolded);

/** The last one wins, as for the rules of .gitignore. */
export const findSection = (sections: Section[], file: ChangedFile): Section | null =>
  sections.findLast(({ includes }) => includes(file)) ?? null;
