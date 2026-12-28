<script lang="ts">
  import type { Comment } from '../hosts/types';
  import { reactPlaceOf } from './conversation.svelte';
  import type { Review } from './review.svelte';

  let { review, comment }: { review: Review; comment: Comment } = $props();

  const isSending = (name: string) => review.conversation.isBusy(reactPlaceOf(comment, name));
</script>

<div class="content reactions">
  {#each comment.reactions as { name, emoji, people, isMine } (name)}
    <button
      title={people.join(', ')}
      aria-pressed={isMine}
      disabled={isSending(name) || !comment.canReact}
      onclick={() => review.toggleReaction(comment, { name, emoji })}
    >
      {emoji}
      {people.length}
    </button>
  {/each}
</div>
