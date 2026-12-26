<script lang="ts">
  let { width = $bindable() }: { width: number } = $props();

  const STORAGE_KEY = 'difflight-files-width';
  const LIMITS = { default: 320, min: 240, max: 900, step: 20 };

  const limit = (wanted: number) => Math.min(Math.max(Math.round(wanted), LIMITS.min), LIMITS.max);

  width = limit(Number(localStorage.getItem(STORAGE_KEY)) || LIMITS.default);

  function resize(wanted: number) {
    width = limit(wanted);
    localStorage.setItem(STORAGE_KEY, String(width));
  }

  function drag({ currentTarget, pointerId, clientX }: PointerEvent) {
    if ((currentTarget as Element).hasPointerCapture(pointerId)) {
      resize(clientX);
    }
  }

  function resizeWithKeys(event: KeyboardEvent) {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (direction) {
      event.preventDefault();
      resize(width + direction * LIMITS.step);
    }
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (a separator that moves takes the focus) -->
<div
  class="resizer"
  role="separator"
  tabindex="0"
  title="Drag to resize the list, double-click to reset it"
  aria-label="Width of the file list"
  aria-orientation="vertical"
  aria-valuenow={width}
  aria-valuemin={LIMITS.min}
  aria-valuemax={LIMITS.max}
  onpointerdown={({ currentTarget, pointerId }) => currentTarget.setPointerCapture(pointerId)}
  onpointermove={drag}
  ondblclick={() => resize(LIMITS.default)}
  onkeydown={resizeWithKeys}
></div>
