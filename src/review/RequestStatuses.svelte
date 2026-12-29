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

<span class="statuses">
  <span class={['status-label', status.decision]}>
    <Icon name={decision.icon} />{decision.label}
  </span>
  {#if status.openThreadCount > 0}
    <span class="status-label open-threads" title="Threads that are not resolved">
      <Icon name="comment" />{status.openThreadCount} to resolve
    </span>
  {:else if status.threadCount > 0}
    <span class="status-label" title="Every thread is resolved">
      <Icon name="comment" />{status.threadCount} resolved
    </span>
  {/if}
  {#if status.hasConflicts}
    <span class="status-label changes" title="It cannot be merged as it is">Conflicts</span>
  {/if}
</span>
