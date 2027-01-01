import type { ChangedFile, Thread } from '../hosts/types';
import type { Section } from './sections';

/** A file, with what the user needs to know to review it. */
export interface ReviewFile extends ChangedFile {
  reviewKey: string;
  threads: Thread[];
  openThreadCount: number;
  quickReason: string | null;
  section: Section | null;
  isReviewed: boolean;
}

export interface Folder {
  path: string;
  name: string;
  children: TreeNode[];
  /** Every file inside, in the order of the tree. */
  files: ReviewFile[];
  section?: Section;
}

export type FileView = 'tree' | 'list' | 'sections';
export type TreeNode = Folder | ReviewFile;

// Not possible paths, so that they never meet a real folder
export const QUICK_LOOK_PATH = '//quick-look/';
export const OTHER_FILES_PATH = '//other-files/';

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

/** Groups the files by folder. The quick looks come last, in a flat group: their folders say little. */
export function buildReviewTree(files: ReviewFile[]): Folder {
  const filesToRead = files.filter(({ quickReason }) => !quickReason);
  const tree = createFolder('', '', buildChildren(filesToRead, ''));
  const quickFiles = files.filter(({ quickReason }) => quickReason);
  return quickFiles.length === 0
    ? tree
    : {
        ...tree,
        children: [...tree.children, createFolder(QUICK_LOOK_PATH, 'Quick look', quickFiles)],
        files: [...tree.files, ...quickFiles],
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

/** The group of a file outside the folders, if it is in one. */
export function findGroupPath({ quickReason, section }: ReviewFile, view: FileView): string | null {
  const groupPath = quickReason ? QUICK_LOOK_PATH : null;
  return view === 'sections' ? (section?.path ?? groupPath ?? OTHER_FILES_PATH) : groupPath;
}

/** Groups the files by section, in the order of the project. The files of no section come before
    those that nobody has to read. */
export function buildSectionTree(files: ReviewFile[], sections: Section[]): Folder {
  const groups = Map.groupBy(files, (file) => findGroupPath(file, 'sections'));
  const nodes: (Pick<Folder, 'path' | 'name'> & { section?: Section })[] = [
    ...sections.filter(({ isFolded }) => !isFolded).map(toNode),
    { path: OTHER_FILES_PATH, name: 'Everything else' },
    ...sections.filter(({ isFolded }) => isFolded).map(toNode),
    { path: QUICK_LOOK_PATH, name: 'Quick look' },
  ];
  const folders = nodes.flatMap(({ path, name, section }) => {
    const groupFiles = groups.get(path);
    return groupFiles ? [{ ...createFolder(path, name, groupFiles), section }] : [];
  });
  return createFolder('', '', folders);
}

const toNode = (section: Section) => ({ path: section.path, name: section.name, section });
