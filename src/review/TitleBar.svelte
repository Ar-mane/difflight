<script lang="ts">
  import { NUMBER_LIMITS } from '../lib/settings';
  import BranchLabel from './BranchLabel.svelte';
  import Face from './Face.svelte';
  import DecisionButtons from './DecisionButtons.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import PipelineLabel from './PipelineLabel.svelte';
  import QuitIcon from './QuitIcon.svelte';
  import type { Layout, Review } from './review.svelte';
  import { changeZoom, resetZoom } from './zoom';

  let { review, onLeave }: { review: Review; onLeave: () => void } = $props();

  const LAYOUTS: { layout: Layout & IconName; label: string }[] = [
    { layout: 'unified', label: 'Unified' },
    { layout: 'split', label: 'Split' },
  ];

  const change = $derived(review.change);
  const title = $derived(
    change?.title ?? (review.isLoading ? 'Loading…' : 'Choose what to review'),
  );
  const isReady = $derived(review.files.every((file) => file.isReviewed));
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
  <button
    class="leave"
    title="Leave Difflight, back to the page"
    aria-label="Exit"
    onclick={onLeave}
  >
    <QuitIcon />
  </button>
  <div class="request">
    <h1>
      <button
        class="switch"
        title="Choose another one to review"
        aria-haspopup="dialog"
        aria-expanded={review.picker.isOpen}
        onclick={review.picker.toggle}
      >
        {#if change?.author}
          <Face person={change.author} />
        {/if}
        <span class="what">
          <strong {title}>{title}</strong>
          {#if change}
            <span class="opened">
              <b>{change.reference}</b>
              {#if change.author}
                by <span class="asker">{change.author.name}</span>
              {/if}
            </span>
          {/if}
        </span>
        <Icon name="choose" />
      </button>
    </h1>
    <!-- Beside the title, on two lines: a long branch never pushes the buttons -->
    {#if change}
      <div class="about">
        {#if change.branches}
          <span class="branches">
            <BranchLabel branch={change.branches.source} />
            <span aria-label="into">→</span>
            <BranchLabel branch={change.branches.target} />
          </span>
        {/if}
        <span class="states">
          {#if review.source.readPipeline}
            <PipelineLabel {change} read={review.source.readPipeline} />
          {/if}
          {#if !change.canComment}
            <span class="read-only" title={change.commentHint}>Read only</span>
          {/if}
        </span>
      </div>
    {/if}
  </div>
  <div class="group" role="group" aria-label="Layout of the diff">
    {#each LAYOUTS as { layout, label } (layout)}
      <button
        title={label}
        aria-label={label}
        aria-pressed={review.layout === layout}
        onclick={() => review.setLayout(layout)}
      >
        <Icon name={layout} />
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
  {#if change && review.source.decision}
    <DecisionButtons {change} {isReady} decision={review.source.decision} />
  {/if}
</header>
