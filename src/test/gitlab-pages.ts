// Small copies of GitLab's diff HTML, with only what Difflight looks at.

const recentCell = (change: string, text: string | null) =>
  text === null
    ? '<td></td>'
    : `<td class="rd-line-content" data-change="${change}"><pre>${text}</pre></td>`;

/** GitLab 19.x */
export const recent = {
  file: (...rows: string[]) => `<table class="rd-text-view-root">${rows.join('')}</table>`,
  line: (change: string, text: string) =>
    `<tr class="rd-hunk-lines">${recentCell(change, text)}</tr>`,
  sideBySide: (removed: string | null, added: string | null) =>
    `<tr class="rd-hunk-lines rd-hunk-lines-parallel">
      ${recentCell('removed', removed)}${recentCell('added', added)}
    </tr>`,
};

/** GitLab 16.11 */
export const older = {
  file: (...rows: string[]) => `<div class="diff-file"><table>${rows.join('')}</table></div>`,
  header: () => '<tr class="line_holder"><td class="match">@@</td></tr>',
  line: (change: string, text: string) =>
    `<tr class="line_holder"><td class="line_content ${change}">${text}</td></tr>`,
};
