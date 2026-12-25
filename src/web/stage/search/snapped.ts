interface Cell {
  row: number;
  column: number;
}

const cellAt = (place: number, size: number): Cell => ({ row: Math.floor(place / size), column: place % size });

const roomFor = ({ row, column }: Cell, step: Cell, size: number) => {
  const ahead = (at: number, way: number) => {
    if (way === 0) return size;
    return way > 0 ? size - 1 - at : at;
  };
  return Math.min(ahead(row, step.row), ahead(column, step.column));
};

// what: the end of the straight line that a finger means. Fingers wander, and words lie only in eight ways.
export const snapped = (from: number, under: number, size: number) => {
  const start = cellAt(from, size);
  const end = cellAt(under, size);
  const rows = end.row - start.row;
  const columns = end.column - start.column;
  const step = {
    row: Math.abs(columns) > 2 * Math.abs(rows) ? 0 : Math.sign(rows),
    column: Math.abs(rows) > 2 * Math.abs(columns) ? 0 : Math.sign(columns),
  };
  const length = Math.min(Math.max(Math.abs(rows), Math.abs(columns)), roomFor(start, step, size));
  return from + length * (step.row * size + step.column);
};
