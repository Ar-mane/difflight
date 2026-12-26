// Small copies of GitLab's diff HTML, with only what Difflight looks at.

const recentCell = (change, text) =>
  text === null
    ? '<td></td>'
    : `<td class="rd-line-content" data-change="${change}"><pre>${text}</pre></td>`;

/** GitLab 19.x */
export const recent = {
  file: (...rows) => `<table class="rd-text-view-root">${rows.join('')}</table>`,
  line: (change, text) => `<tr class="rd-hunk-lines">${recentCell(change, text)}</tr>`,
  sideBySide: (removed, added) =>
    `<tr class="rd-hunk-lines rd-hunk-lines-parallel">
      ${recentCell('removed', removed)}${recentCell('added', added)}
    </tr>`,
};

/** GitLab 16.11 */
export const older = {
  file: (...rows) => `<div class="diff-file"><table>${rows.join('')}</table></div>`,
  header: () => '<tr class="line_holder"><td class="match">@@</td></tr>',
  line: (change, text) =>
    `<tr class="line_holder"><td class="line_content ${change}">${text}</td></tr>`,
};

const element = (tag, className, text) =>
  text ? `<${tag} class="${className}">${text}</${tag}>` : '';

const reviewFile = (file, index) => {
  const {
    path,
    oldPath = path,
    added = 1,
    notice,
    checkbox = '',
    threads = 0,
    isFolded,
    sha,
  } = file;
  const id = `${index}`.repeat(9);
  const data = JSON.stringify({
    old_path: oldPath,
    new_path: path,
    diff_refs: { head_sha: sha },
    viewer: notice ? 'no_preview' : 'text_inline',
  }).replaceAll('"', '&quot;');
  const thread = '<tr data-discussion-row data-collapsed><td data-gutter-toggle><button></button>';
  return `<diff-file id="${id}-file" data-code-review-id="review-${id}" data-file-data="${data}">
    <article ${isFolded ? 'data-collapsed' : ''}>
      <button data-click="toggleFile" data-closed></button>
      ${element('span', 'rd-stats-added', added && `+${added}`)}
      ${element('div', 'rd-no-preview-body', notice)}
      ${checkbox}
      <table>${thread.repeat(threads)}</table>
    </article>
  </diff-file>`;
};

/** The changes of a merge request or a commit, in recent GitLab. */
export const reviewPage = (files, appData = {}) => `
  <title>Add taxes (!12) · Merge requests · GitLab</title>
  <article class="rd-app" data-app-data="${JSON.stringify(appData).replaceAll('"', '&quot;')}">
    ${files.map(reviewFile).join('')}
  </article>`;
