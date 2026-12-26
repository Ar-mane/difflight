export interface ChangeAddress {
  host: 'gitlab' | 'github';
  origin: string;
  project: string;
  kind: 'request' | 'commit';
  id: string;
}

const GITLAB_CHANGE =
  /^\/(?<project>.+?)\/-\/(?:merge_requests\/(?<request>\d+)|commit\/(?<commit>[\da-f]{7,64}))(?:\/|$)/;
const GITHUB_CHANGE =
  /^\/(?<project>[^/]+\/[^/]+)\/(?:pull\/(?<request>\d+)|commit\/(?<commit>[\da-f]{7,64}))(?:\/|$)/;

const SITES = {
  gitlab: GITLAB_CHANGE,
  github: GITHUB_CHANGE,
};

/** Recognises the page of a merge request, a pull request or a commit. */
export function readChangeAddress(page: URL | Location): ChangeAddress | null {
  const host = page.hostname === 'github.com' ? 'github' : 'gitlab';
  const found = SITES[host].exec(page.pathname)?.groups;
  if (!found) {
    return null;
  }
  const { project = '', request, commit = '' } = found;
  return {
    host,
    origin: page.origin,
    project: decodeURIComponent(project),
    kind: request ? 'request' : 'commit',
    id: request ?? commit,
  };
}

export const describeAddress = ({ origin, project, kind, id }: ChangeAddress) =>
  `${origin}/${project}/${kind}/${id}`;
