<script lang="ts">
  import { ROW_HEIGHT } from './box-size';
  import type { Box, Drawing, Row } from './draw-schema';

  interface Props {
    drawing: Drawing;
    /** The other side of the change, if there is one: what it does not have is marked. */
    other: Drawing | undefined;
  }
  let { drawing, other }: Props = $props();

  const keyOf = ({ name }: Box, row?: Row) => [name, row?.name, row?.type].join('\n');
  const otherKeys = $derived(
    new Set(other?.boxes.flatMap((box) => [keyOf(box), ...box.rows.map((row) => keyOf(box, row))])),
  );
  const isChanged = (box: Box, row?: Row) => other !== undefined && !otherKeys.has(keyOf(box, row));
</script>

<div class="schema">
  <svg
    viewBox="0 0 {drawing.width} {drawing.height}"
    style:--width="{drawing.width}px"
    role="img"
    aria-label="Diagram of the tables"
  >
    {#each drawing.links as { path, counts }, index (index)}
      <path d={path} />
      {#each counts as { text, left, top }, side (side)}
        <text class="count" x={left} y={top}>{text}</text>
      {/each}
    {/each}
    {#each drawing.boxes as box, index (index)}
      <svg x={box.left} y={box.top} width={box.width} height={box.height}>
        <rect class={['title', { changed: isChanged(box) }]} width="100%" height={ROW_HEIGHT} />
        <text x="12" y={ROW_HEIGHT / 2}>{box.name}</text>
        {#each box.rows as row, rowIndex (rowIndex)}
          <svg y={(rowIndex + 1) * ROW_HEIGHT} height={ROW_HEIGHT}>
            <rect class={{ changed: isChanged(box, row) }} width="100%" height="100%" />
            <text class={{ key: row.isKey }} x="12" y="50%">{row.name}</text>
            <text class="type" x={box.width - 12} y="50%">{row.type}</text>
          </svg>
        {/each}
        <rect class="edge" width="100%" height="100%" />
      </svg>
    {/each}
  </svg>
</div>
