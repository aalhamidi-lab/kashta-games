export interface Step {
  row: number;
  column: number;
}

// why: the first column is on the right, as people read, so a word never runs against the way it is written.
export const ACROSS: Step = { row: 0, column: 1 };
export const DOWN: Step = { row: 1, column: 0 };
export const SLANTED: Step = { row: 1, column: 1 };
export const SLANTED_BACK: Step = { row: 1, column: -1 };
export const EVERY_WAY: readonly Step[] = [ACROSS, DOWN, SLANTED, SLANTED_BACK];

export interface Wanted {
  words: string[];
  size: number;
  steps: readonly Step[];
}

// what: the cells from one to another when they lie on a straight line, and nothing when they do not.
export const lineBetween = (from: number, to: number, size: number) => {
  const rows = Math.floor(to / size) - Math.floor(from / size);
  const columns = (to % size) - (from % size);
  const length = Math.max(Math.abs(rows), Math.abs(columns));
  const isStraight = rows === 0 || columns === 0 || Math.abs(rows) === Math.abs(columns);
  if (!isStraight) return [];
  const step = Math.sign(rows) * size + Math.sign(columns);
  return Array.from({ length: length + 1 }, (_, along) => from + along * step);
};

export const cellsFrom = (start: number, { row, column }: Step, length: number, size: number) => {
  const lastRow = Math.floor(start / size) + row * (length - 1);
  const lastColumn = (start % size) + column * (length - 1);
  const isInside = lastRow < size && lastColumn < size && lastColumn >= 0;
  return isInside ? Array.from({ length }, (_, along) => start + along * (row * size + column)) : null;
};

// what: every place in the square where a word of this length could stand.
export const linesOf = (length: number, size: number) =>
  Array.from({ length: size * size }, (_, start) => start).flatMap(start =>
    EVERY_WAY.flatMap(step => {
      const cells = cellsFrom(start, step, length, size);
      return cells === null ? [] : [cells];
    })
  );
