import type { ChangeAddress } from '../lib/change-address';
import { queryGithub } from './ask-github';
import type { RequestStatus } from './types';

interface StatusNode {
  number: number;
  mergeable: string;
  /** Missing when the repository does not ask for reviews. */
  reviewDecision: string | null;
  latestOpinionatedReviews: { nodes: { state: string }[] };
  reviewThreads: { nodes: { isResolved: boolean }[] };
}

interface StatusData {
  repository: { pullRequests: { nodes: StatusNode[] } };
}

function readDecision({ reviewDecision, latestOpinionatedReviews }: StatusNode) {
  const states = reviewDecision
    ? [reviewDecision]
    : latestOpinionatedReviews.nodes.map(({ state }) => state);
  if (states.includes('CHANGES_REQUESTED')) {
    return 'changes';
  }
  return states.includes('APPROVED') ? 'approved' : 'pending';
}

export async function readGithubStatuses({ project }: ChangeAddress) {
  const [owner = '', name = ''] = project.split('/');
  const { repository } = await queryGithub<StatusData>('readStatuses', { owner, name });
  return new Map(
    repository.pullRequests.nodes.map((node): [string, RequestStatus] => {
      const threads = node.reviewThreads.nodes;
      return [
        `#${node.number}`,
        {
          decision: readDecision(node),
          threadCount: threads.length,
          openThreadCount: threads.filter(({ isResolved }) => !isResolved).length,
          hasConflicts: node.mergeable === 'CONFLICTING',
        },
      ];
    }),
  );
}
