<script lang="ts" module>
  const SHAPES = {
    check: 'M3 8.5l3.5 3.5L13 4.5',
    tree: 'M2.5 3.5h5M6.5 8h7M6.5 12.5h7M3.5 5.5v7h1M3.5 8h1',
    list: 'M2.5 3.5h11M2.5 8h11M2.5 12.5h11',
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
