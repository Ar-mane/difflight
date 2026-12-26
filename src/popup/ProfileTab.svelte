<script lang="ts">
  import { browser } from 'wxt/browser';
  import { profileKey, type Settings } from '../lib/settings';
  import { MAX_NAME_LENGTH, parseProfile } from './parse-profile';
  import type { PopupState } from './popup-state.svelte';

  let { popup }: { popup: PopupState } = $props();

  let newName = $state('');
  let receivedCode = $state('');

  const names = $derived(Object.keys(popup.profiles));

  async function useProfile(name: string) {
    await popup.savePendingSettings();
    await popup.save({ active: name });
    await popup.refresh();
  }

  async function deleteProfile(name: string) {
    if (!(await popup.askConfirmation(`Delete the profile “${name}”?`, 'Delete'))) {
      return;
    }
    await popup.savePendingSettings();
    if (await popup.tryToWrite(() => browser.storage.sync.remove(profileKey(name)))) {
      popup.showStatus(`Profile “${name}” deleted.`);
      await popup.refresh();
    }
  }

  async function saveProfile(name: string, settings: Settings): Promise<boolean> {
    const question = `The profile “${name}” already exists. Replace it?`;
    if (names.includes(name) && !(await popup.askConfirmation(question, 'Replace'))) {
      return false;
    }
    await popup.savePendingSettings();
    const isSaved = await popup.save({
      // The first profile only exists in memory until something is saved
      [profileKey(popup.activeProfile)]: popup.settings,
      [profileKey(name)]: settings,
      active: name,
    });
    if (isSaved) {
      popup.showStatus(`Profile “${name}” saved.`);
      await popup.refresh();
    }
    return isSaved;
  }

  async function saveCopy(event: SubmitEvent) {
    event.preventDefault();
    const name = newName.trim();
    if (name && (await saveProfile(name, popup.settings))) {
      newName = '';
    }
  }

  async function copyProfile() {
    const { activeProfile: name, settings } = popup;
    await navigator.clipboard.writeText(JSON.stringify({ name, settings }, null, 2));
    popup.showStatus(`Profile “${name}” copied.`);
  }

  async function importProfile(event: SubmitEvent) {
    event.preventDefault();
    try {
      const { name, settings } = parseProfile(receivedCode);
      if (await saveProfile(name, settings)) {
        receivedCode = '';
      }
    } catch {
      popup.showStatus('This text is not a Difflight profile.', true);
    }
  }
</script>

<h2>Current profile</h2>
<ul>
  {#each names as name (name)}
    <li>
      <label>
        <input
          type="radio"
          name="profile"
          value={name}
          checked={name === popup.activeProfile}
          onchange={() => useProfile(name)}
        />{name}
      </label>
      {#if names.length > 1}
        <button
          type="button"
          class="quiet"
          aria-label="Delete {name}"
          onclick={() => deleteProfile(name)}
        >
          Delete
        </button>
      {/if}
    </li>
  {/each}
</ul>
<form onsubmit={saveCopy}>
  <input
    type="text"
    aria-label="Name of the new profile"
    placeholder="Name of the new profile"
    maxlength={MAX_NAME_LENGTH}
    autocomplete="off"
    required
    bind:value={newName}
  />
  <button>Save a copy</button>
</form>
<h2>Share with your team</h2>
<p>Copy the current profile and send it. The other person pastes it here.</p>
<button type="button" onclick={copyProfile}>Copy the profile</button>
<form onsubmit={importProfile}>
  <textarea
    rows="3"
    aria-label="Received profile"
    placeholder="Paste a profile you received"
    spellcheck="false"
    required
    bind:value={receivedCode}></textarea>
  <button>Import</button>
</form>
