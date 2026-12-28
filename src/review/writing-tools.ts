/** Replaces the selected text by the three parts, then selects the content. */
export interface TextEdit {
  before: string;
  content: string;
  after: string;
}

export interface WritingTool {
  name: string;
  edit: (selected: string) => TextEdit;
}

/** The ones for a reaction, with the names that GitLab gives them. */
export const REACTIONS = [
  { emoji: '👍', meaning: 'Agreed', name: 'thumbsup' },
  { emoji: '🎉', meaning: 'Well done', name: 'tada' },
  { emoji: '❤️', meaning: 'Love it', name: 'heart' },
  { emoji: '🚀', meaning: 'Ready to ship', name: 'rocket' },
  { emoji: '😄', meaning: 'Funny', name: 'smile' },
  { emoji: '👀', meaning: 'Have a look', name: 'eyes' },
];

export const EMOJIS = [
  ...REACTIONS,
  { emoji: '🤔', meaning: 'Not sure' },
  { emoji: '💡', meaning: 'Idea' },
  { emoji: '⚠️', meaning: 'Careful' },
  { emoji: '🐛', meaning: 'Bug' },
];

const wrap = (mark: string) => (content: string) => ({ before: mark, content, after: mark });

const editCode = (content: string) =>
  content.includes('\n') ? { before: '```\n', content, after: '\n```' } : wrap('`')(content);

const editLink = (selected: string) =>
  selected
    ? { before: `[${selected}](`, content: 'url', after: ')' }
    : { before: '[', content: 'text', after: '](url)' };

export const FORMATS: WritingTool[] = [
  { name: 'Bold', edit: wrap('**') },
  { name: 'Italic', edit: wrap('_') },
  { name: 'Code', edit: editCode },
  { name: 'Link', edit: editLink },
];

/** GitLab replaces the commented line, and those above it, with the content, once someone applies it. */
export function suggestChange(lines: string[], textBefore: string): TextEdit {
  const lineBreak = textBefore === '' || textBefore.endsWith('\n') ? '' : '\n';
  const content = lines.join('\n');
  const fence = content.includes('```') ? '````' : '```';
  return {
    before: `${lineBreak}${fence}suggestion:-${lines.length - 1}+0\n`,
    content,
    after: `\n${fence}\n`,
  };
}

export function applyEdit(field: HTMLTextAreaElement, { before, content, after }: TextEdit) {
  const start = field.selectionStart + before.length;
  field.focus();
  // Deprecated, but the only way to insert text that Ctrl + Z can undo
  document.execCommand('insertText', false, before + content + after);
  field.setSelectionRange(start, start + content.length);
}
