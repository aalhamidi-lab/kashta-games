import { DEFAULT_SETTINGS, type PersonView } from "#game/index.ts";
import { artImage } from "#web/art/art-image.ts";
import { discFor } from "#web/art/discs.ts";
import { arabicNumber, counted, PLAYERS, scoreText } from "#web/copy/arabic.ts";
import { isWinner, standings, type Standing } from "#web/stage/results/standings.ts";

const WIDTH = 1080;
const EDGE = 56;
const LOGO = { width: 500, height: 336 };
const TITLE_HEIGHT = 110;
const ROW = 128;
const CARD_PADDING = 22;
const FOOTER = 120;
const FACE = 92;
const CROWN = { width: 64, height: 47 };
const MOST_ROWS = 12;

const INK = "#0e1b2c";
const SUN = "#ffc414";
const SALT = "#fff";
const BEST = "#fff1c4";
const LINE = "#d5e0ec";

const DISPLAY = '"Playpen Sans Arabic", "Baloo Bhaijaan 2", sans-serif';
const BODY = '"Baloo Bhaijaan 2", sans-serif';

type Brush = CanvasRenderingContext2D;

const loadFonts = () =>
  Promise.all([
    document.fonts.load(`700 80px ${DISPLAY}`, "ملح"),
    document.fonts.load(`800 44px ${BODY}`, "ملح ٠١"),
    document.fonts.load(`800 44px ${BODY}`, "abc"),
  ]);

const box = (brush: Brush, [x, y, width, height]: readonly [number, number, number, number], round: number) => {
  brush.beginPath();
  brush.roundRect(x, y, width, height, round);
  brush.fill();
};

const write = (brush: Brush, text: string, [x, y]: readonly [number, number], widest: number) => {
  brush.fillStyle = INK;
  brush.fillText(text, x, y, widest);
};

const paintFace = (brush: Brush, picture: HTMLImageElement, [x, y]: readonly [number, number]) => {
  brush.beginPath();
  brush.arc(x, y, FACE / 2, 0, 2 * Math.PI);
  brush.fill();
  brush.drawImage(picture, x - FACE / 2, y - FACE / 2);
};

const paintName = (brush: Brush, { name, isGone }: PersonView, [x, middle]: readonly [number, number]) => {
  brush.textAlign = "right";
  brush.font = `800 48px ${BODY}`;
  write(brush, name, [x, middle + (isGone ? 1 : 17)], 460);
  if (!isGone) return;
  brush.font = `700 31px ${BODY}`;
  write(brush, "خارج اللعبة", [x, middle + 42], 460);
};

const paintRow = async (brush: Brush, standing: Standing, middle: number) => {
  const { place, person } = standing;
  const isFirst = isWinner(standing);
  const right = WIDTH - EDGE;
  const portrait = await artImage(`character-${person.face}`, FACE, FACE);
  const crown = await artImage("crown", CROWN.width, CROWN.height);
  // why: the rows wait for their drawings together, so from here on a row paints without stopping, with a brush of its own.
  brush.save();
  // why: whoever left keeps their points below people with fewer, which would look like a mistake if nothing said why.
  brush.globalAlpha = person.isGone ? 0.55 : 1;
  brush.fillStyle = BEST;
  if (isFirst) box(brush, [EDGE + 14, middle - ROW / 2 + 5, WIDTH - 2 * EDGE - 28, ROW - 10], 34);
  brush.fillStyle = person.isGone ? LINE : discFor(person.face);
  paintFace(brush, portrait, [right - 160, middle]);
  if (isFirst) brush.drawImage(crown, right - 160 - CROWN.width / 2, middle - ROW / 2 - 18);
  brush.textAlign = "center";
  brush.font = `800 50px ${BODY}`;
  if (place !== null) write(brush, arabicNumber(place), [right - 66, middle + 18], 80);
  paintName(brush, person, [right - 232, middle]);
  brush.textAlign = "left";
  brush.font = `800 62px ${BODY}`;
  write(brush, scoreText(person.points), [EDGE + 48, middle + 22], 190);
  brush.restore();
};

const paintCard = async (brush: Brush, all: Standing[], top: number) => {
  const rows = all.slice(0, MOST_ROWS);
  brush.fillStyle = SALT;
  box(brush, [EDGE, top, WIDTH - 2 * EDGE, 2 * CARD_PADDING + rows.length * ROW], 52);
  brush.fillStyle = LINE;
  for (const index of rows.keys()) {
    if (index > 0) brush.fillRect(EDGE + 40, top + CARD_PADDING + index * ROW - 2, WIDTH - 2 * EDGE - 80, 4);
  }
  await Promise.all(rows.map((row, index) => paintRow(brush, row, top + CARD_PADDING + (index + 0.5) * ROW)));
};

const footerFor = (all: Standing[], address: string) =>
  all.length > MOST_ROWS ? `و${counted(all.length - MOST_ROWS, PLAYERS)} غيرهم` : address;

// what: the standing as one tall picture, made to be sent in a chat.
export const paintScores = async (people: PersonView[], title: string, address: string) => {
  await loadFonts();
  const all = standings(people);
  const isNamed = title !== DEFAULT_SETTINGS.title;
  const top = EDGE + LOGO.height + (isNamed ? TITLE_HEIGHT : 0) + 24;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = top + 2 * CARD_PADDING + Math.min(all.length, MOST_ROWS) * ROW + FOOTER;
  const brush = canvas.getContext("2d");
  if (brush === null) return null;

  brush.direction = "rtl";
  brush.fillStyle = SUN;
  brush.fillRect(0, 0, canvas.width, canvas.height);
  brush.drawImage(await artImage("logo", LOGO.width, LOGO.height), (WIDTH - LOGO.width) / 2, EDGE - 20);
  await paintCard(brush, all, top);
  brush.textAlign = "center";
  brush.font = `800 38px ${BODY}`;
  write(brush, footerFor(all, address), [WIDTH / 2, canvas.height - 46], WIDTH - 2 * EDGE);
  if (isNamed) {
    brush.font = `700 60px ${DISPLAY}`;
    write(brush, title, [WIDTH / 2, EDGE + LOGO.height + 70], WIDTH - 2 * EDGE);
  }
  return canvas;
};
