<script lang="ts">
  let { file }: { file: { added: number; removed: number } } = $props();
</script>

<!-- A zero says nothing: without it, a file that only adds or only removes is seen at once -->
<span class="line-counts">
  {#if file.added > 0}<span class="added">+{file.added}</span>{/if}
  {#if file.added > 0 && file.removed > 0}<span class="slash">/</span>{/if}
  {#if file.removed > 0}<span class="removed">−{file.removed}</span>{/if}
</span>
