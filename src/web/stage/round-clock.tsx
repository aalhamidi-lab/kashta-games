import {
  isPuzzleKind,
  PUZZLE_REVEAL_MS,
  REVEAL_MS,
  type AskView,
  type RoundKind,
  type RoundView,
} from "#game/index.ts";
import { RoundNote } from "#web/stage/round-note.tsx";
import { SureClock } from "#web/stage/sure/sure-clock.tsx";
import { isAlone } from "#web/table/one-phone.ts";
import { useView } from "#web/table/use-table.ts";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

// why: where only hands go up nobody runs against a clock.
const isByHands = (ask: AskView) => ask.kind === "same" && ask.waiting.length === 0;

const TALKED_OVER: ReadonlySet<RoundKind> = new Set(["poll", "mates"]);

const talkNote = (isByOneself: boolean) => (isByOneself ? "خذ راحتك" : "تناقشوا على راحتكم");

// what: what stands in place of the clock when nobody runs against it.
const noteFor = (ask: AskView, segment: RoundKind, isByOneself: boolean) => {
  if (ask.kind === "mates" && ask.isUntold) return ask.isAloud ? "خذوا راحتكم" : "اتقفلت التوقعات";
  if (ask.isClosing) return ask.kind === "dish" ? "نذوقها…" : "اتقفل! لحظة…";
  return ask.isRevealed && ask.nextAt === null && TALKED_OVER.has(segment) ? talkNote(isByOneself) : null;
};

// why: before the part to answer opens, the clock counts down what comes first.
const hiddenClock = (ask: AskView) => {
  if (ask.kind === "sure" && ask.step !== "out") return <SureClock ask={ask} />;
  if (ask.kind !== "recall" || ask.step !== "looking") return null;
  return <SaltTimer startsAt={ask.looksAt} endsAt={ask.opensAt} label="ركّز!" />;
};

const labelFor = ({ segment, no, total }: RoundView, isCalling: boolean) => {
  if (segment === "poll" && isCalling) return "نختار واحد";
  return no < total ? "اللي بعده" : "النتائج";
};

// why: the row keeps its place from the question to its answer, so the options never jump under a finger.
export const RoundClock = ({ round }: { round: RoundView }) => {
  const view = useView();
  const { ask, segment } = round;
  const { opensAt, endsAt, isRevealed, nextAt } = ask;
  const hidden = hiddenClock(ask);
  if (hidden !== null) return hidden;
  const note = noteFor(ask, segment, isAlone(view));
  if (note !== null) return <RoundNote text={note} />;
  if (!isRevealed && !isByHands(ask)) {
    // why: here every letter has its own ten seconds.
    return <SaltTimer startsAt={ask.kind === "dish" ? ask.turnAt : opensAt} endsAt={endsAt} />;
  }
  if (nextAt === null) return <RoundNote text="خذوا راحتكم" />;

  const pause = isPuzzleKind(segment) ? PUZZLE_REVEAL_MS : REVEAL_MS;
  return <SaltTimer startsAt={nextAt - pause} endsAt={nextAt} label={labelFor(round, !isAlone(view))} />;
};
