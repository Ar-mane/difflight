import type { ChangeAddress } from '../lib/change-address';
import { queryGitlab } from './gitlab-api';
import { REQUEST_LIMIT, type RequestStatus } from './types';

interface StatusNode {
  iid: string;
  approved: boolean;
  conflicts: boolean;
  resolvableDiscussionsCount: number | null;
  resolvedDiscussionsCount: number | null;
  approvedBy: { nodes: object[] };
  reviewers: { nodes: { mergeRequestInteraction: { reviewState: string } | null }[] };
}

interface StatusData {
  project: { mergeRequests: { nodes: StatusNode[] } };
}

const STATUS_QUERY = `query ($project: ID!) {
  project(fullPath: $project) {
    mergeRequests(state: opened, sort: CREATED_DESC, first: ${REQUEST_LIMIT}) {
      nodes {
        iid
        approved
        conflicts
        resolvableDiscussionsCount
        resolvedDiscussionsCount
        approvedBy(first: 1) { nodes { id } }
        reviewers(first: 20) { nodes { mergeRequestInteraction { reviewState } } }
      }
    }
  }
}`;

function readDecision({ approved, approvedBy, reviewers }: StatusNode) {
  const isRefused = reviewers.nodes.some(
    ({ mergeRequestInteraction: review }) => review?.reviewState === 'REQUESTED_CHANGES',
  );
  if (isRefused) {
    return 'changes';
  }
  // Where no approval is needed, GitLab says “approved” before anyone looked
  return approved && approvedBy.nodes.length > 0 ? 'approved' : 'pending';
}

export async function readGitlabStatuses({ origin, project }: ChangeAddress) {
  const data = await queryGitlab<StatusData>(origin, STATUS_QUERY, { project });
  return new Map(
    data.project.mergeRequests.nodes.map((node): [string, RequestStatus] => {
      const threadCount = node.resolvableDiscussionsCount ?? 0;
      return [
        `!${node.iid}`,
        {
          decision: readDecision(node),
          threadCount,
          openThreadCount: threadCount - (node.resolvedDiscussionsCount ?? 0),
          hasConflicts: node.conflicts,
        },
      ];
    }),
  );
}
