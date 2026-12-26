/* exported REVIEW_COMMENT_CSS */

// GitLab's own comment boxes and threads during a review, as small pop-ups above the code
const REVIEW_COMMENT_CSS = `
html[data-difflight-review] .rd-app {
  .rd-diff-line-discussions-list,
  .rd-diff-file-discussions:has(> *) {
    display: grid;
    gap: 8px;
    padding: 8px 12px 12px;
    color: var(--difflight-ink);
    font: var(--difflight-text)/1.5 var(--difflight-font);
  }
  .rd-diff-line-discussions-list > div,
  .rd-diff-line-discussions-list > div > div {
    min-width: 0;
    border: 0 !important;
    background: none !important;
  }
  [data-discussion-row] > td {
    background: var(--difflight-side);
  }
  .rd-diff-line-discussions-list button {
    border-radius: var(--difflight-corner) !important;
  }

  /* The box to write in */
  [data-discussion-id]:has(> [data-note-form]) {
    padding: 0 !important;
  }
  /* The line it is about is already highlighted, just above */
  [data-discussion-id]:has(> [data-note-form]) > :not([data-note-form]) {
    display: none !important;
  }
  [data-note-form] {
    position: relative;
    max-width: 560px;
    border: 1px solid var(--difflight-line);
    border-radius: var(--difflight-popup-corner);
    background: var(--difflight-surface);
    box-shadow: var(--difflight-popup-shadow);
    color: var(--difflight-ink);
  }
  .js-discussion-container [data-note-form] {
    border-radius: var(--difflight-corner);
    box-shadow: none;
  }
  [data-note-form]:focus-within {
    border-color: var(--difflight-accent);
  }
  /* A reply is the bottom of its thread, not a box in a box */
  .js-discussion-container [data-testid='reply-wrapper'] [data-note-form] {
    max-width: none;
    border-width: 1px 0 0;
    border-color: var(--difflight-line);
    border-radius: 0;
    background: none;
  }
  .js-discussion-container:has([data-testid='reply-wrapper'] [data-note-form]:focus-within) {
    border-color: var(--difflight-accent) !important;
  }
  [data-note-form] .flash-container:empty {
    display: none;
  }
  [data-note-form] .md-area-wrapper,
  [data-note-form] .md-area {
    border: 0 !important;
    background: none !important;
    box-shadow: none !important;
    outline: 0 !important;
  }
  [data-note-form] textarea.note-textarea {
    height: auto !important;
    min-height: 52px !important;
    max-height: 260px !important;
    padding: 6px 8px !important;
    border: 0 !important;
    background: none !important;
    box-shadow: none !important;
    outline: 0 !important;
    color: inherit !important;
    font: var(--difflight-reading)/1.5 var(--difflight-font) !important;
    field-sizing: content;
    resize: none !important;
  }
  [data-note-form] .md-preview-holder {
    min-height: 52px;
    padding: 6px 8px !important;
    font-size: var(--difflight-reading);
  }

  /* Only the tools of everyday comments, found by their icon as GitLab translates their names */
  [data-note-form] .md-header {
    padding: 0 !important;
    border: 0 !important;
    border-bottom: 1px solid var(--difflight-line) !important;
    border-radius: 0 !important;
    background: none !important;
  }
  [data-note-form] .md-header,
  [data-note-form] .md-header-toolbar,
  [data-note-form] .md-header-toolbar > div {
    width: 100%;
    min-height: 0;
  }
  [data-note-form] .md-header-toolbar {
    padding: 0 !important;
  }
  [data-note-form]
    .md-header-toolbar
    > div
    > :not(
      [data-testid='preview-toggle'],
      :has(> [data-testid='suggestion-button']),
      button:has(
        [data-testid='bold-icon'],
        [data-testid='italic-icon'],
        [data-testid='code-icon'],
        [data-testid='link-icon'],
        [data-testid='paperclip-icon']
      )
    ),
  [data-note-form] .md-header-toolbar > .full-screen,
  [data-note-form] .md-header-toolbar :has(+ [data-testid='suggestion-button']),
  [data-note-form] [data-testid='markdown-field'] .comment-toolbar {
    display: none !important;
  }
  [data-note-form] .md-header-toolbar > div {
    gap: 0 !important;
  }
  [data-note-form] .md-header-toolbar button {
    min-width: 0;
    width: var(--difflight-control);
    height: var(--difflight-control);
    min-height: 0;
    margin: 0 !important;
    padding: 0 !important;
    color: var(--difflight-muted) !important;
    font-size: var(--difflight-small) !important;
  }
  [data-note-form] .md-header-toolbar button:hover {
    background: var(--difflight-hover) !important;
    color: var(--difflight-ink) !important;
  }
  [data-note-form] .md-header-toolbar svg {
    width: 12px;
    height: 12px;
  }
  [data-note-form] .md-header-toolbar [data-testid='suggestion-button'] {
    gap: 4px;
    width: auto !important;
    padding: 0 8px !important;
  }
  [data-note-form] [data-testid='suggestion-button']::after {
    content: 'Suggest change';
  }
  [data-note-form] .md-header-toolbar [data-testid='preview-toggle'] {
    order: 1;
    width: auto !important;
    margin-left: auto !important;
    padding: 0 8px !important;
  }

  /* Between the tools and Preview. In a narrow box, the last ones wrap out of sight */
  .difflight-emojis {
    position: absolute;
    top: 0;
    right: 60px;
    left: 240px;
    display: flex;
    flex-wrap: wrap;
    height: var(--difflight-control);
    overflow: hidden;
    opacity: 0.6;
  }
  .difflight-emojis:is(:hover, :focus-within) {
    opacity: 1;
  }
  .difflight-emojis button {
    width: 20px;
    height: var(--difflight-control);
    padding: 0;
    border: 0;
    background: none;
    font-size: var(--difflight-small);
  }
  .difflight-emojis button:hover,
  .difflight-emojis button:focus-visible {
    background: var(--difflight-hover);
  }

  /* The buttons that send */
  [data-note-form] .comment-warning-wrapper + div {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 !important;
    padding: 0 8px 8px;
  }
  [data-note-form] .comment-warning-wrapper + div > div {
    flex: 1;
    justify-content: flex-end;
    gap: 4px !important;
  }
  [data-note-form] .comment-warning-wrapper + div .gl-button-text {
    margin: 0;
    padding: 0;
    line-height: var(--difflight-control);
  }
  /* "Resolve thread", on the same line */
  [data-note-form] .comment-warning-wrapper + div > label,
  [data-note-form] .custom-checkbox,
  [data-note-form] .custom-control-label {
    min-height: 0;
    margin: 0 !important;
    padding-block: 0 !important;
    color: var(--difflight-muted);
    font-size: var(--difflight-text);
    line-height: 16px;
    white-space: nowrap;
  }
  [data-note-form] .custom-control-label:hover,
  [data-note-form] :checked ~ .custom-control-label {
    color: var(--difflight-ink);
  }
  [data-note-form] :checked ~ .custom-control-label::before {
    border-color: var(--difflight-good) !important;
    background: var(--difflight-good) !important;
  }
  [data-note-form] .comment-warning-wrapper + div button {
    height: var(--difflight-control);
    min-height: 0;
    padding: 0 8px !important;
    border: 0 !important;
    box-shadow: none !important;
    font-size: var(--difflight-text) !important;
  }
  [data-testid='cancel'] {
    order: -1;
  }
  [data-testid='reply-comment-button'] {
    order: 1;
  }
  [data-testid='cancel'],
  [data-testid='add-to-review-button'] {
    background: none !important;
    color: var(--difflight-muted) !important;
  }
  [data-testid='cancel']:hover,
  [data-testid='add-to-review-button']:hover {
    background: var(--difflight-hover) !important;
    color: var(--difflight-ink) !important;
  }
  [data-testid='reply-comment-button'] {
    background: var(--difflight-accent) !important;
    color: var(--difflight-on-accent) !important;
  }
  [data-testid='reply-comment-button']:hover {
    background: var(--difflight-accent-hover) !important;
  }
  [data-testid='reply-comment-button'].disabled {
    background: var(--difflight-hover) !important;
    color: var(--difflight-muted) !important;
  }
  [data-testid='reply-comment-button'] .gl-button-text {
    display: flex;
    font-size: 0;
  }
  [data-testid='reply-comment-button'] .gl-button-text::after {
    content: 'Comment';
    font-size: var(--difflight-text);
  }
  /* When the user edits a comment */
  [data-testid='noteable-note-container']
    [data-testid='reply-comment-button']:not([data-testid='reply-wrapper'] *)
    .gl-button-text::after {
    content: 'Save';
  }

  /* The threads: amber and floating while they are open, green and flat once resolved */
  .js-discussion-container {
    position: relative;
    max-width: 560px;
    border: 1px solid var(--difflight-line) !important;
    border-radius: var(--difflight-popup-corner) !important;
    background: var(--difflight-surface) !important;
    box-shadow: var(--difflight-popup-shadow);
  }
  .js-discussion-container::before {
    content: '';
    position: absolute;
    inset: 8px auto 8px 0;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: var(--difflight-attention);
  }
  .js-discussion-container[data-discussion-resolved='true']::before {
    background: var(--difflight-good);
  }
  .js-discussion-container[data-discussion-resolved='true'] {
    box-shadow: none;
  }
  .js-discussion-container[data-discussion-resolved='true']:not(:hover, :focus-within) .md {
    color: var(--difflight-muted);
  }
  .js-discussion-container :is(li, ul, div:has(> ul), [data-testid='reply-wrapper']):not(.md *) {
    background: none !important;
  }
  .js-discussion-container .js-note-header-info {
    min-height: var(--difflight-control);
    padding: 4px 12px 0 !important;
  }
  .js-discussion-container .js-note-header-info > div {
    min-height: 0;
    margin: 0;
    padding: 0;
    font-size: var(--difflight-text);
  }
  .js-discussion-container .gl-avatar {
    width: 16px;
    height: 16px;
  }
  .js-discussion-container [data-testid='author-name'] ~ span,
  .js-discussion-container .gl-badge {
    display: none !important;
  }
  .js-discussion-container .js-note-header-info button {
    width: 20px;
    height: 20px;
    min-height: 0;
    padding: 2px !important;
  }
  /* Hidden until the mouse or the keyboard gets there */
  .js-discussion-container .js-note-header-info > div:last-child {
    opacity: 0;
  }
  .js-discussion-container
    [data-testid='noteable-note-container']
    > div:is(:hover, :focus-within)
    .js-note-header-info
    > div:last-child {
    opacity: 1;
  }
  .js-discussion-container .js-note-header-info + div {
    margin: 0;
    padding: 0 12px 4px 36px !important;
  }
  .js-discussion-container .md {
    font-size: var(--difflight-reading);
    line-height: 1.5;
  }
  .js-discussion-container .toggle-replies-widget,
  .js-discussion-container li:has(> .toggle-replies-widget) {
    margin: 0;
    padding: 0 12px !important;
    border-width: 0 !important;
  }
  .js-discussion-container [data-testid='collapse-replies-button'],
  .js-discussion-container [data-testid='collapse-replies-button'] .gl-button-text {
    font-size: var(--difflight-small);
  }
  .js-discussion-container [data-testid='reply-wrapper'] {
    padding: 4px 12px 8px !important;
    border: 0 !important;
  }
  .js-discussion-container [data-testid='reply-wrapper']:has([data-note-form]) {
    padding: 4px 0 0 !important;
  }
  .js-discussion-container [data-testid='reply-wrapper'] > div {
    gap: 4px !important;
  }
  .js-discussion-container [data-testid='discussion-reply-tab'] {
    height: var(--difflight-control);
    min-height: 0;
    padding: 0 8px;
    border-radius: var(--difflight-corner);
    background: var(--difflight-surface) !important;
    box-shadow: inset 0 0 0 1px var(--difflight-line) !important;
    font-size: var(--difflight-text);
  }
  .js-discussion-container [data-testid='reply-wrapper'] .gl-button-group .btn {
    height: var(--difflight-control);
    min-height: 0;
    padding: 0 8px !important;
    border: 0 !important;
    background: none !important;
    box-shadow: none !important;
    color: var(--difflight-muted) !important;
    font-size: var(--difflight-text) !important;
  }
  .js-discussion-container [data-testid='reply-wrapper'] .gl-button-group .btn:hover {
    background: var(--difflight-hover) !important;
    color: var(--difflight-ink) !important;
  }
  .js-discussion-container[data-discussion-resolved='false']
    [data-testid='reply-wrapper']
    .gl-button-group
    > .btn:first-child {
    border-radius: var(--difflight-corner) !important;
    background: var(--difflight-good) !important;
    color: var(--difflight-on-strong) !important;
    font-weight: 500 !important;
  }
  .js-discussion-container[data-discussion-resolved='false']
    [data-testid='reply-wrapper']
    .gl-button-group
    > .btn:first-child:hover {
    background: var(--difflight-good-hover) !important;
  }
  .js-discussion-container[data-discussion-resolved='false']
    .gl-button-group
    > .btn:first-child
    .gl-button-text::before {
    content: '✓';
    margin-right: 4px;
  }
  /* The line between the button and its arrow */
  .js-discussion-container [data-testid='reply-wrapper'] .gl-button-group .btn::before {
    display: none;
  }
  /* With N, the thread stops below the file's name and a few lines of its code */
  [data-discussion-row] {
    scroll-margin-top: 140px;
  }
  .rd-diff-line-discussions-list > .gl-border-t:not(:has(.js-discussion-container)) {
    padding: 0 !important;
    border: 0;
  }
  .rd-diff-line-discussions-list > .gl-border-t:not(:has(.js-discussion-container)) > button {
    height: var(--difflight-control);
    min-height: 0;
    padding: 0 8px !important;
    border: 0 !important;
    background: none !important;
    box-shadow: none !important;
    color: var(--difflight-muted) !important;
    font-size: var(--difflight-small);
  }
}`;
