// Approves or requests changes through GitLab's API: its diff page has no button for it.
/* global GITLAB */
/* exported findMergeRequest, readDecision, approve, revokeApproval, requestChanges */

const DECISION_QUERY = `query ($project: ID!, $iid: String!) {
  currentUser { username }
  project(fullPath: $project) {
    mergeRequest(iid: $iid) {
      state
      author { username }
      userPermissions { canApprove }
      approvedBy { nodes { username } }
      reviewers { nodes { username mergeRequestInteraction { reviewState } } }
    }
  }
}`;

const REQUEST_CHANGES_QUERY = `mutation ($project: ID!, $iid: String!) {
  mergeRequestRequestChanges(input: { projectPath: $project, iid: $iid }) { errors }
}`;

const NEWER_COMMITS = 409;
const NEWER_COMMITS_MESSAGE = 'New commits arrived: reload the page';

// The version on screen: GitLab may already have a newer one
function readShownVersion(app) {
  const { fileData = '{}' } = app.querySelector(GITLAB.reviewFile)?.dataset ?? {};
  return JSON.parse(fileData).diff_refs?.head_sha;
}

function findMergeRequest(app) {
  const { iid, project_path: project, mr_path: path } = JSON.parse(app.dataset.appData ?? '{}');
  if (!iid) {
    return null;
  }
  // GitLab can be installed in a folder of its site
  const [root] = path.split(`/${project}/-/`);
  return { iid: String(iid), project, api: `${root}/api`, sha: readShownVersion(app) };
}

async function sendToGitlab(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': document.querySelector('meta[name=csrf-token]')?.content ?? '',
    },
    body: JSON.stringify(body),
  });
  const answer = await response.json().catch(() => ({}));
  if (response.status === NEWER_COMMITS) {
    throw new Error(NEWER_COMMITS_MESSAGE);
  }
  if (!response.ok) {
    throw new Error(answer.message ?? `GitLab answered with error ${response.status}`);
  }
  return answer;
}

async function queryGitlab({ api, project, iid }, query) {
  const url = `${api}/graphql`;
  const { data, errors = [] } = await sendToGitlab(url, { query, variables: { project, iid } });
  if (errors.length > 0) {
    throw new Error(errors[0].message);
  }
  return data;
}

async function readDecision(mergeRequest) {
  const { currentUser, project } = await queryGitlab(mergeRequest, DECISION_QUERY);
  const { state, author, userPermissions, approvedBy, reviewers } = project.mergeRequest;
  const isMe = ({ username }) => username === currentUser?.username;
  const myReview = reviewers.nodes.find(isMe)?.mergeRequestInteraction;
  const isMine = author !== null && isMe(author);
  return {
    state,
    canApprove: userPermissions.canApprove,
    isApproved: approvedBy.nodes.some(isMe),
    // GitLab keeps this answer on a reviewer, and makes everyone but the author a reviewer
    canRequestChanges: !isMine || myReview !== undefined,
    hasRequestedChanges: myReview?.reviewState === 'REQUESTED_CHANGES',
  };
}

const approvalUrl = ({ api, project, iid }, action) =>
  `${api}/v4/projects/${encodeURIComponent(project)}/merge_requests/${iid}/${action}`;

// With the version that was reviewed, GitLab refuses when there are newer commits
const approve = (mergeRequest) =>
  sendToGitlab(approvalUrl(mergeRequest, 'approve'), { sha: mergeRequest.sha });

const revokeApproval = (mergeRequest) => sendToGitlab(approvalUrl(mergeRequest, 'unapprove'), {});

async function requestChanges(mergeRequest) {
  const data = await queryGitlab(mergeRequest, REQUEST_CHANGES_QUERY);
  const [error] = data.mergeRequestRequestChanges.errors;
  if (error) {
    throw new Error(error);
  }
}
