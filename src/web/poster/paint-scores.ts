import { DEFAULT_SETTINGS, type PersonView } from "#game/index.ts";
import { BODY, DISPLAY, EDGE, INK, MIDDLE, SUN, WIDTH, write, type Brush } from "#web/poster/brush.ts";
import { CLOTH, paintGround } from "#web/poster/paint-ground.ts";
import { NAMED_ON_STEP, paintPodium, podiumHeight } from "#web/poster/paint-podium.ts";
import { paintRest, restHeight } from "#web/poster/paint-rest.ts";
import { loadPictures, LOGO, MASCOT, type Pictures } from "#web/poster/pictures.ts";
import { podiumOf, type Step } from "#web/poster/podium.ts";
import { standings } from "#web/stage/results/standings.ts";

const HEAD = 430;
const FOOTER = 104;
const HOUR = 3_600_000;
// why: an evening that goes on after midnight still belongs to the day on which it began.
const LATE_HOURS = 6;

const loadFonts = () =>
  Promise.all([
    document.fonts.load(`700 80px ${DISPLAY}`, "ملح"),
    document.fonts.load(`800 44px ${BODY}`, "ملح ٠١"),
    document.fonts.load(`800 44px ${BODY}`, "abc"),
  ]);

const dayOf = (now: number) =>
  new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { weekday: "long", day: "numeric", month: "long" }).format(
    now - LATE_HOURS * HOUR
  );

export interface Poster {
  people: PersonView[];
  title: string;
  address: string;
  now: number;
}

const titleFor = (title: string, steps: Step[]) => {
  if (title !== DEFAULT_SETTINGS.title) return title;
  if (steps.length === 0) return "سهرة حلوة";
  return steps.flatMap(({ people }) => people).length > 1 ? "أبطال السهرة" : "نتيجة السهرة";
};

const paintHead = (brush: Brush, { logo }: Pictures, title: string, now: number) => {
  brush.drawImage(logo, (WIDTH - LOGO.width) / 2, 30);
  write(brush, title, [MIDDLE, 342], { size: 84, widest: WIDTH - 2 * EDGE, weight: 700, family: DISPLAY });
  write(brush, dayOf(now), [MIDDLE, 404], { size: 38, widest: 700 });
};

// what: the evening as one tall picture, made to be sent in a chat.
export const paintScores = async ({ people, title, address, now }: Poster) => {
  const steps = podiumOf(people);
  const named = new Set(steps.flatMap(step => step.people.slice(0, NAMED_ON_STEP).map(({ id }) => id)));
  const rest = standings(people).filter(({ person }) => !named.has(person.id));
  const [pictures] = await Promise.all([loadPictures(people.map(({ face }) => face)), loadFonts()]);

  const stand = steps.length > 0 ? podiumHeight(steps) : MASCOT.height;
  const floor = HEAD + stand;
  const under = floor + CLOTH + (rest.length > 0 ? 40 : 0);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = under + restHeight(rest.length) + FOOTER;
  const brush = canvas.getContext("2d");
  if (brush === null) return null;

  brush.direction = "rtl";
  paintGround(brush, floor, canvas.height);
  brush.fillStyle = INK;
  paintHead(brush, pictures, titleFor(title, steps), now);
  if (steps.length === 0) brush.drawImage(pictures.mascot, (WIDTH - MASCOT.width) / 2, HEAD + 6);
  paintPodium(brush, pictures, steps, floor);
  paintRest(brush, pictures, rest, under);
  write(brush, address, [MIDDLE, canvas.height - 40], { size: 40, widest: WIDTH - 2 * EDGE, color: SUN });
  return canvas;
};
