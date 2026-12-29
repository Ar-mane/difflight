export interface ChangeAddress {
  host: 'gitlab' | 'github';
  origin: string;
  project: string;
  /** On a list, nothing is chosen yet, and there is no id. */
  kind: 'request' | 'commit' | 'list';
  id: string;
}

const GITLAB_CHANGE =
  /^\/(?<project>.+?)\/-\/(?:merge_requests\/(?<request>\d+)|commit\/(?<commit>[\da-f]{7,64})|(?<list>merge_requests)\/?$)(?:\/|$)/;
const GITHUB_CHANGE =
  /^\/(?<project>[^/]+\/[^/]+)\/(?:pull\/(?<request>\d+)|commit\/(?<commit>[\da-f]{7,64})|(?<list>pulls)\/?$)(?:\/|$)/;

const SITES = {
  gitlab: GITLAB_CHANGE,
  github: GITHUB_CHANGE,
};

function readKind({ request, list }: Record<string, string | undefined>): ChangeAddress['kind'] {
  if (list) {
    return 'list';
  }
  return request ? 'request' : 'commit';
}

/** Recognises the page of a merge request, a pull request, a commit, or their list. */
export function readChangeAddress(page: URL | Location, githubs: string[]): ChangeAddress | null {
  const host = githubs.includes(page.origin) ? 'github' : 'gitlab';
  const found = SITES[host].exec(page.pathname)?.groups;
  if (!found) {
    return null;
  }
  const { project = '', request, commit = '' } = found;
  return {
    host,
    origin: page.origin,
    project: decodeURIComponent(project),
    kind: readKind(found),
    id: request ?? commit,
  };
}

export const describeAddress = ({ origin, project, kind, id }: ChangeAddress) =>
  `${origin}/${project}/${kind}/${id}`;
