<script lang="ts">
  import type { Thread } from '../hosts/types';
  import Face from './Face.svelte';
  import type { ReviewFile } from './review-tree';
  import type { Review } from './review.svelte';

  let { review }: { review: Review } = $props();

  const MAX_TEXT_LENGTH = 80;

  const isCurrent = ({ path }: ReviewFile) => path === review.currentPath;
  const keepInView = (file: ReviewFile) => (group: Element) => {
    if (isCurrent(file)) {
      group.scrollIntoView({ block: 'nearest' });
    }
  };

  function describe({ name }: ReviewFile, { line, isOutdated, isResolved, comments }: Thread) {
    const [first] = comments;
    const place = line && !isOutdated ? `${name}, line ${line}` : name;
    const text = first?.text.slice(0, MAX_TEXT_LENGTH) ?? '';
    return `${place}${isResolved ? ' ✓' : ''}\n${first?.author.name}: ${text}`;
  }
</script>

{#if review.discussedFiles.length > 0}
  <nav class="rail" aria-label="Comments">
    {#each review.discussedFiles as file (file.path)}
      <ul class={{ current: isCurrent(file) }} {@attach keepInView(file)}>
        {#each file.threads as thread (thread.id)}
          <li>
            <button
              class={{ resolved: thread.isResolved }}
              title={describe(file, thread)}
              aria-label={describe(file, thread)}
              aria-current={thread.id === review.currentThreadId}
              onclick={() => review.openThread(file, thread)}
            >
              <Face person={thread.comments[0]?.author ?? { name: '?', picture: '' }} />
            </button>
          </li>
        {/each}
      </ul>
    {/each}
  </nav>
{/if}
