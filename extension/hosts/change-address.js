// Recognises the page of a change, a merge request, a pull request or a commit, from its address.
/* exported readChangeAddress, describeAddress */

const GITLAB_CHANGE =
  /^\/(?<project>.+?)\/-\/(?:merge_requests\/(?<request>\d+)|commit\/(?<commit>[\da-f]{7,64}))(?:\/|$)/;
const GITHUB_CHANGE =
  /^\/(?<project>[^/]+\/[^/]+)\/(?:pull\/(?<request>\d+)|commit\/(?<commit>[\da-f]{7,64}))(?:\/|$)/;

function readChangeAddress({ origin, hostname, pathname }) {
  const isGithub = hostname === 'github.com';
  const found = (isGithub ? GITHUB_CHANGE : GITLAB_CHANGE).exec(pathname)?.groups;
  if (!found) {
    return null;
  }
  return {
    host: isGithub ? 'github' : 'gitlab',
    origin,
    project: decodeURIComponent(found.project),
    kind: found.request ? 'request' : 'commit',
    id: found.request ?? found.commit,
  };
}

const describeAddress = ({ origin, project, kind, id }) => `${origin}/${project}/${kind}/${id}`;
