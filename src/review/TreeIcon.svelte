<script lang="ts">
  import type { IconRequest } from '../lib/find-icon';
  import { findIconSource } from './tree-icon';

  let { kind, name, isOpen = false }: Omit<IconRequest, 'isDark'> = $props();

  const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const source = $derived(findIconSource({ kind, name, isOpen, isDark }));
</script>

<!-- An image rather than inline SVG, because the drawings reuse the same ids -->
{#await source}
  <span class="icon"></span>
{:then src}
  <img class="icon" alt="" {src} />
{/await}
