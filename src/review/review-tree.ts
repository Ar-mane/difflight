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
  /** Its own on the screen: the same folder can be in several sections. */
  path: string;
  name: string;
  /** In full, for who wants to know more. */
  title: string;
  children: TreeNode[];
  /** Every file inside, in the order of the tree. */
  files: ReviewFile[];
  section?: Section;
}

export type FileView = 'tree' | 'list';
export type TreeNode = Folder | ReviewFile;

// Not possible paths, so that they never meet a real folder
export const QUICK_LOOK_PATH = '//quick-look/';
export const OTHER_FILES_PATH = '//other-files/';

export const isFolder = (node: TreeNode): node is Folder => 'children' in node;
const filesOf = (node: TreeNode) => (isFolder(node) ? node.files : [node]);

const createFolder = (names: Pick<Folder, 'path' | 'name' | 'title'>, children: TreeNode[]) => ({
  ...names,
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

/** Puts the files of a group in their folders. */
function buildFolders(files: ReviewFile[], groupPath: string, parentPath = ''): TreeNode[] {
  const nextFolder = ({ folder }: ReviewFile) =>
    folder.slice(parentPath.length, folder.indexOf('/', parentPath.length));
  const groups = Map.groupBy(files, (file) =>
    file.folder === parentPath ? file : nextFolder(file),
  );
  return [...groups].map(([group, groupFiles]) => {
    if (typeof group !== 'string') {
      return group;
    }
    const title = `${parentPath}${group}/`;
    const names = { path: `${groupPath}${title}`, name: group, title };
    return joinOnlyFolder(createFolder(names, buildFolders(groupFiles, groupPath, title)));
  });
}

/** How the user looks at the files: in their folders or not, and with the sections or without. */
export interface TreeOptions {
  view: FileView;
  /** None when the project has none, or when the user does not want them. */
  sections: Section[];
}

/** The group of a file above its folders, or nothing. */
export function findGroupPath({ quickReason, section }: ReviewFile, { sections }: TreeOptions) {
  if (sections.length > 0 && section) {
    return section.path;
  }
  if (quickReason) {
    return QUICK_LOOK_PATH;
  }
  return sections.length > 0 ? OTHER_FILES_PATH : '';
}

/** The folders say little about what nobody has to read. */
const isFlat = (view: FileView, section?: Section | null) =>
  view === 'list' || section?.isList || section?.isFolded || false;

/** Whether the row of a file must say its folder, because nothing above does. */
export const isOutOfFolders = ({ section }: ReviewFile, { view, sections }: TreeOptions) =>
  isFlat(view, sections.length > 0 ? section : null);

const nodeOf = (section: Section) => ({ path: section.path, name: section.name, section });

/** Groups the files by section, in the order of the project, then by folder. The files of no section
    come before those that nobody has to read, and the quick looks come last. */
export function buildReviewTree(files: ReviewFile[], options: TreeOptions): Folder {
  const { view, sections } = options;
  const groups = Map.groupBy(files, (file) => findGroupPath(file, options));
  const readFolders = (path: string, section?: Section) => {
    const folders = buildFolders(groups.get(path) ?? [], path);
    return isFlat(view, section) ? folders.flatMap(filesOf) : folders;
  };
  const nodes: { path: string; name: string; section?: Section }[] = [
    ...sections.filter(({ isFolded }) => !isFolded).map(nodeOf),
    { path: OTHER_FILES_PATH, name: 'Everything else' },
    ...sections.filter(({ isFolded }) => isFolded).map(nodeOf),
  ];
  const shownGroups = nodes
    .filter(({ path }) => groups.has(path))
    .map(({ section, ...node }) => ({
      ...createFolder({ ...node, title: node.name }, readFolders(node.path, section)),
      section,
    }));
  const quickLook = { path: QUICK_LOOK_PATH, name: 'Quick look', title: 'Quick look' };
  const quickFiles = groups.get(QUICK_LOOK_PATH);
  return createFolder({ path: '', name: '', title: '' }, [
    ...readFolders(''),
    ...shownGroups,
    ...(quickFiles ? [createFolder(quickLook, quickFiles)] : []),
  ]);
}
