/* global createElement, createTreeIcon, QUICK_LOOK_PATH */
/* exported createFileList */

const QUICK_LOOK_HINT =
  'Lock files, snapshots, generated or third-party code, moved files and whitespace changes';

const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;

function readCheckState(files) {
  const reviewedCount = files.filter((file) => file.isReviewed).length;
  if (reviewedCount === 0) {
    return 'false';
  }
  return reviewedCount === files.length ? 'true' : 'mixed';
}

function createRow({ files, label, className, actions }, ...content) {
  const checkState = readCheckState(files);
  const check = createElement('button', {
    className: 'check',
    role: 'checkbox',
    ariaChecked: checkState,
    ariaLabel: `${label} reviewed`,
    onclick: () => actions.toggleReviewed(files),
  });
  const row = createElement('div', { className: `row ${className}` }, check, ...content);
  row.classList.toggle('reviewed', checkState === 'true');
  return row;
}

function createFileItem(file, { currentPath, isDark, actions }) {
  const isCurrent = file.path === currentPath;
  const open = createElement(
    'button',
    {
      className: 'open',
      title: file.path,
      ariaCurrent: String(isCurrent),
      onclick: () => actions.open(file.path),
    },
    createTreeIcon({ kind: 'file', name: file.name, isDark }),
    createElement('strong', {}, file.name),
  );
  if (file.quickReason) {
    open.append(createElement('span', {}, file.quickReason));
  }
  if (file.threadCount > 0) {
    open.append(
      createElement(
        'span',
        { className: 'threads', title: plural(file.threadCount, 'open thread') },
        String(file.threadCount),
      ),
    );
  }
  open.append(
    createElement('span', { className: 'added' }, `+${file.added}`),
    createElement('span', { className: 'removed' }, `−${file.removed}`),
  );
  const className = isCurrent ? 'current' : '';
  const row = createRow({ files: [file], label: file.path, className, actions }, open);
  return createElement('li', {}, row);
}

function createFolderIcon({ path, name }, options) {
  return path === QUICK_LOOK_PATH
    ? createElement('span', { className: 'icon' }, '⚡')
    : createTreeIcon({ kind: 'folder', name, ...options });
}

function createFolderItem(folder, options) {
  const { foldedFolders, isDark, actions } = options;
  const { files, path } = folder;
  const isFolded = foldedFolders.has(path);
  const isQuickLook = path === QUICK_LOOK_PATH;
  const reviewedCount = files.filter((file) => file.isReviewed).length;
  const fold = createElement(
    'button',
    {
      className: 'fold',
      title: isQuickLook ? QUICK_LOOK_HINT : path,
      ariaExpanded: String(!isFolded),
      onclick: () => actions.toggleFolder(path),
    },
    createFolderIcon(folder, { isDark, isOpen: !isFolded }),
    createElement('strong', {}, folder.name),
    createElement('span', {}, `${reviewedCount}/${files.length}`),
  );
  const item = createElement(
    'li',
    {},
    createRow(
      {
        files,
        label: isQuickLook ? folder.name : path,
        className: isQuickLook ? 'folder quick-look' : 'folder',
        actions,
      },
      fold,
    ),
  );
  if (!isFolded) {
    item.append(createTree(folder, options));
  }
  return item;
}

function createTree(folder, options) {
  const items = folder.children.map((node) =>
    node.children ? createFolderItem(node, options) : createFileItem(node.file, options),
  );
  return createElement('ul', {}, ...items);
}

function createShortcuts() {
  const shortcuts = [
    ['J', 'next'],
    ['K', 'back'],
    ['V', 'done'],
    ['N', 'thread'],
  ];
  const labels = shortcuts.map(([key, label]) =>
    createElement('span', {}, createElement('kbd', {}, key), label),
  );
  return createElement('p', { className: 'shortcuts' }, ...labels);
}

function createFileList(actions) {
  const summary = createElement('strong');
  const remaining = createElement('span');
  const progress = createElement('p', { className: 'progress' }, summary, remaining);
  const list = createElement('div', { className: 'list' });
  const filter = createElement('input', {
    type: 'text',
    placeholder: 'Find a file',
    ariaLabel: 'Find a file',
    oninput: () => actions.filter(filter.value),
  });
  const element = createElement(
    'nav',
    { className: 'files', ariaLabel: 'Files to review' },
    progress,
    filter,
    list,
    createShortcuts(),
  );

  const show = ({ files, tree, foldedFolders, currentPath }) => {
    const reviewedCount = files.filter((file) => file.isReviewed).length;
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    summary.textContent = `${reviewedCount} of ${files.length} reviewed`;
    remaining.textContent = describeRemaining(files);
    progress.style.setProperty('--reviewed', `${(100 * reviewedCount) / files.length}%`);
    list.replaceChildren(
      tree.files.length > 0
        ? createTree(tree, { foldedFolders, currentPath, isDark, actions })
        : createElement('p', { className: 'empty' }, 'No matching file.'),
    );
  };
  const showCurrentItem = () =>
    list.querySelector('.current')?.scrollIntoView({ block: 'nearest' });
  return { element, show, showCurrentItem };
}

function describeRemaining(files) {
  const filesToReview = files.filter((file) => !file.isReviewed);
  if (filesToReview.length === 0) {
    return 'All reviewed.';
  }
  const filesToRead = filesToReview.filter((file) => !file.quickReason);
  if (filesToRead.length === 0) {
    return 'Only quick looks left.';
  }
  const lineCount = filesToRead.reduce((sum, file) => sum + file.added + file.removed, 0);
  return `${filesToRead.length} to read · ${plural(lineCount, 'line')}`;
}
