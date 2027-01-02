import type { ChangeAddress } from '../lib/change-address';
import {
  askGitlab,
  GitlabError,
  queryGitlab,
  readMergeRequest,
  type InMergeRequest,
} from './gitlab-api';
import type { Decision, DecisionState } from './types';
import { NEWER_COMMITS } from './types';

interface User {
  username: string;
}

type DecisionData = InMergeRequest<{
  state: string;
  author: User | null;
  userPermissions: { canApprove: boolean };
  approvedBy: { nodes: User[] };
  reviewers: { nodes: (User & { mergeRequestInteraction: { reviewState: string } })[] };
}> & { currentUser: User | null };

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

const CONFLICT = 409;

function explainRefusal(state: string, canAnswer: boolean): string {
  if (state !== 'opened') {
    return `This merge request is ${state}`;
  }
  return canAnswer ? '' : 'GitLab does not let you approve this merge request';
}

function readState(data: DecisionData): DecisionState {
  const { state, author, userPermissions, approvedBy, reviewers } = readMergeRequest(data);
  const isMe = ({ username }: User) => username === data.currentUser?.username;
  const myReview = reviewers.nodes.find(isMe)?.mergeRequestInteraction;
  const isMine = author !== null && isMe(author);
  const isApproved = approvedBy.nodes.some(isMe);
  const canAnswer = userPermissions.canApprove || isApproved;
  const refusal = explainRefusal(state, canAnswer);
  // GitLab keeps this answer on a reviewer, and makes everyone but the author a reviewer
  const canRequest = !isMine || myReview !== undefined;
  return {
    isApproved,
    hasRequestedChanges: myReview?.reviewState === 'REQUESTED_CHANGES',
    approvalRefusal: refusal,
    requestRefusal:
      refusal || (canRequest ? '' : 'You cannot request changes on your own merge request'),
  };
}

export function createGitlabDecision(
  { origin, project, id }: ChangeAddress,
  requestUrl: string,
): Decision {
  const variables = { project, iid: id };
  const send = (action: string, body: object) =>
    askGitlab(`${requestUrl}/${action}`, { method: 'POST', body }).catch((error) => {
      throw error instanceof GitlabError && error.status === CONFLICT
        ? new Error(NEWER_COMMITS)
        : error;
    });

  return {
    read: async () => readState(await queryGitlab(origin, DECISION_QUERY, variables)),
    // With the version that was reviewed, GitLab refuses when there are newer commits
    approve: ({ version }) => send('approve', { sha: version?.headSha }),
    revokeApproval: () => send('unapprove', {}),
    requestChanges: async (_change, text) => {
      const { mergeRequestRequestChanges: result } = await queryGitlab<{
        mergeRequestRequestChanges: { errors: string[] };
      }>(origin, REQUEST_CHANGES_QUERY, variables);
      const [error] = result.errors;
      if (error) {
        throw new Error(error);
      }
      // GitLab takes no message with this answer: it is a comment of its own
      await send('notes', { body: text });
    },
  };
}
