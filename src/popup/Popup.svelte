<script lang="ts">
  import ColorTab from './ColorTab.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import CurrentSite from './CurrentSite.svelte';
  import OptionTab from './OptionTab.svelte';
  import { PopupState, type View } from './popup-state.svelte';
  import Preview from './Preview.svelte';
  import ProfileTab from './ProfileTab.svelte';
  import SiteTab from './SiteTab.svelte';
  import Switch from './Switch.svelte';

  const popup = new PopupState();
  popup.refresh();

  const VIEWS: { view: View; label: string }[] = [
    { view: 'colors', label: 'Colours' },
    { view: 'options', label: 'Options' },
    { view: 'profiles', label: 'Profiles' },
    { view: 'sites', label: 'Sites' },
  ];
</script>

<!-- The pop-up closes as soon as the user clicks elsewhere -->
<svelte:window onpagehide={popup.savePendingSettings} />

<aside class="stage">
  <header class="brand">
    <img src="/icons/icon.svg" alt="" width="20" height="20" />
    <h1>Difflight</h1>
    <label class="power">
      <span>Colour diffs</span>
      <Switch {popup} name="enabled" />
    </label>
  </header>
  <CurrentSite {popup} />
  <Preview {popup} />
  <p class="hint">Click a colour in the preview to change it.</p>
</aside>

<main>
  <div class="tabs" role="radiogroup" aria-label="Settings">
    {#each VIEWS as { view, label } (view)}
      <label>
        <input type="radio" name="view" value={view} bind:group={popup.view} />{label}
      </label>
    {/each}
  </div>
  <!-- Hidden rather than removed, to keep what the user typed there -->
  <section class="view" hidden={popup.view !== 'colors'} aria-label="Colours">
    <ColorTab {popup} />
  </section>
  <section class="view options" hidden={popup.view !== 'options'} aria-label="Options">
    <OptionTab {popup} />
  </section>
  <section class="view profiles" hidden={popup.view !== 'profiles'} aria-label="Profiles">
    <ProfileTab {popup} />
  </section>
  <section class="view" hidden={popup.view !== 'sites'} aria-label="Sites">
    <SiteTab {popup} />
  </section>
  <p class={['status', { error: popup.status.isError }]} role="status">{popup.status.text}</p>
</main>

<ConfirmDialog {popup} />
