import * as v from "valibot";

// why: screens differ in size, and a line has to stand in the same place on all of them.
export const PAPER = { width: 1000, height: 800 } as const;
export const INK_COLORS = 4;
export const INK_SIZES = 2;
// why: a longer line goes on as a new one, so that no message grows with the time that a finger stays down.
export const MOST_NUMBERS = 240;
export const MOST_LINES = 400;
const MOST_LINES_AT_ONCE = 60;
const LONGEST_PAPER = 40;

const whole = (most: number) => v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(most));

const InkLineSchema = v.object({
  color: whole(INK_COLORS - 1),
  size: whole(INK_SIZES - 1),
  // why: x and y one after the other are half as long to send as a pair for every point.
  points: v.pipe(v.array(whole(PAPER.width)), v.minLength(2), v.maxLength(MOST_NUMBERS + 2)),
});
export type InkLine = v.InferOutput<typeof InkLineSchema>;

// what: from the line with this number on, the drawing is these lines. Nothing after it means that they were undone.
export const InkSchema = v.object({
  type: v.literal("ink"),
  paper: v.pipe(v.string(), v.minLength(1), v.maxLength(LONGEST_PAPER)),
  no: whole(MOST_LINES),
  lines: v.pipe(v.array(InkLineSchema), v.maxLength(MOST_LINES_AT_ONCE)),
});
export type InkMessage = v.InferOutput<typeof InkSchema>;

export interface Drawing {
  paper: string;
  lines: readonly InkLine[];
}

export const NO_DRAWING: Drawing = { paper: "", lines: [] };

// why: lines that got lost on the way leave a gap, and whoever draws sends everything again on a new line.
export const withInk = (drawing: Drawing, { paper, no, lines }: Omit<InkMessage, "type">): Drawing => {
  const before = drawing.paper === paper ? drawing.lines : [];
  if (no > before.length) return drawing;
  return { paper, lines: [...before.slice(0, no), ...lines].slice(0, MOST_LINES) };
};

const MOST_NUMBERS_AT_ONCE = 1600;

// what: a drawing cut into messages that are each short enough to be read.
export const inkMessages = ({ paper, lines }: Drawing, from: number): InkMessage[] => {
  const packs: InkLine[][] = [[]];
  let numbers = 0;
  for (const line of lines.slice(from)) {
    const pack = packs.at(-1) ?? [];
    const isFull = pack.length === MOST_LINES_AT_ONCE || numbers + line.points.length > MOST_NUMBERS_AT_ONCE;
    if (isFull && pack.length > 0) packs.push([line]);
    else pack.push(line);
    numbers = (isFull ? 0 : numbers) + line.points.length;
  }
  return packs.map((pack, place) => ({
    type: "ink",
    paper,
    no: from + packs.slice(0, place).reduce((sum, one) => sum + one.length, 0),
    lines: pack,
  }));
};
