import type { ExcusedIn, GameView, LapEnd, OpenLap } from "#game/index.ts";
import { arabicNumber, counted, LAPS_NOUN, PLAYERS, SEGMENTS, TURNS, type CountedNoun } from "#web/copy/arabic.ts";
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

const shortNames = (names: string[]) =>
  names.length > MOST_NAMES - 1
    ? inWords([...names.slice(0, FEW), `${arabicNumber(names.length - FEW)} غيرهم`])
    : inWords(names);

// what: on the picture of a segment, how much is left of its lap.
export const markText = ({ waiting }: OpenLap) => `باقي ${counted(waiting.length, TURNS)}`;

export const manyLeftText = (laps: OpenLap[]) => `باقي ${counted(laps.length, LAPS_NOUN)} ما كملت`;

// what: how a segment greets everyone when its lap was cut, and whoever is still to play reads it of themselves.
export const leftWords = ({ people, me }: GameView, { waiting, hasPoints }: OpenLap) => {
  const held = hasPoints ? "نقاط اللي لعبوا محفوظة، وتثبت إذا كملت." : "اللي لعبوا ما جابوا نقاط للحين.";
  if (me === null || !waiting.includes(me)) {
    return { title: `باقي من اللفّة: ${shortNames(namesOf(people, waiting))}`, detail: held };
  }
  const others = waiting.filter(id => id !== me);
  const beside = others.length === 0 ? "" : `ومعك ${shortNames(namesOf(people, others))}. `;
  return { title: "باقي دورك", detail: `${beside}${held}` };
};

export const endTitle = ({ hasPoints }: Pick<LapEnd, "hasPoints">) =>
  hasPoints ? "كملت اللفّة! وثبتت النقاط" : "كملت اللفّة!";

// why: whoever came too late reads when their turn is, and does not wonder why everyone else has points.
export const lateText = ({ people, me }: GameView, late: string[], isCalledNext: boolean) => {
  const others = namesOf(
    people,
    late.filter(id => id !== me)
  );
  const isMine = me !== null && late.includes(me);
  const turns = [...(isMine ? ["دورك"] : []), ...(others.length > 0 ? [`دور ${shortNames(others)}`] : [])];
  if (turns.length === 0) return null;
  const whose = turns.join(" و");
  return isCalledNext ? `باقي ${whose}` : `${whose} في اللفّة الجاية`;
};

// why: a lap can end while something else is being played, and nobody would know why the points have changed.
export const endedElsewhere = ({ lapEnd, segment }: GameView) =>
  lapEnd !== null && lapEnd.hasPoints && lapEnd.segment !== segment
    ? `كملت لفّة «${SEGMENT_NAME[lapEnd.segment]}» وثبتت نقاطها`
    : null;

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

// why: the notes beside the points are about points, and a lap that has given none keeps nobody waiting for them.
export const heldLaps = ({ laps }: GameView) => laps.filter(({ hasPoints }) => hasPoints);

const shortHeldText = (view: GameView, lap: OpenLap, isAlone: boolean) => {
  const isClosing = view.stage?.kind === "closing";
  const count = heldLaps(view).length;
  if (count > 1) {
    const cut = `${counted(count, SEGMENTS)} ما كملت`;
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
  // why: whoever missed their turn in one segment may be playing the next one, and this line does not say which.
  const isHere = ({ segment }: ExcusedIn) => segment === view.segment || view.stage?.kind === "closing";
  const away = [...new Set(view.excused.filter(isHere).flatMap(({ people }) => people))];
  const names = away.length > FEW ? counted(away.length, PLAYERS) : inWords(namesOf(view.people, away));
  const passed = away.length === 0 ? [] : [`المدير خطّى ${names}`];
  const ended = endedElsewhere(view);
  if (ended !== null) return [ended, ...passed];
  const [lap] = heldLaps(view);
  return lap === undefined ? passed : [shortHeldText(view, lap, passed.length === 0), ...passed];
};

// why: nobody has won yet while some have not had their turn, so the end of the round must not cheer for anyone.
export const cutWords = (view: GameView) => {
  const lap = view.laps.find(one => one.segment === view.segment && !isLapOn(view, one));
  if (lap === undefined) return null;
  const detail = lap.hasPoints ? "النقاط محفوظة، وتنحسب إذا أخذ الكل دوره" : leftText(lap);
  return { title: "اللفّة ما كملت", detail };
};
