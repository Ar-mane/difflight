<script lang="ts">
  import type { RequestStatus } from '../hosts/types';
  import Icon, { type IconName } from './Icon.svelte';

  let { status }: { status: RequestStatus } = $props();

  const DECISIONS: Record<RequestStatus['decision'], { icon: IconName; label: string }> = {
    approved: { icon: 'check', label: 'Approved' },
    changes: { icon: 'cross', label: 'Changes requested' },
    pending: { icon: 'clock', label: 'Not approved' },
  };
  const decision = $derived(DECISIONS[status.decision]);
</script>

<!-- Signs, always in this order from the right. Their words are for the mouse and screen readers -->
<span class="statuses">
  {#if status.hasConflicts}
    <span class="status-label changes" title="It cannot be merged as it is">Conflicts</span>
  {/if}
  {#if status.openThreadCount > 0}
    <span class="status-label open-threads" title="Threads to resolve">
      <Icon name="comment" />{status.openThreadCount} <span class="unseen">to resolve</span>
    </span>
  {:else if status.threadCount > 0}
    <span class="status-label" title="Every thread is resolved">
      <Icon name="comment" />{status.threadCount} <span class="unseen">resolved</span>
    </span>
  {/if}
  <span class={['status-label', status.decision]} title={decision.label}>
    <Icon name={decision.icon} /><span class="unseen">{decision.label}</span>
  </span>
</span>
