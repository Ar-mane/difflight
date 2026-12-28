<script lang="ts">
  import type { Suggestion } from '../hosts/types';
  import ConfirmedButton from './ConfirmedButton.svelte';
  import { applyPlaceOf, type Review } from './review.svelte';

  let { review, suggestion }: { review: Review; suggestion: Suggestion } = $props();

  const { conversation } = $derived(review);
  const place = $derived(applyPlaceOf(suggestion));

  const toLines = (text: string) => text.replace(/\n$/, '').split('\n');
</script>

<div class="content proposal">
  <pre class="suggestion">{#each toLines(suggestion.removed) as line, index (index)}<span
        class="removed">{line}</span
      >{/each}{#if suggestion.added}{#each toLines(suggestion.added) as line, index (index)}<span
          class="added">{line}</span
        >{/each}{/if}</pre>
  {#if suggestion.isApplied}
    <p class="applied">✓ Applied.</p>
  {:else if suggestion.canApply}
    <div class="actions">
      <span class="error" role="alert">{conversation.errorAt(place)}</span>
      <ConfirmedButton
        label="Apply"
        confirmLabel="Commit it?"
        className="good"
        title="Add a commit with this suggestion"
        disabled={conversation.isBusy(place)}
        onConfirm={() => review.applySuggestion(suggestion)}
      />
    </div>
  {/if}
</div>
