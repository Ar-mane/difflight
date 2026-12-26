<script lang="ts">
  import type { PopupState } from './popup-state.svelte';

  let { popup }: { popup: PopupState } = $props();

  let dialog: HTMLDialogElement;

  $effect(() => {
    if (popup.question) {
      dialog.returnValue = '';
      dialog.showModal();
    }
  });

  function answer() {
    popup.question?.answer(dialog.returnValue === 'confirm');
    popup.question = null;
  }
</script>

<dialog bind:this={dialog} aria-labelledby="question" onclose={answer}>
  <form method="dialog">
    <p id="question">{popup.question?.text}</p>
    <button value="cancel">Cancel</button>
    <button value="confirm" class="primary">{popup.question?.action}</button>
  </form>
</dialog>
