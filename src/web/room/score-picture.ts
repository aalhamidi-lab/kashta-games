import type { PersonView } from "#game/index.ts";
import { arabicNumber, scoreText } from "#web/copy/arabic.ts";
import { standings, type Standing } from "#web/stage/results/standings.ts";
import { say } from "#web/ui/notices.ts";

const WIDTH = 1080;
const EDGE = 60;
const TOP = 330;
const ROW = 118;
const BOTTOM = 150;
const MOST_ROWS = 12;
const INK = "#0e1b2c";
const SUN = "#ffc414";

const DISPLAY = '"Oi", "Baloo Bhaijaan 2", sans-serif';
const BODY = '"Baloo Bhaijaan 2", sans-serif';

const loadFonts = () =>
  Promise.all([document.fonts.load(`80px ${DISPLAY}`, "ملح"), document.fonts.load(`800 44px ${BODY}`, "ملح")]);

const drawRow = (brush: CanvasRenderingContext2D, { place, person }: Standing, y: number) => {
  brush.fillStyle = INK;
  brush.font = `800 44px ${BODY}`;
  brush.textAlign = "right";
  brush.fillText(`${arabicNumber(place)}. ${person.name}`, WIDTH - EDGE - 40, y, WIDTH - 420);
  brush.font = `400 58px ${DISPLAY}`;
  brush.textAlign = "left";
  brush.fillText(scoreText(person.points), EDGE + 40, y + 6);
  brush.fillRect(EDGE + 40, y + 40, WIDTH - 2 * (EDGE + 40), 4);
};

const paint = (people: PersonView[], title: string) => {
  const rows = standings(people).slice(0, MOST_ROWS);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = TOP + rows.length * ROW + BOTTOM;
  const brush = canvas.getContext("2d");
  if (brush === null) return null;

  brush.direction = "rtl";
  brush.fillStyle = SUN;
  brush.fillRect(0, 0, canvas.width, canvas.height);
  brush.fillStyle = INK;
  brush.fillRect(EDGE - 10, EDGE - 10, WIDTH - 2 * EDGE + 20, canvas.height - 2 * EDGE + 20);
  brush.fillStyle = "#fff";
  brush.fillRect(EDGE, EDGE, WIDTH - 2 * EDGE, canvas.height - 2 * EDGE);
  brush.fillStyle = INK;
  brush.textAlign = "right";
  brush.font = `400 86px ${DISPLAY}`;
  brush.fillText(title, WIDTH - EDGE - 40, EDGE + 120, WIDTH - 2 * EDGE - 80);
  brush.fillRect(EDGE + 40, TOP - 110, WIDTH - 2 * (EDGE + 40), 22);
  for (const [index, row] of rows.entries()) drawRow(brush, row, TOP + index * ROW);
  return canvas;
};

const asFile = (canvas: HTMLCanvasElement) =>
  new Promise<File | null>(done => {
    canvas.toBlob(blob => done(blob && new File([blob], "milh-allamma.png", { type: blob.type })), "image/png");
  });

const download = (file: File) => {
  const address = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = address;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(address), 10_000);
};

export const shareScores = async (people: PersonView[], title: string) => {
  await loadFonts();
  const canvas = paint(people, title);
  const file = canvas && (await asFile(canvas));
  if (file === null) {
    say("ما قدرنا نرسم الصورة");
    return;
  }
  const canShare = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  // why: closing the share menu is reported as an error, and nothing went wrong.
  if (canShare) await navigator.share({ files: [file], title }).catch(() => null);
  else download(file);
};
