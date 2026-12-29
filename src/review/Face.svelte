<script lang="ts">
  let { person }: { person: { name: string; picture: string } } = $props();
</script>

{#if person.picture}
  <img class="avatar" src={person.picture} alt="" />
{:else}
  <span class="avatar" aria-hidden="true">{person.name[0]}</span>
{/if}
