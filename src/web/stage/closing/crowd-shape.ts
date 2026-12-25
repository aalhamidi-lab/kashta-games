const ONE_ROW = 4;
const TWO_ROWS = 10;
const THREE_ROWS = 18;
const FEW = 3;

const rowsFor = (count: number) => {
  if (count <= ONE_ROW) return 1;
  if (count <= TWO_ROWS) return 2;
  return count <= THREE_ROWS ? 3 : 4;
};

// what: how many winners stand beside each other, and how large each is, so that any number takes the room of three.
export const crowdShape = (count: number) => {
  if (count <= FEW) return { inRow: FEW, share: 1 };
  const inRow = Math.ceil(count / rowsFor(count));
  return { inRow, share: Math.min(0.6, 2.4 / inRow) };
};
