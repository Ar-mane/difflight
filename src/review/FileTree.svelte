<script lang="ts">
  import FileRow from './FileRow.svelte';
  import FolderRow from './FolderRow.svelte';
  import { isFolder, type TreeNode } from './review-tree';
  import type { Review } from './review.svelte';

  interface Props {
    review: Review;
    nodes: TreeNode[];
    /** How many folders it is in. */
    depth?: number;
  }
  let { review, nodes, depth = 0 }: Props = $props();
</script>

<ul style:--depth={depth}>
  {#each nodes as node (node.path)}
    <li>
      {#if isFolder(node)}
        <FolderRow {review} folder={node} {depth} />
      {:else}
        <FileRow {review} file={node} />
      {/if}
    </li>
  {/each}
</ul>
