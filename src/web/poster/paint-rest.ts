import { arabicNumber } from "#web/copy/arabic.ts";
import { EDGE, fillBox, SALT, write, WIDTH, type Brush, type Point } from "#web/poster/brush.ts";
import { paintFace, type Pictures } from "#web/poster/pictures.ts";
import type { Standing } from "#web/stage/results/standings.ts";

const GAP = 18;
const CARD = { width: (WIDTH - 2 * EDGE - GAP) / 2, height: 98 };
const FACE = 70;

export const restHeight = (count: number) => Math.ceil(count / 2) * (CARD.height + GAP);

const paintCard = (brush: Brush, pictures: Pictures, { place, person }: Standing, [x, y]: Point) => {
  const { name, face, points, isGone } = person;
  const right = x + CARD.width;
  const line = y + CARD.height / 2;
  brush.save();
  brush.globalAlpha = isGone ? 0.6 : 1;
  fillBox(brush, { x, y, ...CARD, round: 30 }, SALT);
  // why: the picture is sent to people who were not there, so whoever got nothing has no place and no zero on it.
  if (place !== null && points > 0)
    write(brush, arabicNumber(place), [right - 38, line + 13], { size: 36, widest: 48 });
  paintFace(brush, pictures, { face, size: FACE, edge: 0 }, [right - 106, line]);
  const width = points > 0 ? 218 : 300;
  write(brush, name, [right - 154, line + (isGone ? -1 : 13)], { size: 36, widest: width, align: "right" });
  if (isGone) write(brush, "خارج اللعبة", [right - 154, line + 32], { size: 24, widest: width, align: "right" });
  if (points > 0) write(brush, arabicNumber(points), [x + 24, line + 16], { size: 46, widest: 90, align: "left" });
  brush.restore();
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
