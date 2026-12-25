export type Brush = CanvasRenderingContext2D;
export type Point = readonly [x: number, y: number];

export const WIDTH = 1080;
export const MIDDLE = WIDTH / 2;
export const EDGE = 48;

export const INK = "#0e1b2c";
export const SUN = "#ffc414";
export const SALT = "#fff";
export const CHILI = "#d92a25";

export const DISPLAY = '"Playpen Sans Arabic", "Baloo Bhaijaan 2", sans-serif';
export const BODY = '"Baloo Bhaijaan 2", sans-serif';

interface Lettering {
  size: number;
  widest: number;
  color?: string;
  align?: CanvasTextAlign;
  weight?: number;
  family?: string;
}

const LEAST = 0.62;

// why: a long name gets smaller letters, and is squeezed only when even those do not fit.
export const write = (brush: Brush, text: string, [x, y]: Point, lettering: Lettering) => {
  const { size, widest, color = INK, align = "center", weight = 800, family = BODY } = lettering;
  brush.font = `${weight} ${size}px ${family}`;
  const share = Math.max(LEAST, Math.min(1, widest / brush.measureText(text).width));
  brush.font = `${weight} ${Math.floor(size * share)}px ${family}`;
  brush.fillStyle = color;
  brush.textAlign = align;
  brush.fillText(text, x, y, widest);
};

// what: the parts in as few lines as they fit in. A part is never broken, so one that is too wide has its own line.
export const inRows = (brush: Brush, parts: string[], between: string, widest: number) => {
  const rows: string[] = [];
  for (const part of parts) {
    const longer = `${rows.at(-1) ?? ""}${between}${part}`;
    if (rows.length > 0 && brush.measureText(longer).width <= widest) rows[rows.length - 1] = longer;
    else rows.push(part);
  }
  return rows.map((row, no) => (no < rows.length - 1 ? `${row}${between}`.trimEnd() : row));
};

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
  round: number | number[];
}

export const fillBox = (brush: Brush, { x, y, width, height, round }: Box, color: string) => {
  brush.beginPath();
  brush.roundRect(x, y, width, height, round);
  brush.fillStyle = color;
  brush.fill();
};

export const fillDisc = (brush: Brush, [x, y]: Point, radius: number, color: string) => {
  brush.beginPath();
  brush.arc(x, y, radius, 0, 2 * Math.PI);
  brush.fillStyle = color;
  brush.fill();
};
