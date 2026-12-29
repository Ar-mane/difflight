<script lang="ts">
  import { REQUEST_LIMIT, type OpenRequest } from '../hosts/types';
  import Icon from './Icon.svelte';
  import type { RequestPicker } from './request-picker.svelte';
  import RequestRow from './RequestRow.svelte';

  interface Props {
    picker: RequestPicker;
    /** What is on screen now. */
    current: string | undefined;
    onChoose: (request: OpenRequest) => void;
  }
  let { picker, current, onChoose }: Props = $props();

  // Dragged this far to the left, the panel closes
  const CLOSING_DISTANCE = 100;
  let panel = $state<HTMLElement>();
  let field = $state<HTMLInputElement>();
  let dragStart = $state<number | null>(null);
  let dragged = $state(0);

  $effect(() => {
    if (picker.isOpen) {
      field?.focus({ preventScroll: true });
    }
  });

  function startDrag(event: PointerEvent) {
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    dragStart = event.clientX;
  }

  function drag({ clientX }: PointerEvent) {
    if (dragStart !== null) {
      dragged = Math.min(clientX - dragStart, 0);
    }
  }

  function endDrag() {
    if (dragged < -CLOSING_DISTANCE) {
      picker.close();
    }
    dragStart = null;
    dragged = 0;
  }

  function choose(event: MouseEvent, request: OpenRequest) {
    // These open another tab or window
    if (event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    event.preventDefault();
    if (request.reference === current) {
      picker.close();
    } else {
      onChoose(request);
    }
  }

  function moveFocus(event: KeyboardEvent, step: number) {
    event.preventDefault();
    const stops = [field, ...(panel?.querySelectorAll('a') ?? [])];
    const { activeElement } = panel?.getRootNode() as ShadowRoot;
    const index = stops.findIndex((stop) => stop === activeElement);
    stops[Math.max(index + step, 0)]?.focus();
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      picker.close();
    } else if (event.key === 'ArrowDown') {
      moveFocus(event, 1);
    } else if (event.key === 'ArrowUp') {
      moveFocus(event, -1);
    } else if (event.key === 'Enter' && event.target === field) {
      panel?.querySelector('a')?.click();
    }
  }
</script>

<button
  class={['behind-panel', { 'is-open': picker.isOpen }]}
  aria-label="Close the list"
  tabindex="-1"
  inert={!picker.isOpen}
  onclick={picker.close}
></button>
<div
  class={['request-panel', { 'is-open': picker.isOpen, 'is-dragged': dragStart !== null }]}
  style:--dragged="{dragged}px"
  role="dialog"
  aria-label="Choose what to review"
  tabindex="-1"
  inert={!picker.isOpen}
  onkeydown={handleKey}
  bind:this={panel}
>
  <div class="search">
    <input
      type="text"
      placeholder="Number, title or person"
      aria-label="Search"
      bind:value={picker.text}
      bind:this={field}
    />
    <button class="close" title="Close. Shortcut: Escape" aria-label="Close" onclick={picker.close}>
      <Icon name="cross" />
    </button>
  </div>
  <div class="filters">
    <div class="group" role="group" aria-label="Which ones">
      <button aria-pressed={!picker.isOnlyMine} onclick={() => picker.showOnlyMine(false)}>
        All <span class="count">{picker.requests?.length}</span>
      </button>
      <button aria-pressed={picker.isOnlyMine} onclick={() => picker.showOnlyMine(true)}>
        Mine <span class="count">{picker.requests && picker.mineCount}</span>
      </button>
    </div>
    <div class="person">
      <select
        aria-label="Person"
        bind:value={() => picker.username, (username) => picker.showPerson(username)}
      >
        <option value="">Everyone</option>
        {#each picker.people as { username, name } (username)}
          <option value={username}>{name}</option>
        {/each}
      </select>
      <Icon name="chevron" />
    </div>
  </div>
  <div class="requests">
    {#if picker.error}
      <p class="empty error" role="alert">{picker.error}</p>
    {:else if !picker.requests}
      <div class="waiting" role="status" aria-label="Loading the list"></div>
    {:else if picker.requests.length === 0}
      <p class="empty">Nothing is open in this project.</p>
    {:else if picker.shown.length === 0}
      <p class="empty">Nothing here. Try another word or filter.</p>
    {/if}
    {#each picker.shown as request (request.reference)}
      <RequestRow
        {request}
        status={picker.statuses?.get(request.reference)}
        isCurrent={request.reference === current}
        onChoose={(event) => choose(event, request)}
      />
    {/each}
    {#if picker.requests?.length === REQUEST_LIMIT}
      <p class="empty">Only the {REQUEST_LIMIT} newest are here.</p>
    {/if}
  </div>
  <div
    class="grip"
    title="Drag to the left to close"
    role="presentation"
    onpointerdown={startDrag}
    onpointermove={drag}
    onlostpointercapture={endDrag}
  ></div>
</div>
