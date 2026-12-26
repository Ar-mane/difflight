<svelte:options css="injected" />

<script lang="ts">
  import type { ReviewOptions } from './global';

  let { address, onLeave }: ReviewOptions = $props();
</script>

<main>
  <button onclick={onLeave}>Leave review</button>
  <h1>{address.project} {address.id}</h1>
</main>

<style>
  main {
    position: fixed;
    inset: 0;
    z-index: 2147483647;
    padding: 12px;
    color-scheme: light dark;
    background: light-dark(#ffffff, #1e1f22);
    color: light-dark(#1f2328, #d7dae0);
    font: 13px/1.5 system-ui;
  }
</style>
