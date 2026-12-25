import type { PersonView } from "#game/index.ts";
import { BODY, DISPLAY, EDGE, MIDDLE, SUN, WIDTH, write } from "#web/poster/brush.ts";
import { CLOTH, paintGround } from "#web/poster/paint-ground.ts";
import { headHeight, headLines, paintHead, type Named } from "#web/poster/paint-head.ts";
import { NAMED_ON_STEP, paintPodium, podiumHeight } from "#web/poster/paint-podium.ts";
import { paintRest, restHeight } from "#web/poster/paint-rest.ts";
import { loadPictures, MASCOT } from "#web/poster/pictures.ts";
import { podiumOf, type Step } from "#web/poster/podium.ts";
import { standings } from "#web/stage/results/standings.ts";

const FOOTER = 104;

const loadFonts = () =>
  Promise.all([
    document.fonts.load(`700 80px ${DISPLAY}`, "ملح"),
    document.fonts.load(`800 44px ${BODY}`, "ملح ٠١"),
    document.fonts.load(`800 44px ${BODY}`, "abc"),
  ]);

export interface Poster {
  people: PersonView[];
  named: Named;
  address: string;
  now: number;
}

const restBeside = (people: PersonView[], steps: Step[]) => {
  const shown = new Set(steps.flatMap(step => step.people.slice(0, NAMED_ON_STEP).map(({ id }) => id)));
  return standings(people).filter(({ person }) => !shown.has(person.id));
};

// what: the evening as one tall picture, made to be sent in a chat.
export const paintScores = async ({ people, named, address, now }: Poster) => {
  const steps = podiumOf(people);
  const rest = restBeside(people, steps);
  const [pictures] = await Promise.all([loadPictures(people.map(({ face }) => face)), loadFonts()]);
  const canvas = document.createElement("canvas");
  const brush = canvas.getContext("2d");
  if (brush === null) return null;

  const lines = headLines(brush, named, steps, now);
  const head = headHeight(lines);
  const floor = head + (steps.length > 0 ? podiumHeight(steps) : MASCOT.height);
  const under = floor + CLOTH + (rest.length > 0 ? 40 : 0);
  canvas.width = WIDTH;
  canvas.height = under + restHeight(rest.length) + FOOTER;

  brush.direction = "rtl";
  paintGround(brush, floor, canvas.height);
  paintHead(brush, pictures, lines);
  if (steps.length === 0) brush.drawImage(pictures.mascot, (WIDTH - MASCOT.width) / 2, head + 6);
  paintPodium(brush, pictures, steps, floor);
  paintRest(brush, pictures, rest, under);
  write(brush, address, [MIDDLE, canvas.height - 40], { size: 40, widest: WIDTH - 2 * EDGE, color: SUN });
  return canvas;
};
