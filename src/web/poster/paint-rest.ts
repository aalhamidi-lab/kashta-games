import type { PersonView } from "#game/index.ts";
import { arabicNumber } from "#web/copy/arabic.ts";
import { BODY, EDGE, fillBox, inRows, SALT, write, WIDTH, type Brush, type Point } from "#web/poster/brush.ts";
import { paintFace, type Pictures } from "#web/poster/pictures.ts";
import type { Standing } from "#web/stage/results/standings.ts";

const GAP = 18;
const CARD = { width: (WIDTH - 2 * EDGE - GAP) / 2, height: 98 };
const FACE = 70;

export const restHeight = (count: number) => Math.ceil(count / 2) * (CARD.height + GAP);

// why: a long name on one line would be too small to read in a chat, so it takes two.
const paintName = (brush: Brush, person: PersonView, [x, line]: Point) => {
  const { name, points, isGone } = person;
  const widest = points > 0 ? 218 : 300;
  const lettering = { widest, align: "right" } as const;
  brush.font = `800 36px ${BODY}`;
  const fits = brush.measureText(name).width <= widest * 1.2;
  if (isGone || fits) {
    write(brush, name, [x, line + (isGone ? -1 : 13)], { ...lettering, size: 36 });
    if (isGone) write(brush, "خروج بدري", [x, line + 32], { ...lettering, size: 24 });
    return;
  }
  brush.font = `800 29px ${BODY}`;
  const [first = "", ...others] = inRows(brush, name.split(" "), " ", widest);
  write(brush, first, [x, line - 4], { ...lettering, size: 29 });
  write(brush, others.join(" "), [x, line + 30], { ...lettering, size: 29 });
};

const paintCard = (brush: Brush, pictures: Pictures, { place, person }: Standing, [x, y]: Point) => {
  const { face, points } = person;
  const right = x + CARD.width;
  const line = y + CARD.height / 2;
  fillBox(brush, { x, y, ...CARD, round: 30 }, SALT);
  // why: the picture is sent to people who were not there, so whoever got nothing has no place and no zero on it.
  if (place !== null && points > 0)
    write(brush, arabicNumber(place), [right - 38, line + 13], { size: 36, widest: 48 });
  paintFace(brush, pictures, { face, size: FACE, edge: 0 }, [right - 106, line]);
  paintName(brush, person, [right - 154, line]);
  if (points > 0) write(brush, arabicNumber(points), [x + 24, line + 16], { size: 46, widest: 90, align: "left" });
};

// what: everyone who stands on no step, in pairs, so that a full table still fits one picture.
export const paintRest = (brush: Brush, pictures: Pictures, rest: Standing[], top: number) => {
  for (const [no, standing] of rest.entries()) {
    const isAlone = no === rest.length - 1 && no % 2 === 0;
    const side = no % 2 === 0 ? WIDTH - EDGE - CARD.width : EDGE;
    const x = isAlone ? (WIDTH - CARD.width) / 2 : side;
    paintCard(brush, pictures, standing, [x, top + Math.floor(no / 2) * (CARD.height + GAP)]);
  }
};
