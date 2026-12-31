import type { ExcusedIn, GameView, OpenLap } from "#game/index.ts";
import { arabicNumber, counted, PLAYERS, SEGMENTS, type CountedNoun } from "#web/copy/arabic.ts";
import { SEGMENT_NAME } from "#web/copy/segments.ts";
import { inWords, namesOf } from "#web/stage/awards.ts";
import { hasEnded } from "#web/table/has-ended.ts";

const LEFT: CountedNoun = {
  one: "باقي واحد ما أخذ دوره",
  two: "باقي اثنين ما أخذوا دورهم",
  few: "ما أخذوا دورهم",
  many: "ما أخذوا دورهم",
};
const FEW = 2;
const MOST_NAMES = 4;

export const leftText = ({ waiting }: OpenLap) =>
  waiting.length <= FEW ? counted(waiting.length, LEFT) : `باقي ${counted(waiting.length, LEFT)}`;

export const isLapOn = ({ segment, stage }: GameView, lap: OpenLap) =>
  lap.segment === segment && stage !== null && !hasEnded(stage);

// why: whoever sees points that do not count yet wants to know what they wait for.
export const heldText = (view: GameView, lap: OpenLap) => {
  const name = `«${SEGMENT_NAME[lap.segment]}»`;
  if (view.stage?.kind === "closing") return `نقاط ${name} ما انحسبت، لأن اللفّة ما كملت`;
  const names = namesOf(view.people, lap.waiting);
  const left = names.length > MOST_NAMES ? leftText(lap) : `باقي دور ${inWords(names)}`;
  return isLapOn(view, lap)
    ? `الزيادة اللي عليها + تثبت إذا كملت اللفّة. ${left}`
    : `نقاط ${name} محفوظة لين تكمّلون اللفّة. ${left}`;
};

// why: a host can settle the points this way, so whoever it is said of, and everyone else, gets to read it.
export const excusedText = ({ people, me }: GameView, { segment, people: away }: ExcusedIn) => {
  const name = `«${SEGMENT_NAME[segment]}»`;
  if (me !== null && away.includes(me)) return `المدير كتب إنك مو موجود. ويجيك دورك إذا رجعتوا لفقرة ${name}`;
  const absent = away.length === 1 ? "مو موجود، فما انتظرته" : "مو موجودين، فما انتظرتهم";
  return `المدير كتب إن ${inWords(namesOf(people, away))} ${absent} نقاط ${name}`;
};

const shortHeldText = (view: GameView, lap: OpenLap, isAlone: boolean) => {
  const isClosing = view.stage?.kind === "closing";
  if (view.laps.length > 1) {
    const cut = `${counted(view.laps.length, SEGMENTS)} ما كملت`;
    const held = isClosing ? "، ونقاطها ما انحسبت" : ". النقاط اللي عليها + محفوظة";
    return isAlone ? `${cut}${held}` : cut;
  }
  if (isClosing) return heldText(view, lap);
  return isAlone
    ? `النقاط اللي عليها + محفوظة. ${leftText(lap)}`
    : `النقاط + محفوظة، باقي ${arabicNumber(lap.waiting.length)}`;
};

// why: every line here is taken from the names above it, so two short lines have to say it all from the sofa.
export const shortNotes = (view: GameView): string[] => {
  const away = [...new Set(view.excused.flatMap(({ people }) => people))];
  const names = away.length > FEW ? counted(away.length, PLAYERS) : inWords(namesOf(view.people, away));
  const passed = away.length === 0 ? [] : [`المدير خطّى ${names}`];
  const [lap] = view.laps;
  return lap === undefined ? passed : [shortHeldText(view, lap, passed.length === 0), ...passed];
};

// why: nobody has won yet while some have not had their turn, so the end of the round must not cheer for anyone.
export const cutWords = (view: GameView) =>
  view.laps.some(lap => lap.segment === view.segment && !isLapOn(view, lap))
    ? { title: "اللفّة ما كملت", detail: "النقاط محفوظة، وتنحسب إذا أخذ الكل دوره" }
    : null;
