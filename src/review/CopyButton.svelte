<script lang="ts">
  import Icon from './Icon.svelte';

  let { text, label }: { text: string; label: string } = $props();

  const SHOWN_MS = 1500;

  let isCopied = $state(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    isCopied = true;
    setTimeout(() => (isCopied = false), SHOWN_MS);
  }
</script>

<button
  class={['copy', { 'is-copied': isCopied }]}
  title={isCopied ? 'Copied' : label}
  aria-label={isCopied ? 'Copied' : label}
  onclick={copy}
>
  <Icon name={isCopied ? 'check' : 'copy'} />
</button>
