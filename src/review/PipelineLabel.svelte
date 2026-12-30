<script lang="ts">
  import type { Change, Pipeline } from '../hosts/types';
  import Icon, { type IconName } from './Icon.svelte';

  interface Props {
    change: Change;
    read: (change: Change) => Promise<Pipeline | null>;
  }
  let { change, read }: Props = $props();

  const REFRESH_DELAY_MS = 30_000;
  const LOOKS: Record<Pipeline['state'], { icon: IconName; label: string }> = {
    passed: { icon: 'check', label: 'Passed' },
    failed: { icon: 'cross', label: 'Failed' },
    running: { icon: 'spinner', label: 'Running' },
    queued: { icon: 'hands', label: 'Pending' },
    stopped: { icon: 'stop', label: 'Stopped' },
  };

  let pipeline = $state.raw<Pipeline | null>(null);

  const look = $derived(pipeline && LOOKS[pipeline.state]);
  const isMoving = (one: Pipeline | null) => one?.state === 'running' || one?.state === 'queued';

  // Follows it until its end, and again when the user comes back from its page
  $effect(() => {
    const shown = change;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let isLeft = false;
    pipeline = null;

    async function refresh() {
      clearTimeout(timer);
      const latest = await read(shown).catch(() => null);
      if (isLeft) {
        return;
      }
      pipeline = latest;
      // Without an account, the sites only give a few answers per hour
      if (isMoving(latest) && shown.canComment) {
        timer = setTimeout(refresh, REFRESH_DELAY_MS);
      }
    }
    const refreshOnReturn = () => !document.hidden && shown.canComment && refresh();

    refresh();
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      isLeft = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
  });
</script>

{#if pipeline && look}
  <a
    class={['pipeline', pipeline.state]}
    href={pipeline.url}
    title="{pipeline.details}. Open it"
    target="_blank"
    rel="noreferrer"
  >
    <span class="light"><Icon name={look.icon} /></span>
    {look.label}
  </a>
{/if}
