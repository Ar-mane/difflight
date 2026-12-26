// Where to find things in GitLab's diff pages. If a GitLab update breaks Difflight, start here.
//
// Two page versions are supported:
// - recent GitLab (seen in 19.x): `rd-*` classes and `data-change` attributes
// - GitLab 16.11: `line_holder`, `line_content` and `diff-line-num` classes
/* exported GITLAB */

const GITLAB = {
  file: 'table.rd-text-view-root, .diff-file, .file-holder',
  row: 'tr.rd-hunk-lines, .line_holder',
  hunkHeader: '.match',

  // Side-by-side view: recent GitLab says so on the row, 16.11 on the cells
  sideBySideRow: '.rd-hunk-lines-parallel',
  sideBySideCell: '.parallel',

  codeCell: 'td.rd-line-content, .line_content',
  addedCodeCell: 'td.rd-line-content[data-change=added], .line_content.new',
  removedCodeCell: 'td.rd-line-content[data-change=removed], .line_content.old',
  codeText: 'pre.rd-line-text, .line_content',
  // Next to the code, in recent GitLab: the line number, and the + or −
  codeMargin: 'td.rd-line-number, td.rd-line-content::before',
  codeLineHeight: 20,

  addedLine: 'td[data-change=added], .line_content.new, .diff-line-num.new',
  removedLine: 'td[data-change=removed], .line_content.old, .diff-line-num.old',

  changedWord: '.idiff',
  addedWord: '.idiff.addition, .line_content.new .idiff',
  removedWord: '.idiff.deletion, .line_content.old .idiff',

  // Review mode, in recent GitLab only
  reviewApp: '.rd-app',
  reviewActions: '.merge-request-tabs-actions',
  reviewFile: 'diff-file',
  viewedCheckbox: '[data-viewed-checkbox]:enabled',
  unfoldButton: '[data-collapsed] [data-click=toggleFile][data-closed]',
  addedLineCount: '.rd-stats-added',
  removedLineCount: '.rd-stats-removed',
  noPreview: '.rd-no-preview-body',
  // Only GitLab in English: in other languages these files stay with the others
  whitespaceNotice: 'only whitespace changes',
  // The box of a new comment is in the same kind of row, but has no fold button yet
  thread: '[data-discussion-row]:has([data-gutter-toggle])',
  commentForm: '[data-note-form]',
  commentText: 'textarea',
  foldThreadButton: '[data-gutter-toggle] button',
  folded: '[data-collapsed]',
};
