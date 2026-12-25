import { CHILI, fillBox, INK, MIDDLE, SALT, SUN, WIDTH, type Brush } from "#web/poster/brush.ts";

const RAYS = 22;
const LIGHT = "#ffd550";
const CHECK = 18;
export const CLOTH = CHECK * 3;

// why: they stay beside the logo, because a long title below it is as wide as the picture.
const GRAINS = [
  { x: 64, y: 74, size: 28, turned: 0.3 },
  { x: 196, y: 48, size: 18, turned: 0.9 },
  { x: 142, y: 160, size: 22, turned: 1.2 },
  { x: 282, y: 130, size: 16, turned: 0.5 },
  { x: 58, y: 236, size: 18, turned: 0.7 },
  { x: 262, y: 226, size: 24, turned: 0.2 },
  { x: 1010, y: 88, size: 26, turned: 1 },
  { x: 872, y: 52, size: 18, turned: 0.2 },
  { x: 926, y: 164, size: 24, turned: 0.6 },
  { x: 790, y: 120, size: 16, turned: 1.3 },
  { x: 1024, y: 232, size: 18, turned: 0.4 },
  { x: 818, y: 230, size: 20, turned: 0.8 },
];

const paintRays = (brush: Brush, floor: number) => {
  const reach = WIDTH + floor;
  const turn = Math.PI / RAYS;
  brush.fillStyle = LIGHT;
  for (let ray = 0; ray < RAYS; ray += 1) {
    brush.beginPath();
    brush.moveTo(MIDDLE, floor * 0.62);
    brush.arc(MIDDLE, floor * 0.62, reach, 2 * ray * turn, (2 * ray + 1) * turn);
    brush.fill();
  }
};

const paintGrains = (brush: Brush) => {
  for (const { x, y, size, turned } of GRAINS) {
    brush.save();
    brush.translate(x, y);
    brush.rotate(turned);
    fillBox(brush, { x: -size / 2 - 4, y: -size / 2 - 4, width: size + 8, height: size + 8, round: 8 }, INK);
    fillBox(brush, { x: -size / 2, y: -size / 2, width: size, height: size, round: 4 }, SALT);
    brush.restore();
  }
};

// what: the red and white cloth that the mascot wears, for the steps to stand on.
const paintCloth = (brush: Brush, top: number) => {
  fillBox(brush, { x: 0, y: top, width: WIDTH, height: CLOTH, round: 0 }, SALT);
  brush.fillStyle = CHILI;
  for (let place = 0; place < (WIDTH / CHECK) * 3; place += 2) {
    brush.fillRect(Math.floor(place / 3) * CHECK, top + (place % 3) * CHECK, CHECK, CHECK);
  }
  brush.fillStyle = INK;
  brush.fillRect(0, top, WIDTH, 9);
};

export const paintGround = (brush: Brush, floor: number, height: number) => {
  brush.fillStyle = SUN;
  brush.fillRect(0, 0, WIDTH, floor);
  paintRays(brush, floor);
  paintGrains(brush);
  brush.fillStyle = INK;
  brush.fillRect(0, floor, WIDTH, height - floor);
  paintCloth(brush, floor);
};
