import { graphlib, layout } from '@dagrejs/dagre';
import { Compiler, DEFAULT_ENTRY, MemoryProjectLayout } from '@dbml/parse';
import type { Column, Database, RefEndpoint } from '@dbml/parse';
import { ROW_HEIGHT } from './box-size';

export interface Row {
  name: string;
  /** Empty for a value of an enum. */
  type: string;
  isKey: boolean;
}

/** A table or an enum. */
export interface Box {
  name: string;
  isEnum: boolean;
  rows: Row[];
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Link {
  path: string;
  /** How many there can be on each side: "1" or "*". */
  counts: { text: string; left: number; top: number }[];
}

export interface Drawing {
  boxes: Box[];
  links: Link[];
  width: number;
  height: number;
}

const LETTER_WIDTH = 7.2;
const PADDING = 12;
const MARGIN = 24;
const BEND = 40;

const nameOf = (schemaName: string | null, name: string) =>
  schemaName ? `${schemaName}.${name}` : name;

function readDatabase(text: string): Database {
  const files = new MemoryProjectLayout();
  files.setSource(DEFAULT_ENTRY, text);
  const report = new Compiler(files).interpretFile(DEFAULT_ENTRY);
  const [error] = report.getErrors();
  const database = report.getValue();
  if (error || !database) {
    const line = text.slice(0, error?.start).split('\n').length;
    throw new Error(`Line ${line}: ${error?.diagnostic ?? 'not DBML'}`);
  }
  return database;
}

function createBox(name: string, rows: Row[], isEnum = false): Box {
  const lengths = rows.map((row) => row.name.length + 2 + row.type.length);
  return {
    name,
    isEnum,
    rows,
    left: 0,
    top: 0,
    width: Math.max(name.length, ...lengths) * LETTER_WIDTH + 2 * PADDING,
    height: (rows.length + 1) * ROW_HEIGHT,
  };
}

function createRow({ name, type, pk: isKey = false, unique, not_null: isRequired }: Column): Row {
  const marks = [isKey && 'PK', unique && 'UQ', isRequired && !isKey && 'NN'].filter(Boolean);
  return { name, type: [nameOf(type.schemaName, type.type_name), ...marks].join(' '), isKey };
}

const createBoxes = ({ tables, enums }: Database): Box[] => [
  ...tables.map(({ schemaName, name, fields }) =>
    createBox(nameOf(schemaName, name), fields.map(createRow)),
  ),
  ...enums.map(({ schemaName, name, values }) =>
    createBox(
      nameOf(schemaName, name),
      values.map((value) => ({ name: value.name, type: '', isKey: false })),
      true,
    ),
  ),
];

interface LinkEnd {
  box: Box;
  row: number;
  count: string;
}

type LinkEnds = [LinkEnd, LinkEnd];

function findEnd(boxes: Box[], { schemaName, tableName, fieldNames, relation }: RefEndpoint) {
  const name = nameOf(schemaName, tableName);
  const box = boxes.find((one) => !one.isEnum && one.name === name);
  const row = box?.rows.findIndex((one) => one.name === fieldNames[0]) ?? -1;
  return box && { box, row, count: relation };
}

const findLinks = (boxes: Box[], { refs }: Database): LinkEnds[] =>
  refs.flatMap(({ endpoints }) => {
    const [first, second] = endpoints.map((end) => findEnd(boxes, end));
    return first && second ? [[first, second]] : [];
  });

/** Puts what is linked side by side. */
function placeBoxes(boxes: Box[], links: LinkEnds[]) {
  const graph = new graphlib.Graph({ multigraph: true });
  graph.setGraph({ rankdir: 'LR', nodesep: MARGIN, ranksep: 3 * MARGIN });
  boxes.forEach(({ width, height }, index) => graph.setNode(String(index), { width, height }));
  links.forEach((ends, index) => {
    const [from, to] = ends.map(({ box }) => String(boxes.indexOf(box)));
    graph.setEdge(from ?? '', to ?? '', {}, String(index));
  });
  layout(graph);
  boxes.forEach((box, index) => {
    const { x: middle, y: centre } = graph.node(String(index));
    Object.assign(box, {
      left: middle - box.width / 2 + MARGIN,
      top: centre - box.height / 2 + MARGIN,
    });
  });
}

/** Leaves each box on the side of the other one. */
function drawLink([first, second]: LinkEnds): Link {
  const isBefore = first.box.left + first.box.width < second.box.left;
  const isAfter = second.box.left + second.box.width < first.box.left;
  const drawEnd = ({ box, row, count }: LinkEnd, isLeft: boolean) => ({
    text: count,
    left: isLeft ? box.left : box.left + box.width,
    top: box.top + (row + 1.5) * ROW_HEIGHT,
    bend: isLeft ? -BEND : BEND,
  });
  const from = drawEnd(first, isAfter);
  const to = drawEnd(second, isBefore);
  return {
    path: `M${from.left} ${from.top}C${from.left + from.bend} ${from.top} ${to.left + to.bend} ${to.top} ${to.left} ${to.top}`,
    counts: [from, to].map(({ text, left, top, bend }) => ({
      text,
      left: left + bend / 5,
      top: top - 4,
    })),
  };
}

/** Fails with the line of the mistake when the text is not right. */
export function drawSchema(text: string): Drawing {
  const database = readDatabase(text);
  const boxes = createBoxes(database);
  const links = findLinks(boxes, database);
  placeBoxes(boxes, links);
  return {
    boxes,
    links: links.map(drawLink),
    width: Math.max(0, ...boxes.map(({ left, width }) => left + width)) + MARGIN + BEND,
    height: Math.max(0, ...boxes.map(({ top, height }) => top + height)) + MARGIN,
  };
}
