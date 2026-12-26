/* global createElement, createTreeIcon, createResizer, QUICK_LOOK_PATH, REVIEW_PANEL_CSS */
/* global createDecisionButtons, createZoomButtons */
/* exported createReviewPanel */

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

function createFileItem(file, { currentId, isDark, actions }) {
  const isCurrent = file.id === currentId;
  const open = createElement(
    'button',
    {
      className: 'open',
      title: file.path,
      ariaCurrent: String(isCurrent),
      onclick: () => actions.open(file.id),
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
        { className: 'threads', title: plural(file.threadCount, 'thread') },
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

function createBar(actions) {
  const title = createElement('h1');
  const decision = createDecisionButtons();
  const zoom = createZoomButtons();
  const finishButton = createElement('button', { className: 'finish', onclick: actions.finish });
  const bar = createElement(
    'header',
    { className: 'bar' },
    createElement('button', { onclick: actions.leave }, 'Leave review'),
    title,
    zoom.element,
    createElement('button', { onclick: actions.toggleFullScreen }, 'Full screen'),
    decision.element,
    finishButton,
  );
  return { bar, title, finishButton, loadDecision: decision.load, showZoom: zoom.show };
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
  const files = createElement(
    'nav',
    { className: 'files', ariaLabel: 'Files to review' },
    progress,
    filter,
    list,
    createShortcuts(),
  );
  return { files, summary, remaining, progress, list };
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

// GitLab has its own dark mode, so the browser's preference is not enough
function isDarkPage(host) {
  const [red] = getComputedStyle(host).color.match(/\d+/g) ?? [0];
  return Number(red) > 127;
}

function createReviewPanel(actions) {
  const host = createElement('difflight-review');
  const { bar, title, finishButton, loadDecision, showZoom } = createBar(actions);
  const fileList = createFileList(actions);
  const style = createElement('style', {}, REVIEW_PANEL_CSS);
  host.attachShadow({ mode: 'open' }).append(style, bar, fileList.files, createResizer());

  const showFiles = ({ files, tree, foldedFolders, currentId }) => {
    const { summary, remaining, progress, list } = fileList;
    const reviewedCount = files.filter((file) => file.isReviewed).length;
    const isCurrentReviewed = files.find((file) => file.id === currentId).isReviewed;
    const finishLabel = isCurrentReviewed ? 'Mark as not reviewed' : 'Reviewed, next';
    summary.textContent = `${reviewedCount} of ${files.length} reviewed`;
    remaining.textContent = describeRemaining(files);
    progress.style.setProperty('--reviewed', `${(100 * reviewedCount) / files.length}%`);
    list.replaceChildren(
      tree.files.length > 0
        ? createTree(tree, { foldedFolders, currentId, isDark: isDarkPage(host), actions })
        : createElement('p', { className: 'empty' }, 'No matching file.'),
    );
    finishButton.classList.toggle('done', isCurrentReviewed);
    finishButton.replaceChildren(finishLabel, createElement('kbd', {}, 'V'));
  };

  const showCurrentItem = () =>
    fileList.list.querySelector('.current')?.scrollIntoView({ block: 'nearest' });

  const showTitle = (text, reservedWidth) => {
    title.textContent = text;
    title.title = text;
    bar.style.paddingRight = `${reservedWidth}px`;
  };

  return { host, showFiles, showCurrentItem, showTitle, loadDecision, showZoom };
}
