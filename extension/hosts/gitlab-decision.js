/* global requestGitlab, queryGitlab */
/* exported createGitlabDecision */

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

function readGitlabDecision({ currentUser, project }) {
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

function createGitlabDecision({ origin, project, id }, requestUrl) {
  const variables = { project, iid: id };
  const send = (action, body) =>
    requestGitlab(`${requestUrl}/${action}`, { method: 'POST', body }).catch((error) => {
      throw error.status === NEWER_COMMITS
        ? new Error('New commits arrived: reload the page')
        : error;
    });

  return {
    read: async () => readGitlabDecision(await queryGitlab(origin, DECISION_QUERY, variables)),
    // With the version that was reviewed, GitLab refuses when there are newer commits
    approve: ({ version }) => send('approve', { sha: version.headSha }),
    revokeApproval: () => send('unapprove', {}),
    requestChanges: async () => {
      const data = await queryGitlab(origin, REQUEST_CHANGES_QUERY, variables);
      const [error] = data.mergeRequestRequestChanges.errors;
      if (error) {
        throw new Error(error);
      }
    },
  };
}
