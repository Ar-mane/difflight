<script lang="ts">
  import logo from '../../public/icons/icon-small.svg?inline';
  import { NUMBER_LIMITS } from '../lib/settings';
  import BranchLabel from './BranchLabel.svelte';
  import DecisionButtons from './DecisionButtons.svelte';
  import Icon from './Icon.svelte';
  import PipelineLabel from './PipelineLabel.svelte';
  import type { Layout, Review } from './review.svelte';
  import { changeZoom, resetZoom } from './zoom';

  let { review, onLeave }: { review: Review; onLeave: () => void } = $props();

  const LAYOUTS: { layout: Layout; label: string }[] = [
    { layout: 'unified', label: 'Unified' },
    { layout: 'split', label: 'Split' },
  ];

  const change = $derived(review.change);
  const title = $derived(
    change?.title ?? (review.isLoading ? 'Loading…' : 'Choose what to review'),
  );
  const zoom = $derived(review.settings.zoom);

  function toggleFullScreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
  }
</script>

<header class="bar">
  <h1>
    <button
      class="switch"
      title="Review another one"
      aria-expanded={review.picker.isOpen}
      onclick={review.picker.toggle}
    >
      <b>{change?.reference}</b>
      <strong {title}>{title}</strong>
      <Icon name="chevron" />
    </button>
    {#if change?.branches}
      <span class="branches">
        <BranchLabel branch={change.branches.source} />
        <span aria-label="into">→</span>
        <BranchLabel branch={change.branches.target} />
      </span>
    {/if}
    {#if change && review.source.readPipeline}
      <PipelineLabel {change} read={review.source.readPipeline} />
    {/if}
  </h1>
  <div class="group" role="group" aria-label="Layout of the diff">
    {#each LAYOUTS as { layout, label } (layout)}
      <button aria-pressed={review.layout === layout} onclick={() => review.setLayout(layout)}>
        {label}
      </button>
    {/each}
  </div>
  <div class="zoom" role="group" aria-label="Code size">
    <button
      title="Smaller code"
      aria-label="Smaller code"
      disabled={zoom <= NUMBER_LIMITS.zoom.min}
      onclick={() => changeZoom(-1)}
    >
      −
    </button>
    <button class="size" title="Back to the normal size" onclick={resetZoom}>{zoom}%</button>
    <button
      title="Larger code"
      aria-label="Larger code"
      disabled={zoom >= NUMBER_LIMITS.zoom.max}
      onclick={() => changeZoom(1)}
    >
      +
    </button>
  </div>
  <button
    class="full-screen"
    title="Full screen"
    aria-label="Full screen"
    onclick={toggleFullScreen}
  >
    <Icon name="expand" />
  </button>
  {#if change && !change.canComment}
    <span class="read-only" title={change.commentHint}>Read only</span>
  {/if}
  {#if change && review.source.decision}
    <DecisionButtons {change} decision={review.source.decision} />
  {/if}
  <button class="leave" title="Leave Difflight, back to the page" onclick={onLeave}>
    <img src={logo} alt="" />
    Exit
    <Icon name="exit" />
  </button>
</header>
