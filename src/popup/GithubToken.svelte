<script lang="ts">
  import { readGithubToken, removeGithubToken, saveGithubToken } from '../lib/github-token';
  import type { PopupState } from './popup-state.svelte';

  let { popup }: { popup: PopupState } = $props();

  let typedToken = $state('');
  // The token itself is never shown again
  let hasToken = $state(false);

  readGithubToken().then((token) => (hasToken = token !== ''));

  async function save(event: SubmitEvent) {
    event.preventDefault();
    await saveGithubToken(typedToken.trim());
    typedToken = '';
    hasToken = true;
    popup.showStatus('Token saved in this browser. Reload GitHub to use it.');
  }

  async function remove() {
    await removeGithubToken();
    hasToken = false;
    popup.showStatus('Token removed.');
  }
</script>

<h2>GitHub token</h2>
<form onsubmit={save}>
  <input
    type="password"
    aria-label="GitHub token"
    placeholder={hasToken ? 'Saved in this browser' : 'Paste a token'}
    autocomplete="off"
    spellcheck="false"
    required
    bind:value={typedToken}
  />
  <button>Save</button>
  {#if hasToken}
    <button type="button" onclick={remove}>Remove</button>
  {/if}
</form>
<p>
  For private repositories.
  <a href="https://github.com/settings/personal-access-tokens/new" target="_blank">Create one</a>
  that only reads contents and pull requests. It stays in this browser.
</p>
