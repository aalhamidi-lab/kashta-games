import { CHILI, fillBox, INK, MIDDLE, SALT, SUN, WIDTH, type Brush } from "#web/poster/brush.ts";

const RAYS = 22;
const LIGHT = "#ffd550";
const CHECK = 18;
export const CLOTH = CHECK * 3;

// what: grains of salt: how far across, how far down, how large and how far turned.
const GRAINS = [
  [70, 0.09, 26, 0.3],
  [212, 0.2, 18, 0.9],
  [118, 0.36, 22, 1.2],
  [262, 0.05, 16, 0.5],
  [1004, 0.11, 24, 1],
  [866, 0.22, 18, 0.2],
  [962, 0.34, 22, 0.6],
  [812, 0.06, 16, 1.3],
] as const;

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

const paintGrains = (brush: Brush, floor: number) => {
  for (const [x, share, size, turned] of GRAINS) {
    brush.save();
    brush.translate(x, share * floor);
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
  paintGrains(brush, floor);
  brush.fillStyle = INK;
  brush.fillRect(0, floor, WIDTH, height - floor);
  paintCloth(brush, floor);
};
