/* exported buildReviewTree, QUICK_LOOK_PATH */

// Not a possible path, so that it never meets a real folder
const QUICK_LOOK_PATH = '//quick-look/';

const filesOf = (node) => node.files ?? [node.file];
const isNodeReviewed = (node) => filesOf(node).every((file) => file.isReviewed);

function findOrAddFolder(parent, name) {
  const path = `${parent.path}${name}/`;
  let folder = parent.children.find((child) => child.path === path);
  if (!folder) {
    folder = { path, name, children: [] };
    parent.children.push(folder);
  }
  return folder;
}

function sortReviewedFirst(folder) {
  const children = [
    ...folder.children.filter(isNodeReviewed),
    ...folder.children.filter((child) => !isNodeReviewed(child)),
  ];
  return { ...folder, children, files: children.flatMap(filesOf) };
}

function finishFolder(folder) {
  const children = folder.children.map((child) => (child.children ? finishFolder(child) : child));
  const [onlyChild] = children;
  if (folder.name && children.length === 1 && onlyChild.children) {
    return { ...onlyChild, name: `${folder.name}/${onlyChild.name}` };
  }
  return sortReviewedFirst({ ...folder, children });
}

function buildFolders(files) {
  const root = { path: '', name: '', children: [] };
  for (const file of files) {
    const folderNames = file.folder.split('/').filter(Boolean);
    folderNames.reduce(findOrAddFolder, root).children.push({ file });
  }
  return finishFolder(root);
}

// The quick files come last, in one flat group: their folders say little
function buildReviewTree(files) {
  const tree = buildFolders(files.filter((file) => !file.quickReason));
  const quickFiles = files.filter((file) => file.quickReason);
  if (quickFiles.length === 0) {
    return tree;
  }
  const quickLook = sortReviewedFirst({
    path: QUICK_LOOK_PATH,
    name: 'Quick look',
    children: quickFiles.map((file) => ({ file })),
  });
  return {
    ...tree,
    children: [...tree.children, quickLook],
    files: [...tree.files, ...quickLook.files],
  };
}
