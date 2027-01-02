import type { ChangeAddress } from '../lib/change-address';
import { askGithub, queryGithub } from './ask-github';
import type { Change, Decision, DecisionState } from './types';
import { NEWER_COMMITS } from './types';

interface DecisionData {
  repository: {
    viewerPermission: string | null;
    pullRequest: {
      state: 'OPEN' | 'CLOSED' | 'MERGED';
      headRefOid: string;
      viewerDidAuthor: boolean;
      latestOpinionatedReviews: {
        nodes: { databaseId: number; state: string; viewerDidAuthor: boolean }[];
      };
    };
  };
}

const CAN_DISMISS = ['WRITE', 'MAINTAIN', 'ADMIN'];

const findMyReview = ({ repository }: DecisionData) =>
  repository.pullRequest.latestOpinionatedReviews.nodes.find((review) => review.viewerDidAuthor);

function refuseBoth(reason: string): DecisionState {
  return {
    isApproved: false,
    hasRequestedChanges: false,
    approvalRefusal: reason,
    requestRefusal: reason,
  };
}

function readState(data: DecisionData): DecisionState {
  const { viewerPermission, pullRequest } = data.repository;
  const { state, viewerDidAuthor } = pullRequest;
  if (viewerDidAuthor) {
    return refuseBoth('GitHub does not let you answer your own pull request');
  }
  const answer = findMyReview(data)?.state;
  const isApproved = answer === 'APPROVED';
  const refusal = state === 'OPEN' ? '' : `This pull request is ${state.toLowerCase()}`;
  const isStuck = isApproved && !CAN_DISMISS.includes(viewerPermission ?? '');
  return {
    isApproved,
    hasRequestedChanges: answer === 'CHANGES_REQUESTED',
    approvalRefusal:
      refusal || (isStuck ? 'GitHub wants the right to write to take an approval back' : ''),
    requestRefusal: refusal,
  };
}

export function createGithubDecision({ project, id }: ChangeAddress): Decision {
  const [owner = '', name = ''] = project.split('/');
  const path = `repos/${project}/pulls/${id}/reviews`;
  const readData = () =>
    queryGithub<DecisionData>('readDecision', { owner, name, number: Number(id) });
  const send = ({ headSha }: Change, answer: { event: string; body?: string }) =>
    askGithub({ path, method: 'POST', body: { ...answer, commit_id: headSha } });

  return {
    read: async ({ canComment, commentHint = '' }) =>
      canComment ? readState(await readData()) : refuseBoth(commentHint),
    async approve(change) {
      // GitHub would accept it, for commits that nobody read
      const { repository } = await readData();
      if (repository.pullRequest.headRefOid !== change.headSha) {
        throw new Error(NEWER_COMMITS);
      }
      await send(change, { event: 'APPROVE' });
    },
    async revokeApproval() {
      const review = findMyReview(await readData());
      const body = { message: 'Approval taken back', event: 'DISMISS' };
      await askGithub({ path: `${path}/${review?.databaseId}/dismissals`, method: 'PUT', body });
    },
    requestChanges: (change, text) => send(change, { event: 'REQUEST_CHANGES', body: text }),
  };
}
