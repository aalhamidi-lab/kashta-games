import { isPuzzleKind, PUZZLE_REVEAL_MS, REVEAL_MS, type RoundView } from "#game/index.ts";
import { RoundNote } from "#web/stage/round-note.tsx";
import { SureClock } from "#web/stage/sure/sure-clock.tsx";
import { SaltTimer } from "#web/ui/salt-timer.tsx";

// why: the row keeps its place from the question to its answer, so the options never jump under a finger.
export const RoundClock = ({ round: { ask, segment, no, total } }: { round: RoundView }) => {
  const { opensAt, endsAt, isClosing, isRevealed, nextAt } = ask;
  if (ask.kind === "sure" && ask.step !== "out") return <SureClock ask={ask} />;
  if (isClosing) return <RoundNote text="اتقفل! لحظة…" />;
  if (!isRevealed) return <SaltTimer startsAt={opensAt} endsAt={endsAt} />;
  if (nextAt === null) return <RoundNote text={segment === "poll" ? "تناقشوا على راحتكم" : "خذوا راحتكم"} />;

  const pause = isPuzzleKind(segment) ? PUZZLE_REVEAL_MS : REVEAL_MS;
  return <SaltTimer startsAt={nextAt - pause} endsAt={nextAt} label={no < total ? "اللي بعده" : "النتائج"} />;
};
