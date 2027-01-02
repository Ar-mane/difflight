<script lang="ts" module>
  const SHAPES = {
    branch:
      'M5 5.5v5M5 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11 6.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11 6.5c0 2.5-6 1.5-6 4',
    chevron: 'M4 6l4 4 4-4',
    choose: 'M5 6l3-3 3 3M5 10l3 3 3-3',
    cross: 'M4 4l8 8M12 4l-8 8',
    check: 'M3 8.5l3.5 3.5L13 4.5',
    clock: 'M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 5v3l2 1.5',
    spinner: 'M8 2.5a5.5 5.5 0 1 1-5.5 5.5',
    stop: 'M4 12l8-8',
    hands: 'M8 3.5V8.5l3 2',
    tree: 'M2.5 3.5h5M6.5 8h7M6.5 12.5h7M3.5 5.5v7h1M3.5 8h1',
    list: 'M2.5 3.5h11M2.5 8h11M2.5 12.5h11',
    comment: 'M2.5 3.5h11v7.5H7L4.5 13.5V11h-2z',
    copy: 'M6 5.5h7.5v8H6zM10.5 5.5v-3H3v8h3',
    expand: 'M6 2.5H2.5V6M10 2.5h3.5V6M6 13.5H2.5V10M10 13.5h3.5V10',
    unfold: 'M8 6V2M6 4l2-2 2 2M8 10v4M6 12l2 2 2-2M2.5 8h11',
    unified: 'M2.5 3h11v10h-11zM5 6.5h6M5 9.5h6',
    split: 'M2.5 3h11v10h-11zM8 3v10',
    link: 'M6 10l4-4M7 4.5l1.5-1.5a3.2 3.2 0 0 1 4.5 4.5L11.5 9M9 11.5l-1.5 1.5a3.2 3.2 0 0 1-4.5-4.5L4.5 7',
    pencil:
      'M2.5 13.5l.7-3.2 7.6-7.6a1.4 1.4 0 0 1 2 0l.5.5a1.4 1.4 0 0 1 0 2l-7.6 7.6zM9.5 4l2.5 2.5',
    bin: 'M2.5 4.5h11M6 4.5V2.5h4v2M4 4.5l.6 9h6.8l.6-9M6.7 7v4M9.3 7v4',
    sections: 'M2.5 3h11v3h-11zM2.5 9.5h11v3.5h-11z',
    // Those that a project can choose for its sections
    bolt: 'M9 2L3.5 9H8l-1 5 5.5-7H8z',
    book: 'M8 4.5C6.5 3.3 4.5 3 2.5 3v9c2 0 4 .3 5.5 1.5M8 4.5C9.5 3.3 11.5 3 13.5 3v9c-2 0-4 .3-5.5 1.5M8 4.5v9',
    box: 'M8 2.5l5.5 2.7v5.6L8 13.5l-5.5-2.7V5.2zM2.5 5.2L8 8l5.5-2.8M8 8v5.5',
    browser: 'M2.5 3h11v10h-11zM2.5 6h11M4.5 4.5h.01M6.5 4.5h.01',
    card: 'M2.5 4h11v8.5h-11zM2.5 7h11M4.5 10h2',
    code: 'M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5',
    database:
      'M3 4c0-.9 2.2-1.5 5-1.5s5 .6 5 1.5-2.2 1.5-5 1.5S3 4.9 3 4zM3 4v8c0 .9 2.2 1.5 5 1.5s5-.6 5-1.5V4M3 8c0 .9 2.2 1.5 5 1.5s5-.6 5-1.5',
    flask: 'M6 2.5h4M6.8 2.5v4L3 12.2a.9.9 0 0 0 .8 1.3h8.4a.9.9 0 0 0 .8-1.3L9.2 6.5v-4M5 10h6',
    folder: 'M2.5 4h4l1.5 1.5h5.5V13h-11z',
    globe:
      'M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM2.5 8h11M8 2.5c2 1.5 2.5 3.5 2.5 5.5S10 12 8 13.5M8 2.5C6 4 5.5 6 5.5 8S6 12 8 13.5',
    heart: 'M8 13S2.5 9.8 2.5 6.2A2.7 2.7 0 0 1 8 5a2.7 2.7 0 0 1 5.5 1.2C13.5 9.8 8 13 8 13z',
    hidden: 'M2 8s2.2-4 6-4 6 4 6 4-2.2 4-6 4-6-4-6-4zM3 13L13 3',
    lock: 'M3.5 7h9v6.5h-9zM5.5 7V5a2.5 2.5 0 0 1 5 0v2',
    route:
      'M4 13a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM12 5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM5.5 11.5H10a2 2 0 0 0 0-4H6a2 2 0 0 1 0-4h4.5',
    search: 'M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5l3 3',
    server: 'M2.5 3h11v4h-11zM2.5 9h11v4h-11zM5 5h.01M5 11h.01',
    sliders:
      'M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6M10 6.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM6 12.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
    target: 'M8 13.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  };
  export type IconName = keyof typeof SHAPES;
</script>

<script lang="ts">
  /** A drawing of the project comes in place of ours. Its grid is 24, as on the sites of icons. */
  let { name, drawing = '' }: { name: IconName; drawing?: string } = $props();
</script>

{#if drawing}
  <svg class="line-icon drawn" viewBox="0 0 24 24" aria-hidden="true"><path d={drawing} /></svg>
{:else}
  <svg class="line-icon" viewBox="0 0 16 16" aria-hidden="true"><path d={SHAPES[name]} /></svg>
{/if}
