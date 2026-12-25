import { arabicNumber, counted, POINTS } from "#web/copy/arabic.ts";
import { BODY, fillBox, INK, inRows, MIDDLE, SALT, SUN, write, type Brush, type Point } from "#web/poster/brush.ts";
import { CROWN, paintFace, type Pictures } from "#web/poster/pictures.ts";
import type { Step } from "#web/poster/podium.ts";

const STEP = 324;
const BORDER = 9;
const ABOVE = 108;
const GAP = 14;

interface Look {
  // what: how far it stands from the middle, in steps. The second is on the right, where the reading starts.
  side: number;
  height: number;
  face: number;
  name: number;
  number: number;
  metal: string;
  shade: string;
}

const FIRST: Look = { side: 0, height: 290, face: 250, name: 56, number: 150, metal: SUN, shade: "#d18f00" };
const SECOND: Look = { side: 1, height: 226, face: 180, name: 46, number: 96, metal: "#dfe8f1", shade: "#a9b9ca" };
const THIRD: Look = { side: -1, height: 192, face: 180, name: 46, number: 68, metal: "#f0a266", shade: "#b96a2e" };
const lookOf = ({ place }: Step) => [FIRST, SECOND][place - 1] ?? THIRD;

const SMALLER = [1, 0.74, 0.6];
// why: a face beside another, or behind the row in front, keeps enough in sight to be known.
const SHOWN = 0.7;
const FEW = 3;
const SOME = 10;

// why: whoever shares an amount shares its step, however many they are, so a crowd stands in rows of small faces.
const crowdOn = (step: Step) => {
  const { length } = step.people;
  const { face } = lookOf(step);
  if (length <= FEW) return { size: face * (SMALLER[length - 1] ?? 1), inRow: FEW };
  const inRow = length <= SOME ? Math.min(length, 5) : 6;
  return { size: (STEP - 16) / (1 + (inRow - 1) * SHOWN), inRow };
};

const crowdHeight = (step: Step) => {
  const { size, inRow } = crowdOn(step);
  return size * (1 + (Math.ceil(step.people.length / inRow) - 1) * SHOWN);
};

const WIDEST_NAME = STEP - 24;

const namesOn = (brush: Brush, step: Step) => {
  const names = step.people.map(({ name }) => name);
  if (names.length <= FEW) return { rows: names, size: names.length > 1 ? 42 : lookOf(step).name, line: 54 };
  brush.font = `800 34px ${BODY}`;
  return { rows: inRows(brush, names, "، ", WIDEST_NAME), size: 34, line: 44 };
};

const heightOf = (brush: Brush, step: Step) => {
  const { rows, line } = namesOn(brush, step);
  return lookOf(step).height + rows.length * line + GAP + crowdHeight(step) + (step.place === 1 ? ABOVE : 0);
};

export const podiumHeight = (brush: Brush, steps: Step[]) => Math.max(0, ...steps.map(step => heightOf(brush, step)));

const paintBlock = (brush: Brush, { place, points }: Step, [x, floor]: Point) => {
  const { height, metal, shade, number } = lookOf({ place, points, people: [] });
  const top = floor - height;
  const round = [34, 34, 0, 0];
  const left = x - STEP / 2;
  fillBox(brush, { x: left - BORDER / 2, y: top, width: STEP + BORDER, height, round }, INK);
  const inside = { x: left + BORDER / 2, width: STEP - BORDER };
  fillBox(brush, { ...inside, y: top + BORDER, height: height - BORDER, round: [26, 26, 0, 0] }, metal);
  fillBox(brush, { ...inside, y: floor - 26, height: 26, round: 0 }, shade);
  write(brush, arabicNumber(place), [x, top + 34 + number * 0.72], { size: number, widest: STEP });
  const label = { x: x - 118, y: floor - 98, width: 236, height: 58, round: 29 };
  fillBox(brush, label, INK);
  write(brush, counted(points, POINTS), [x, floor - 56], { size: 36, widest: 206, color: SALT });
};

const paintFaces = (brush: Brush, pictures: Pictures, step: Step, [x, bottom]: Point) => {
  const { people } = step;
  const { size, inRow } = crowdOn(step);
  const apart = size * SHOWN;
  const edge = Math.min(9, size * 0.07);
  // why: the first of them stands on the right and in front, so they are painted from the back.
  for (const [no, { face }] of [...people.entries()].reverse()) {
    const row = Math.floor(no / inRow);
    const beside = Math.min(inRow, people.length - row * inRow);
    const across = x + ((beside - 1) / 2 - (no % inRow)) * apart;
    paintFace(brush, pictures, { face, size, edge }, [across, bottom - size / 2 - row * apart]);
  }
  if (step.place !== 1) return;
  brush.save();
  brush.translate(x, bottom - crowdHeight(step) - 12);
  brush.rotate(-0.1);
  brush.drawImage(pictures.crown, -CROWN.width / 2, -CROWN.height / 2 - (step.people.length > FEW ? 34 : 14));
  brush.restore();
};

// what: the best three amounts of the evening on their steps, with everyone who has them.
export const paintPodium = (brush: Brush, pictures: Pictures, steps: Step[], floor: number) => {
  // why: with two amounts, the pair of steps stands in the middle and not off to one side.
  const shift = steps.length === 2 ? -STEP / 2 : 0;
  for (const step of [...steps].reverse()) {
    const { side, height } = lookOf(step);
    const x = MIDDLE + shift + side * STEP;
    const { rows, size, line } = namesOn(brush, step);
    const top = floor - height - rows.length * line;
    paintBlock(brush, step, [x, floor]);
    for (const [no, row] of rows.entries()) {
      write(brush, row, [x, top + (no + 1) * line - 14], { size, widest: WIDEST_NAME });
    }
    paintFaces(brush, pictures, step, [x, top - GAP]);
  }
};
