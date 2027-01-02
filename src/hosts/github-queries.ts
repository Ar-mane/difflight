import { REQUEST_LIMIT } from './types';

const onThread = (mutation: string) => `mutation ($id: ID!) {
  ${mutation}(input: { threadId: $id }) { clientMutationId }
}`;

const onComment = (mutation: string) => `mutation ($id: ID!, $content: ReactionContent!) {
  ${mutation}(input: { subjectId: $id, content: $content }) { clientMutationId }
}`;

/** Everything that Difflight may ask to GitHub's GraphQL API: a page only gives a name. */
export const GITHUB_QUERIES = {
  // What the other API does not tell about the threads
  readDetails: `query ($owner: String!, $name: String!, $number: Int!, $after: String) {
  viewer { login }
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      reviewThreads(first: 50, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id
          isResolved
          viewerCanResolve
          viewerCanUnresolve
          comments(first: 50) {
            nodes {
              databaseId
              id
              viewerDidAuthor
              viewerCanUpdate
              viewerCanReact
              reactionGroups {
                content
                viewerHasReacted
                reactors(first: 10) { nodes { ... on Actor { login } } }
              }
            }
          }
        }
      }
    }
  }
}`,
  readStatuses: `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    pullRequests(
      states: OPEN
      first: ${REQUEST_LIMIT}
      orderBy: { field: CREATED_AT, direction: DESC }
    ) {
      nodes {
        number
        mergeable
        reviewDecision
        latestOpinionatedReviews(first: 20) { nodes { state } }
        reviewThreads(first: 100) { nodes { isResolved } }
      }
    }
  }
}`,
  readDecision: `query ($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    viewerPermission
    pullRequest(number: $number) {
      state
      headRefOid
      viewerDidAuthor
      latestOpinionatedReviews(first: 100) {
        nodes { databaseId state viewerDidAuthor }
      }
    }
  }
}`,
  findPeople: `query ($owner: String!, $name: String!, $search: String!, $count: Int!) {
  repository(owner: $owner, name: $name) {
    mentionableUsers(first: $count, query: $search) {
      nodes { login name avatarUrl }
    }
  }
}`,
  resolve: onThread('resolveReviewThread'),
  reopen: onThread('unresolveReviewThread'),
  react: onComment('addReaction'),
  takeBack: onComment('removeReaction'),
};

export type GithubQueryName = keyof typeof GITHUB_QUERIES;
