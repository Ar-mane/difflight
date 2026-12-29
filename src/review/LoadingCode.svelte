<script lang="ts">
  const LINE_WIDTHS = [32, 48, 61, 40, 0, 27, 55, 72, 44, 0, 36, 58, 30];
</script>

<div class="loading-code" role="status" aria-label="Loading the changes…">
  {#each LINE_WIDTHS as width, index (index)}
    <span style:width="{width}%"></span>
  {/each}
</div>
