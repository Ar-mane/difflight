<script lang="ts">
  import { findNameChanges, findSharedFolder } from './changed-words';
  import { markSegments } from './syntax';

  let { file }: { file: { path: string; oldPath: string; folder: string; name: string } } =
    $props();

  const sharedFolder = $derived(findSharedFolder(file.oldPath, file.path));
  const names = $derived.by(() => {
    const oldName = file.oldPath.slice(sharedFolder.length);
    const name = file.path.slice(sharedFolder.length);
    const changes = findNameChanges(oldName, name);
    return {
      removed: markSegments([{ text: oldName, className: '' }], changes.removed),
      added: markSegments([{ text: name, className: '' }], changes.added),
    };
  });
</script>

{#snippet marked(kind: 'removed' | 'added')}
  <span class={['name', kind]}>
    {#each names[kind] as { text, isChanged }, index (index)}{#if isChanged}<mark>
          {text}
        </mark>{:else}{text}{/if}{/each}
  </span>
{/snippet}

{#if file.oldPath === file.path}
  <h2 title={file.path}><span class="folder">{file.folder}</span><b>{file.name}</b></h2>
{:else}
  <!-- The folders that did not change are only written once -->
  <h2 class="renamed" title={`${file.oldPath} → ${file.path}`}>
    <span class="folder">{sharedFolder}</span>
    {@render marked('removed')}
    <span class="arrow" role="img" aria-label="renamed to">→</span>
    {@render marked('added')}
  </h2>
{/if}
