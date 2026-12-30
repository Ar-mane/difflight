import type { ChangeAddress } from '../lib/change-address';
import { queryGitlab, readMergeRequest, type InMergeRequest } from './gitlab-api';
import type { Pipeline } from './types';

type PipelineData = InMergeRequest<{
  headPipeline: { status: string; path: string; detailedStatus: { label: string } } | null;
}>;

const PIPELINE_QUERY = `query ($project: ID!, $iid: String!) {
  project(fullPath: $project) {
    mergeRequest(iid: $iid) {
      headPipeline { status path detailedStatus { label } }
    }
  }
}`;

// Every other one is still waiting for something
const STATES: Record<string, Pipeline['state']> = {
  SUCCESS: 'passed',
  FAILED: 'failed',
  RUNNING: 'running',
  CANCELING: 'stopped',
  CANCELED: 'stopped',
  SKIPPED: 'stopped',
};

export async function readGitlabPipeline({ origin, project, id }: ChangeAddress) {
  const variables = { project, iid: id };
  const data = await queryGitlab<PipelineData>(origin, PIPELINE_QUERY, variables);
  const { headPipeline } = readMergeRequest(data);
  return (
    headPipeline && {
      state: STATES[headPipeline.status] ?? 'queued',
      details: `Pipeline ${headPipeline.detailedStatus.label}`,
      url: new URL(headPipeline.path, origin).href,
    }
  );
}
