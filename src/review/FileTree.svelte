<script lang="ts">
  import FileRow from './FileRow.svelte';
  import FolderRow from './FolderRow.svelte';
  import { isFolder, type TreeNode } from './review-tree';
  import type { Review } from './review.svelte';

  let { review, nodes }: { review: Review; nodes: TreeNode[] } = $props();
</script>

<ul>
  {#each nodes as node (node.path)}
    <li>
      {#if isFolder(node)}
        <FolderRow {review} folder={node} />
      {:else}
        <FileRow {review} file={node} />
      {/if}
    </li>
  {/each}
</ul>
