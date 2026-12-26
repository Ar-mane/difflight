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
