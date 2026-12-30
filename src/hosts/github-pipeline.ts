import type { ChangeAddress } from '../lib/change-address';
import { askGithub } from './ask-github';
import type { Change, Pipeline } from './types';

interface WorkflowRun {
  workflow_id: number;
  name: string;
  status: string;
  /** Missing until it ends. */
  conclusion: string | null;
  html_url: string;
}

// Every other one is still waiting for something
const STATES: Record<string, Pipeline['state']> = {
  in_progress: 'running',
  success: 'passed',
  neutral: 'passed',
  failure: 'failed',
  timed_out: 'failed',
  startup_failure: 'failed',
  cancelled: 'stopped',
  skipped: 'stopped',
  stale: 'stopped',
};
const MOST_URGENT_FIRST: Pipeline['state'][] = ['failed', 'running', 'queued', 'passed', 'stopped'];

function readRun({ name, status, conclusion, html_url: url }: WorkflowRun): Pipeline {
  const result = conclusion ?? status;
  return {
    state: STATES[result] ?? 'queued',
    details: `${name}: ${result.replaceAll('_', ' ')}`,
    url,
  };
}

/** GitHub runs several workflows for one commit: this is the one that needs a look first. */
export async function readGithubPipeline({ project }: ChangeAddress, { headSha }: Change) {
  const path = `repos/${project}/actions/runs?head_sha=${headSha}&per_page=100`;
  const { answer } = await askGithub({ path });
  const { workflow_runs: runs } = answer as { workflow_runs: WorkflowRun[] };
  // The most recent run comes first
  const latestRuns = [...Map.groupBy(runs, (run) => run.workflow_id).values()].flatMap(([run]) =>
    run ? [readRun(run)] : [],
  );
  return (
    MOST_URGENT_FIRST.flatMap((state) => latestRuns.filter((run) => run.state === state))[0] ?? null
  );
}
