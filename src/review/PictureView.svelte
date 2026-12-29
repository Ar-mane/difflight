<script lang="ts">
  let { address, name }: { address: string; name: string } = $props();

  let size = $state('');
  let hasFailed = $state(false);

  function readSize({ currentTarget }: Event) {
    const { naturalWidth, naturalHeight } = currentTarget as HTMLImageElement;
    size = naturalWidth ? `${naturalWidth} × ${naturalHeight}` : '';
  }
</script>

{#if hasFailed}
  <p class="note">This picture cannot be shown.</p>
{:else}
  <img src={address} alt={name} onload={readSize} onerror={() => (hasFailed = true)} />
  <span class="size">{size}</span>
{/if}
