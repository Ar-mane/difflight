import type { ChangedFile, Thread } from '../hosts/types';
import { SAME_CHANGE_PATH, type SameChange } from './same-change';

/** A file, with what the user needs to know to review it. */
export interface ReviewFile extends ChangedFile {
  reviewKey: string;
  threads: Thread[];
  openThreadCount: number;
  quickReason: string | null;
  sameChange: SameChange | null;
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

const createFolder = (path: string, name: string, children: TreeNode[]): Folder => ({
  path,
  name,
  children,
  files: children.flatMap(filesOf),
});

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

function buildSameChanges(files: ReviewFile[]): Folder[] {
  const groups = Map.groupBy(files, ({ sameChange }) => sameChange?.path ?? '');
  const folders = [...groups].map(([path, group]) =>
    createFolder(path, group[0]?.sameChange?.name ?? '', group),
  );
  return folders.length > 0 ? [createFolder(SAME_CHANGE_PATH, 'Same change', folders)] : [];
}

/** Groups the files by folder. Those that take less time come last: the same change in many files,
    then the quick looks, in a flat group because their folders say little. */
export function buildReviewTree(files: ReviewFile[]): Folder {
  const others = files.filter(({ quickReason, sameChange }) => !quickReason && !sameChange);
  const tree = createFolder('', '', buildChildren(others, ''));
  const quickFiles = files.filter(({ quickReason }) => quickReason);
  const groups = [
    ...buildSameChanges(files.filter(({ quickReason, sameChange }) => !quickReason && sameChange)),
    ...(quickFiles.length > 0 ? [createFolder(QUICK_LOOK_PATH, 'Quick look', quickFiles)] : []),
  ];
  return {
    ...tree,
    children: [...tree.children, ...groups],
    files: [...tree.files, ...groups.flatMap((group) => group.files)],
  };
}

/** The same files in the same order, without their folders. */
export const flattenTree = (tree: Folder): Folder => ({
  ...tree,
  children: [
    ...tree.files.filter(({ quickReason, sameChange }) => !quickReason && !sameChange),
    ...tree.children.filter(({ path }) => [SAME_CHANGE_PATH, QUICK_LOOK_PATH].includes(path)),
  ],
});
