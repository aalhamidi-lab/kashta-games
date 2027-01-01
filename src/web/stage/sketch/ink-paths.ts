import type { InkLine } from "#protocol/ink.ts";

// why: these four are told from each other, and from the white paper, by whoever does not see red or green too.
export const PENS = [
  { name: "أسود", color: "#0e1b2c" },
  { name: "أحمر", color: "#e02b24" },
  { name: "أزرق", color: "#1f6beb" },
  { name: "أصفر", color: "#f5a800" },
] as const;

export const WIDTHS = [14, 40] as const;

interface Point {
  x: number;
  y: number;
}

const pointsOf = ({ points }: InkLine): Point[] =>
  points.flatMap((x, place) => (place % 2 === 0 ? [{ x, y: points[place + 1] ?? 0 }] : []));

const middle = (one: Point, other: Point) => `${(one.x + other.x) / 2} ${(one.y + other.y) / 2}`;

// why: a finger gives a few corners, and a curve through the middle of every two of them looks drawn by hand.
export const pathOf = (line: InkLine) => {
  const points = pointsOf(line);
  const [first, ...rest] = points;
  const last = points.at(-1);
  if (first === undefined || last === undefined) return "";
  const curves = rest
    .slice(0, -1)
    .map((point, place) => `Q${point.x} ${point.y} ${middle(point, rest[place + 1] ?? point)}`);
  // why: a tap is a line without length, and the round end of the pen makes a dot of it.
  return `M${first.x} ${first.y}${curves.join("")}L${last.x} ${last.y}`;
};
