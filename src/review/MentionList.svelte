<script lang="ts">
  import type { MentionSearch } from './mentions.svelte';

  let { search, id }: { search: MentionSearch; id: string } = $props();
</script>

{#if search.people.length > 0}
  <div class="people" role="listbox" aria-label="People to mention" {id}>
    {#each search.people as person, index (person.username)}
      <!-- The text field keeps the focus, and gives the keys to this list -->
      <button
        id="{id}-{index}"
        role="option"
        tabindex="-1"
        aria-selected={index === search.current}
        onpointerdown={(event) => event.preventDefault()}
        onclick={() => search.choose(person)}
      >
        {#if person.picture}
          <img src={person.picture} alt="" />
        {/if}
        <strong>{person.name}</strong>
        <span>@{person.username}</span>
      </button>
    {/each}
  </div>
{/if}
