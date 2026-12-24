import {
  isPuzzleKind,
  isRoundKind,
  isTalkDeck,
  PUZZLES_PER_ROUND,
  SKIES_PER_ROUND,
  type ClosingView,
  type Command,
  type GameView,
  type RoundKind,
  type RoundView,
  type TurnView,
} from "#game/index.ts";
import { counted, TURNS } from "#web/copy/arabic.ts";
import { ROUND_ITEM } from "#web/copy/segments.ts";
import { turnsToCome } from "#web/table/one-phone.ts";

export interface Step {
  label: string;
  command: Command;
  isOff?: boolean;
}

interface Steps {
  main: Step | null;
  others?: Step[];
  stop?: Step;
}

const drawStep = (label: string, after: string | null): Step => ({ label, command: { type: "draw", after } });

const readySteps = ({ id, deck }: TurnView, { people }: GameView): Steps => {
  const topic: Step = {
    label: deck === "kind" ? "غيّر الشخص" : "غيّر الموضوع",
    command: { type: "changeTopic", turn: id },
  };
  const hasOthers = people.filter(({ isGone }) => !isGone).length > 1;
  return {
    main: { label: "ابدأ", command: { type: "begin", turn: id } },
    others: hasOthers ? [topic, drawStep("غيّر المتكلم", id)] : [topic],
  };
};

const turnSteps = (turn: TurnView, view: GameView): Steps => {
  const { id, phase, raters } = turn;
  switch (phase) {
    case "ready":
      return readySteps(turn, view);
    case "talking":
      return { main: { label: "انتهى الكلام", command: { type: "finish", turn: id } } };
    case "rating":
      return {
        main: {
          label: raters.length > 0 ? "اقفل التقييم" : "بدون تقييم",
          command: { type: "judge", turn: id, value: null },
        },
      };
    case "done":
      return { main: drawStep("اللي بعده", id) };
  }
};

const skiesFor = (view: GameView) => {
  const turns = turnsToCome(view);
  return turns > 0 ? counted(turns, TURNS) : counted(SKIES_PER_ROUND, ROUND_ITEM.balloons);
};

const itemsIn = (segment: RoundKind, view: GameView) => {
  if (segment === "balloons") return skiesFor(view);
  if (segment === "globe" && turnsToCome(view) > 0) return counted(turnsToCome(view), TURNS);
  const { quizCount, fastCount } = view.settings;
  const count = segment === "fast" ? fastCount : quizCount;
  return counted(isPuzzleKind(segment) ? PUZZLES_PER_ROUND : count, ROUND_ITEM[segment]);
};

const startStep = (segment: RoundKind, view: GameView, isAgain: boolean): Step => ({
  label: isAgain ? "جولة ثانية" : `ابدأ ${itemsIn(segment, view)}`,
  command: { type: "startRound" },
});

const revealLabel = (segment: RoundKind, isOpen: boolean) => {
  if (segment === "poll") return "اعرض النتيجة";
  if (segment !== "balloons") return "اكشف الجواب";
  // why: nothing is in the air yet while everyone reads the topic, or while the phone is passed on.
  return isOpen ? "البالونات طايرة…" : "استعدوا…";
};

const isTurnOnItsWay = ({ ask, queue }: RoundView, isOpen: boolean) =>
  !isOpen && "player" in ask && ask.player !== null && queue.length > 0;

const roundSteps = (round: RoundView, isOpen: boolean): Steps => {
  const { id, segment, ask } = round;
  const stop: Step = { label: "أوقف", command: { type: "stopRound", round: id } };
  if (ask.isRevealed) return { main: { label: "التالي", command: { type: "next", ask: ask.id } }, stop };
  // why: the balloons come up from behind this button, and a finger that misses one must not end them for everybody.
  const isOff = !isOpen || segment === "balloons";
  const label = revealLabel(segment, isOpen);
  const others: Step[] = isTurnOnItsWay(round, isOpen)
    ? [{ label: "غيّر اللاعب", command: { type: "passTurn", ask: ask.id } }]
    : [];
  return { main: { label, command: { type: "reveal", ask: ask.id }, isOff }, others, stop };
};

// why: once the average is out nothing comes next by itself, and the host may still pick another segment.
const closingSteps = ({ id, count, isRevealed }: ClosingView): Steps =>
  isRevealed
    ? { main: null }
    : { main: { label: "اعرض التقييم", command: { type: "showMarks", evening: id }, isOff: count === 0 } };

// what: the next thing the host can do from here, with one smaller choice, and a way to stop a round.
export const stepsFor = (view: GameView, isOpen: boolean): Steps => {
  const { segment, stage } = view;
  if (stage?.kind === "turn") return turnSteps(stage, view);
  if (stage?.kind === "closing") return closingSteps(stage);
  if (stage?.kind === "round" && !stage.isOver) return roundSteps(stage, isOpen);
  if (isTalkDeck(segment)) return { main: drawStep("اسحب", null) };
  return { main: isRoundKind(segment) ? startStep(segment, view, stage !== null) : null };
};
