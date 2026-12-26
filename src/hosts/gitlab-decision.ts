import type { ChangeAddress } from '../lib/change-address';
import { askGitlab, GitlabError, queryGitlab } from './gitlab-api';
import type { Decision, DecisionState } from './types';

interface User {
  username: string;
}

interface DecisionData {
  currentUser: User | null;
  project: {
    mergeRequest: {
      state: string;
      author: User | null;
      userPermissions: { canApprove: boolean };
      approvedBy: { nodes: User[] };
      reviewers: { nodes: (User & { mergeRequestInteraction: { reviewState: string } })[] };
    };
  };
}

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

function readState({ currentUser, project }: DecisionData): DecisionState {
  const { state, author, userPermissions, approvedBy, reviewers } = project.mergeRequest;
  const isMe = ({ username }: User) => username === currentUser?.username;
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

export function createGitlabDecision(
  { origin, project, id }: ChangeAddress,
  requestUrl: string,
): Decision {
  const variables = { project, iid: id };
  const send = (action: string, body: object) =>
    askGitlab(`${requestUrl}/${action}`, { method: 'POST', body }).catch((error) => {
      throw error instanceof GitlabError && error.status === NEWER_COMMITS
        ? new Error('New commits arrived: reload the page')
        : error;
    });

  return {
    read: async () => readState(await queryGitlab(origin, DECISION_QUERY, variables)),
    // With the version that was reviewed, GitLab refuses when there are newer commits
    approve: ({ version }) => send('approve', { sha: version?.headSha }),
    revokeApproval: () => send('unapprove', {}),
    requestChanges: async () => {
      const { mergeRequestRequestChanges: result } = await queryGitlab<{
        mergeRequestRequestChanges: { errors: string[] };
      }>(origin, REQUEST_CHANGES_QUERY, variables);
      const [error] = result.errors;
      if (error) {
        throw new Error(error);
      }
    },
  };
}
