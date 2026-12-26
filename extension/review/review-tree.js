/* exported buildReviewTree */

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

function finishFolder(folder) {
  const children = folder.children.map((child) => (child.children ? finishFolder(child) : child));
  const [onlyChild] = children;
  if (folder.name && children.length === 1 && onlyChild.children) {
    return { ...onlyChild, name: `${folder.name}/${onlyChild.name}` };
  }
  const reviewedFirst = [
    ...children.filter(isNodeReviewed),
    ...children.filter((child) => !isNodeReviewed(child)),
  ];
  return { ...folder, children: reviewedFirst, files: reviewedFirst.flatMap(filesOf) };
}

function buildReviewTree(files) {
  const root = { path: '', name: '', children: [] };
  for (const file of files) {
    const folderNames = file.folder.split('/').filter(Boolean);
    folderNames.reduce(findOrAddFolder, root).children.push({ file });
  }
  return finishFolder(root);
}
