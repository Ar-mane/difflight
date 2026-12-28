import type { ChangedFile, Thread } from '../hosts/types';

/** A file, with what the user needs to know to review it. */
export interface ReviewFile extends ChangedFile {
  reviewKey: string;
  threads: Thread[];
  openThreadCount: number;
  quickReason: string | null;
  isReviewed: boolean;
}

export interface Folder {
  path: string;
  name: string;
  children: TreeNode[];
  /** Every file inside, in the order of the tree. */
  files: ReviewFile[];
}

export type TreeNode = Folder | ReviewFile;

// Not a possible path, so that it never meets a real folder
export const QUICK_LOOK_PATH = '//quick-look/';

export const isFolder = (node: TreeNode): node is Folder => 'children' in node;
const filesOf = (node: TreeNode) => (isFolder(node) ? node.files : [node]);
const isNodeReviewed = (node: TreeNode) => filesOf(node).every((file) => file.isReviewed);

function createFolder(path: string, name: string, nodes: TreeNode[]): Folder {
  const children = [
    ...nodes.filter(isNodeReviewed),
    ...nodes.filter((node) => !isNodeReviewed(node)),
  ];
  return { path, name, children, files: children.flatMap(filesOf) };
}

// "src" that only holds "cart" becomes one row, "src/cart"
function joinOnlyFolder(folder: Folder): Folder {
  const [child] = folder.children;
  return child && folder.children.length === 1 && isFolder(child)
    ? { ...child, name: `${folder.name}/${child.name}` }
    : folder;
}

function buildChildren(files: ReviewFile[], parentPath: string): TreeNode[] {
  const nextFolder = ({ folder }: ReviewFile) =>
    folder.slice(parentPath.length, folder.indexOf('/', parentPath.length));
  const groups = Map.groupBy(files, (file) =>
    file.folder === parentPath ? file : nextFolder(file),
  );
  return [...groups].map(([group, groupFiles]) => {
    if (typeof group !== 'string') {
      return group;
    }
    const path = `${parentPath}${group}/`;
    return joinOnlyFolder(createFolder(path, group, buildChildren(groupFiles, path)));
  });
}

/** Groups the files by folder. The quick ones come last, in a flat group: their folders say little. */
export function buildReviewTree(files: ReviewFile[]): Folder {
  const tree = createFolder(
    '',
    '',
    buildChildren(
      files.filter((file) => !file.quickReason),
      '',
    ),
  );
  const quickFiles = files.filter((file) => file.quickReason);
  if (quickFiles.length === 0) {
    return tree;
  }
  const quickLook = createFolder(QUICK_LOOK_PATH, 'Quick look', quickFiles);
  return {
    ...tree,
    children: [...tree.children, quickLook],
    files: [...tree.files, ...quickLook.files],
  };
}

/** The same files in the same order, without their folders. */
export const flattenTree = (tree: Folder): Folder => ({
  ...tree,
  children: [
    ...tree.files.filter(({ quickReason }) => !quickReason),
    ...tree.children.filter(({ path }) => path === QUICK_LOOK_PATH),
  ],
});
