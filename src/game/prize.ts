import { shuffle } from "#game/chance.ts";
import { atTable, personOn } from "#game/people.ts";
import type { SettingsPatch } from "#game/settings.ts";
import type { Actor, Closing, Context, Game, Outcome } from "#game/types.ts";

export const BOXES = 3;

// why: a host who chose no prize still gives the winner something to open, and these only cost a laugh.
const TITLES = [
  "لقب «ملح اللمّة» لين اللمّة الجاية",
  "اختيار أول فقرة في اللمّة الجاية",
  "إعفاء من صبّ القهوة الليلة",
  "تصفيقة حارّة من الكل",
  "اختيار مكان الطلعة الجاية",
  "كلمة مسموعة لين اللمّة الجاية",
  "أحسن مكان بالجلسة",
  "إعفاء من الشيل والترتيب",
  "كلمة مدح من كل واحد",
  "اختيار عشا اللمّة الجاية",
] as const;

// what: the host's own prizes first, and titles to fill the boxes that are left, in an order nobody knows.
export const boxesFor = ({ settings }: Game, { random }: Context) => {
  const own = settings.prizes.filter(prize => prize.trim() !== "").slice(0, BOXES);
  const titles = shuffle(TITLES, random).filter(title => !own.includes(title));
  return shuffle([...own, ...titles.slice(0, BOXES - own.length)], random);
};

// what: whoever has the most points at the table, as long as somebody has any.
export const winnersOf = (game: Game) => {
  const people = atTable(game);
  const most = Math.max(0, ...people.map(({ points }) => points));
  return most === 0 ? [] : people.filter(({ points }) => points === most);
};

// why: a winner without a phone, or an evening without points, leaves the box to the host.
export const canOpenBox = (game: Game, { device, isHost }: Actor) => {
  const me = personOn(game, device);
  return isHost || (me !== undefined && winnersOf(game).some(({ id }) => id === me.id));
};

// why: a host who writes the prizes while the boxes are still shut means these boxes.
export const withPrizesIn = (game: Game, { prizes }: SettingsPatch, context: Context): Game => {
  const { stage } = game;
  if (prizes === undefined || stage?.kind !== "closing" || stage.box !== null) return game;
  return { ...game, stage: { ...stage, boxes: boxesFor(game, context) } };
};

interface Opening {
  evening: string;
  box: number;
}

export const openBox = (game: Game, actor: Actor, { evening, box }: Opening, { now }: Context): Outcome => {
  const { stage } = game;
  if (stage?.kind !== "closing" || stage.id !== evening || stage.box !== null) return "movedOn";
  if (!canOpenBox(game, actor)) return "notYourTurn";
  if (box >= stage.boxes.length) return "movedOn";
  const opened: Closing = { ...stage, box, openedAt: now };
  return { ...game, stage: opened };
};
