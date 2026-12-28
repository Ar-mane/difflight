<script lang="ts">
  import type { Comment } from '../hosts/types';
  import { reactPlaceOf } from './conversation.svelte';
  import type { Review } from './review.svelte';
  import { REACTIONS } from './writing-tools';

  let { review, comment }: { review: Review; comment: Comment } = $props();

  const isSending = (name: string) => review.conversation.isBusy(reactPlaceOf(comment, name));
</script>

<span class="picker" role="group" aria-label="React">
  {#each REACTIONS as { name, emoji, meaning } (name)}
    <button
      title={meaning}
      disabled={isSending(name)}
      onclick={() => review.toggleReaction(comment, { name, emoji })}
    >
      {emoji}
    </button>
  {/each}
</span>
