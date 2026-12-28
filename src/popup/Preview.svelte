<script lang="ts">
  import { paintDiff } from '../page/paint-diff';
  import { findClickedColor } from './clicked-color';
  import type { PopupState } from './popup-state.svelte';

  let { popup }: { popup: PopupState } = $props();

  const style = document.createElement('style');
  document.head.append(style);
  $effect(() => paintDiff(style, popup.settings));

  function editClickedColor(click: MouseEvent) {
    const color = findClickedColor(click);
    if (color) {
      popup.editColor(color);
    }
  }
</script>

<!-- The HTML of GitLab, painted by the code that runs there -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (the tabs do the same with the keyboard) -->
<section class="preview" aria-label="Preview" onclick={editClickedColor}>
  <table class="rd-text-view-root">
    <caption> cart.js </caption><tbody>
      <tr class="rd-hunk-lines">
        <td>7</td>
        <td class="rd-line-content">
          <pre class="rd-line-text"><span class="keyword">function</span> total(items) &#123;</pre>
        </td>
      </tr>
      <tr class="rd-hunk-lines">
        <td data-change="removed">8</td>
        <td class="rd-line-content" data-change="removed">
          <pre class="rd-line-text">  <span class="keyword">const</span> tax = <span
              class="idiff deletion"><span class="number">0.2</span></span
            >;</pre>
        </td>
      </tr>
      <tr class="rd-hunk-lines">
        <td data-change="removed">9</td>
        <td class="rd-line-content" data-change="removed">
          <pre class="rd-line-text">  console.log(items);</pre>
        </td>
      </tr>
      <tr class="rd-hunk-lines">
        <td data-change="removed">10</td>
        <td class="rd-line-content" data-change="removed">
          <pre class="rd-line-text">  <span class="keyword">return</span> sum(items);</pre>
        </td>
      </tr>
      <tr class="rd-hunk-lines">
        <td data-change="added">8</td>
        <td class="rd-line-content" data-change="added">
          <pre class="rd-line-text">  <span class="keyword">const</span> tax = <span
              class="idiff addition">taxOf(country)</span
            >;</pre>
        </td>
      </tr>
      <tr class="rd-hunk-lines">
        <td data-change="added">9</td>
        <td class="rd-line-content" data-change="added">
          <pre class="rd-line-text">  <span class="keyword">return</span> sum(items) * (<span
              class="number">1</span
            > + tax);</pre>
        </td>
      </tr>
      <tr class="rd-hunk-lines">
        <td>10</td>
        <td class="rd-line-content"><pre class="rd-line-text">&#125;</pre></td>
      </tr>
    </tbody>
  </table>
  <table class="rd-text-view-root">
    <caption> taxes.js, new file </caption><tbody>
      <tr class="rd-hunk-lines">
        <td data-change="added">1</td>
        <td class="rd-line-content" data-change="added">
          <pre class="rd-line-text"><span class="keyword">const</span> FRANCE = <span class="number"
              >0.2</span
            >;</pre>
        </td>
      </tr>
    </tbody>
  </table>
  <p class="resolved" style:--resolved={popup.settings.resolved}>
    <span>✓ Resolved</span>
  </p>
</section>
