import { DEFAULT_SETTINGS, type Settings } from "#game/index.ts";
import { BODY, DISPLAY, EDGE, MIDDLE, WIDTH, write, type Brush } from "#web/poster/brush.ts";
import { LOGO, type Pictures } from "#web/poster/pictures.ts";
import type { Step } from "#web/poster/podium.ts";

const TOP = 30;
const WIDEST = WIDTH - 2 * EDGE;
const BELOW = 26;
const HOUR = 3_600_000;
// why: an evening that goes on after midnight still belongs to the day on which it began.
const LATE_HOURS = 6;
// why: a text a little too wide gets smaller letters, and one far too wide gets a second line.
const MOST_SHRUNK = 1.3;

interface Line {
  text: string;
  size: number;
  height: number;
  weight: number;
  family: string;
}

type Style = Omit<Line, "text">;

const TITLE: Style = { size: 84, height: 100, weight: 700, family: DISPLAY };
const TAGLINE: Style = { size: 46, height: 62, weight: 800, family: BODY };
const DAY: Style = { size: 38, height: 58, weight: 700, family: BODY };

const inLines = (brush: Brush, text: string, style: Style): Line[] => {
  brush.font = `${style.weight} ${style.size}px ${style.family}`;
  const words = text.split(/\s+/);
  const widthOf = (part: string[]) => brush.measureText(part.join(" ")).width;
  if (words.length === 1 || widthOf(words) <= WIDEST * MOST_SHRUNK) return [{ ...style, text }];
  const wider = (cut: number) => Math.max(widthOf(words.slice(0, cut)), widthOf(words.slice(cut)));
  const cuts = words.slice(1).map((_, no) => no + 1);
  const best = cuts.reduce((a, b) => (wider(b) < wider(a) ? b : a), 1);
  return [
    { ...style, text: words.slice(0, best).join(" ") },
    { ...style, text: words.slice(best).join(" ") },
  ];
};

const dayOf = (now: number) =>
  new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { weekday: "long", day: "numeric", month: "long" }).format(
    now - LATE_HOURS * HOUR
  );

const ownTitle = (steps: Step[]) => {
  if (steps.length === 0) return "ل\u200Dمّة حلوة";
  return steps.flatMap(({ people }) => people).length > 1 ? "أبطال اللمّة" : "نتيجة اللمّة";
};

export type Named = Pick<Settings, "title" | "tagline">;

// what: the lines under the logo. The game's own name and motto are there already, so only those of a host are written.
export const headLines = (brush: Brush, { title, tagline }: Named, steps: Step[], now: number) => {
  const isOwn = title === DEFAULT_SETTINGS.title;
  const hasTagline = tagline !== "" && tagline !== DEFAULT_SETTINGS.tagline;
  return [
    ...inLines(brush, isOwn ? ownTitle(steps) : title, TITLE),
    ...(hasTagline ? inLines(brush, tagline, TAGLINE) : []),
    { ...DAY, text: dayOf(now) },
  ];
};

export const headHeight = (lines: Line[]) =>
  TOP + LOGO.height + BELOW + lines.reduce((sum, { height }) => sum + height, 0);

export const paintHead = (brush: Brush, { logo }: Pictures, lines: Line[]) => {
  brush.drawImage(logo, (WIDTH - LOGO.width) / 2, TOP);
  for (const [no, { text, height: _, ...lettering }] of lines.entries()) {
    const floor = headHeight(lines.slice(0, no + 1)) - BELOW;
    write(brush, text, [MIDDLE, floor], { ...lettering, widest: WIDEST });
  }
};
