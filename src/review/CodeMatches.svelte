<script lang="ts">
  import { MAX_CODE_MATCHES } from './find-code';
  import type { Review } from './review.svelte';

  let { review }: { review: Review } = $props();

  const matches = $derived(review.codeMatches);
  const count = $derived(
    matches.length === MAX_CODE_MATCHES ? `first ${MAX_CODE_MATCHES}` : matches.length,
  );
</script>

{#if matches.length > 0}
  <h3 class="matches-title">In the changed code · {count}</h3>
  <ul class="matches">
    {#each matches as { file, line }, index (index)}
      <li>
        <button title={file.path} onclick={() => review.goToLine(file, line)}>
          <span>{file.name}:{line.newLine ?? line.oldLine}</span>
          <code class={line.kind}>{line.text.trim()}</code>
        </button>
      </li>
    {/each}
  </ul>
{/if}
