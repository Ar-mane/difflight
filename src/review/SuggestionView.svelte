<script lang="ts">
  import type { Suggestion } from '../hosts/types';
  import ConfirmedButton from './ConfirmedButton.svelte';
  import type { Review } from './review.svelte';

  let { review, suggestion }: { review: Review; suggestion: Suggestion } = $props();

  let error = $state('');
  let isSending = $state(false);
  let isDiffOutdated = $state(false);

  const toLines = (text: string) => text.replace(/\n$/, '').split('\n');

  async function apply() {
    isSending = true;
    error = '';
    try {
      await review.applySuggestion(suggestion);
      isDiffOutdated = true;
    } catch (reason) {
      error = (reason as Error).message;
    }
    isSending = false;
  }
</script>

<div class="content proposal">
  <pre class="suggestion">{#each toLines(suggestion.removed) as line, index (index)}<span
        class="removed">{line}</span
      >{/each}{#if suggestion.added}{#each toLines(suggestion.added) as line, index (index)}<span
          class="added">{line}</span
        >{/each}{/if}</pre>
  {#if suggestion.isApplied}
    <p class="applied">
      ✓ Applied.{isDiffOutdated ? ' Reload the page to see the new commit.' : ''}
    </p>
  {:else if suggestion.canApply}
    <div class="actions">
      <span class="error" role="alert">{error}</span>
      <ConfirmedButton
        label="Apply"
        confirmLabel="Commit it?"
        className="good"
        title="Add a commit with this suggestion"
        disabled={isSending}
        onConfirm={apply}
      />
    </div>
  {/if}
</div>
