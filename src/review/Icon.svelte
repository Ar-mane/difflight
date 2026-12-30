<script lang="ts" module>
  const SHAPES = {
    branch:
      'M5 5.5v5M5 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM5 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11 6.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11 6.5c0 2.5-6 1.5-6 4',
    chevron: 'M4 6l4 4 4-4',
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
    exit: 'M9.5 2.5h-6v11h6M6.5 8h7M11 5.5L13.5 8 11 10.5',
    link: 'M6 10l4-4M7 4.5l1.5-1.5a3.2 3.2 0 0 1 4.5 4.5L11.5 9M9 11.5l-1.5 1.5a3.2 3.2 0 0 1-4.5-4.5L4.5 7',
    pencil:
      'M2.5 13.5l.7-3.2 7.6-7.6a1.4 1.4 0 0 1 2 0l.5.5a1.4 1.4 0 0 1 0 2l-7.6 7.6zM9.5 4l2.5 2.5',
    bin: 'M2.5 4.5h11M6 4.5V2.5h4v2M4 4.5l.6 9h6.8l.6-9M6.7 7v4M9.3 7v4',
  };
  export type IconName = keyof typeof SHAPES;
</script>

<script lang="ts">
  let { name }: { name: IconName } = $props();
</script>

<svg class="line-icon" viewBox="0 0 16 16" aria-hidden="true"><path d={SHAPES[name]} /></svg>
