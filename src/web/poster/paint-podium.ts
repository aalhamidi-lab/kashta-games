import type { PersonView } from "#game/index.ts";
import { arabicNumber, counted, POINTS } from "#web/copy/arabic.ts";
import { fillBox, INK, MIDDLE, SALT, SUN, write, type Brush, type Point } from "#web/poster/brush.ts";
import { CROWN, paintFace, type Pictures } from "#web/poster/pictures.ts";
import type { Step } from "#web/poster/podium.ts";

const STEP = 324;
const BORDER = 9;
const LINE = 54;
const ABOVE = 88;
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

export const NAMED_ON_STEP = 3;
const SMALLER = [1, 0.74, 0.6];
const OVERLAP = 0.3;

const namedOn = ({ people }: Step) => people.slice(0, NAMED_ON_STEP);
const faceSize = (step: Step) => lookOf(step).face * (SMALLER[namedOn(step).length - 1] ?? 1);

const heightOf = (step: Step) =>
  lookOf(step).height + namedOn(step).length * LINE + GAP + faceSize(step) + (step.place === 1 ? ABOVE : 0);

export const podiumHeight = (steps: Step[]) => Math.max(0, ...steps.map(heightOf));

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
  const people: PersonView[] = namedOn(step);
  const size = faceSize(step);
  const apart = size * (1 - OVERLAP);
  const middle = bottom - size / 2;
  // why: the first of them stands on the right and in front, so they are painted from the back.
  for (const [no, { face }] of [...people.entries()].reverse()) {
    paintFace(brush, pictures, { face, size, edge: 9 }, [x + ((people.length - 1) / 2 - no) * apart, middle]);
  }
  if (step.place !== 1) return;
  brush.save();
  brush.translate(x, bottom - size - 12);
  brush.rotate(-0.1);
  brush.drawImage(pictures.crown, -CROWN.width / 2, -CROWN.height / 2 - 14);
  brush.restore();
};

// what: the best three amounts of the evening on their steps, with everyone who has them.
export const paintPodium = (brush: Brush, pictures: Pictures, steps: Step[], floor: number) => {
  // why: with two amounts, the pair of steps stands in the middle and not off to one side.
  const shift = steps.length === 2 ? -STEP / 2 : 0;
  for (const step of [...steps].reverse()) {
    const { side, height, name } = lookOf(step);
    const x = MIDDLE + shift + side * STEP;
    const names = namedOn(step);
    const top = floor - height - names.length * LINE;
    paintBlock(brush, step, [x, floor]);
    for (const [no, person] of names.entries()) {
      const size = names.length > 1 ? 42 : name;
      write(brush, person.name, [x, top + (no + 1) * LINE - 14], { size, widest: STEP - 24 });
    }
    paintFaces(brush, pictures, step, [x, top - GAP]);
  }
};
