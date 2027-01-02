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

  let panel = $state<HTMLElement>();
  let field = $state<HTMLInputElement>();
  $effect(() => field?.focus({ preventScroll: true }));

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

<!-- A click anywhere else closes it, and does nothing more -->
<button class="behind-panel" aria-label="Close the list" tabindex="-1" onclick={picker.close}
></button>
<!-- A menu under the title -->
<div
  class="request-panel"
  role="dialog"
  aria-label="Choose what to review"
  tabindex="-1"
  onkeydown={handleKey}
  bind:this={panel}
>
  <div class="find">
    <div class="search-field">
      <Icon name="search" />
      <input
        type="text"
        placeholder="Title, person, number"
        aria-label="Search"
        bind:value={picker.text}
        bind:this={field}
      />
    </div>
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
</div>
