<script lang="ts">
  // The other people of the merge request are told at once, so one click is not enough
  const CONFIRM_DELAY_MS = 4000;

  interface Props {
    label: string;
    confirmLabel: string;
    className: string;
    title: string;
    disabled: boolean;
    onConfirm: () => void;
  }
  let { label, confirmLabel, className, title, disabled, onConfirm }: Props = $props();

  let isConfirming = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function click() {
    clearTimeout(timer);
    if (isConfirming) {
      onConfirm();
    } else {
      timer = setTimeout(() => (isConfirming = false), CONFIRM_DELAY_MS);
    }
    isConfirming = !isConfirming;
  }
</script>

<button class={[className, { confirm: isConfirming }]} {title} {disabled} onclick={click}>
  {isConfirming ? confirmLabel : label}
</button>
