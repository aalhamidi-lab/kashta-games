import {
  isHuntKind,
  isPartyKind,
  isPuzzleKind,
  isRoundKind,
  isTalkDeck,
  needsFingers,
  PUZZLES_PER_ROUND,
  DISHES_PER_ROUND,
  HUNTS_PER_ROUND,
  SAMES_PER_ROUND,
  SEARCHES_PER_ROUND,
  type ClosingView,
  type GameView,
  type RoundKind,
  type RoundView,
  type TurnView,
} from "#game/index.ts";
import { counted, TURNS } from "#web/copy/arabic.ts";
import { isLapOn } from "#web/copy/laps.ts";
import { ROUND_ITEM } from "#web/copy/segments.ts";
import { partySteps } from "#web/host/party-steps.ts";
import { withPlan } from "#web/host/planned-step.ts";
import type { Step, Steps } from "#web/host/step.ts";
import { isAlone, isOnOnePhone, turnsToCome } from "#web/table/one-phone.ts";
import { isPartyView } from "#web/table/party-view.ts";

const drawStep = (label: string, after: string | null): Step => ({ label, command: { type: "draw", after } });

const peopleAt = ({ people }: GameView) => people.filter(({ isGone }) => !isGone).length;

const TOPIC = {
  hello: "غيّر البطاقة",
  kind: "غيّر الشخص",
  talk: "غيّر الموضوع",
  story: "غيّر الموضوع",
  wisdom: "غيّر الموضوع",
};

// why: everyone speaks once in these, so nobody is called a second time, neither after the last one nor in their place.
const ONCE_EACH: ReadonlySet<TurnView["deck"]> = new Set(["hello", "kind"]);

const isPhoneOpen = ({ people }: GameView, person: string) => people.some(({ id, isHere }) => id === person && isHere);

// why: the last one has nobody to change places with, and only somebody who is not here can lose the turn that way.
const skipSteps = (turn: TurnView, view: GameView): Step[] => {
  const { id, deck, left, isLast, speaker } = turn;
  if (peopleAt(view) < 2) return [];
  if (ONCE_EACH.has(deck) && left === 1) {
    return [{ label: "خلّصنا", command: { type: "segment", segment: deck } }];
  }
  if (!isLast) return [drawStep("غيّر المتكلم", id)];
  return isPhoneOpen(view, speaker) ? [] : [{ ...drawStep("مو موجود", id), isAsked: true }];
};

const nextTurnStep = ({ id, deck, left, round }: TurnView): Step | null => {
  if (round !== null)
    return { label: left > 0 ? "الموقف الجاي" : "النتائج", command: { type: "next", ask: round.ask } };
  if (left > 0) return drawStep("اللي بعده", id);
  return ONCE_EACH.has(deck) ? null : drawStep("لفّة ثانية", id);
};

const readySteps = (turn: TurnView, view: GameView): Steps => {
  const { id, deck, isChanged } = turn;
  // why: whoever could change their card again and again would be looking for one instead of talking.
  const isStuck = deck === "hello" && isChanged;
  const topics: Step[] =
    isStuck || deck === "poll" ? [] : [{ label: TOPIC[deck], command: { type: "changeTopic", turn: id } }];
  return {
    main: { label: "ابدأ", command: { type: "begin", turn: id } },
    others: [...topics, ...skipSteps(turn, view)],
  };
};

const phaseSteps = (turn: TurnView, view: GameView): Steps => {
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
      return { main: nextTurnStep(turn) };
  }
};

const stopStep = (round: string): Step => ({ label: "أوقف", command: { type: "stopRound", round } });

const turnSteps = (turn: TurnView, view: GameView): Steps => {
  const steps = phaseSteps(turn, view);
  return turn.round === null ? steps : { ...steps, stop: stopStep(turn.round.id) };
};

const itemsIn = (segment: RoundKind, view: GameView) => {
  const turns = turnsToCome(view);
  if (needsFingers(segment) && turns > 0) return counted(turns, TURNS);
  // why: a lap that was stopped goes on where it was, and how much of it is left is not known here.
  if (segment === "poll") return "المواقف";
  if (segment === "mates") return counted(peopleAt(view), ROUND_ITEM[segment]);
  if (segment === "same") return counted(SAMES_PER_ROUND, ROUND_ITEM[segment]);
  if (isHuntKind(segment)) return counted(HUNTS_PER_ROUND, ROUND_ITEM[segment]);
  if (segment === "search") return counted(SEARCHES_PER_ROUND, ROUND_ITEM[segment]);
  if (segment === "dish") return counted(DISHES_PER_ROUND, ROUND_ITEM[segment]);
  const { quizCount, fastCount } = view.settings;
  const count = segment === "fast" ? fastCount : quizCount;
  return counted(isPuzzleKind(segment) ? PUZZLES_PER_ROUND : count, ROUND_ITEM[segment]);
};

const startStep = (segment: RoundKind, view: GameView, isAgain: boolean): Step => ({
  label: isAgain ? "جولة ثانية" : `ابدأ ${itemsIn(segment, view)}`,
  command: { type: "startRound" },
});

const HUNTING = { balloons: "البالونات طايرة…", whack: "الجلد شغّال…" } as const;

// why: with one phone the answers are said out loud, and there is no count of them to show.
const pollLabel = (view: GameView) => {
  if (isAlone(view)) return "جاوبت";
  return isOnOnePhone(view) ? "الكل جاوب" : "اعرض النتيجة";
};

const revealLabel = ({ segment, ask }: RoundView, view: GameView, isOpen: boolean) => {
  if (segment === "poll") return pollLabel(view);
  if (segment === "same") return "يكفي";
  if (ask.kind === "sure" && ask.step !== "out") return "اعرض السؤال";
  if (segment === "dish") return "اكشف الكلمة";
  if (segment === "search") return "اكشف الكلمات";
  if (!isHuntKind(segment)) return "اكشف الجواب";
  // why: nothing comes up yet while everyone reads what to hit, or while the phone is passed on.
  return isOpen ? HUNTING[segment] : "استعدوا…";
};

// why: while everyone reads how sure the others are, or looks at what to remember, nothing is there to close.
const isStillShowing = (ask: RoundView["ask"]) =>
  (ask.kind === "sure" && ask.step === "chosen") || (ask.kind === "recall" && ask.step === "looking");

const isTurnOnItsWay = ({ ask, queue }: RoundView, isOpen: boolean) =>
  !isOpen && "player" in ask && ask.player !== null && queue.length > 0;

// why: these are played right above the bar, and a finger that slips must not end them for everybody.
const TOUCHED_ABOVE: ReadonlySet<RoundKind> = new Set(["dish", "search"]);

const roundSteps = (round: RoundView, view: GameView, isOpen: boolean): Steps => {
  const { id, segment, ask } = round;
  const stop = stopStep(id);
  // why: where only hands go up there is nothing to close first.
  const isByHands = ask.kind === "same" && isOpen && ask.waiting.length === 0 && !ask.isClosing;
  const next = segment === "poll" && peopleAt(view) > 1 ? "مين يقول ليش؟" : "التالي";
  if (ask.isRevealed || isByHands) return { main: { label: next, command: { type: "next", ask: ask.id } }, stop };
  if (ask.kind === "mates" && ask.isUntold) {
    // why: whoever stepped out, or would rather not say, must not hold up the others.
    const pass: Step = { label: "تخطّ السؤال", command: { type: "passTurn", ask: ask.id } };
    return {
      main: { label: "اضغط الجواب", command: { type: "reveal", ask: ask.id }, isOff: true },
      others: [pass],
      stop,
    };
  }
  // why: what is hit comes up right above this button, and a finger that misses must not end it for everybody.
  const isOff = !isOpen || isHuntKind(segment) || isStillShowing(ask);
  const label = revealLabel(round, view, isOpen);
  const others: Step[] = isTurnOnItsWay(round, isOpen)
    ? [{ label: "غيّر اللاعب", command: { type: "passTurn", ask: ask.id } }]
    : [];
  const main: Step = { label, command: { type: "reveal", ask: ask.id }, isOff, isAsked: TOUCHED_ABOVE.has(segment) };
  return { main, others, stop };
};

// why: once the average is out nothing comes next by itself, and the host may still pick another segment.
const closingSteps = ({ id, count, isRevealed }: ClosingView): Steps =>
  isRevealed
    ? { main: null }
    : { main: { label: "اعرض التقييم", command: { type: "showMarks", evening: id }, isOff: count === 0 } };

const stepsOf = (view: GameView, isOpen: boolean): Steps => {
  const { segment, stage } = view;
  if (stage?.kind === "turn") return turnSteps(stage, view);
  if (stage?.kind === "closing") return closingSteps(stage);
  if (isPartyView(stage)) return partySteps(stage, view);
  if (stage?.kind === "round" && !stage.isOver) return roundSteps(stage, view, isOpen);
  if (isTalkDeck(segment)) return { main: drawStep("اسحب", null) };
  if (isPartyKind(segment)) return { main: { label: "ابدأ الجولة", command: { type: "startRound" } } };
  return { main: isRoundKind(segment) ? startStep(segment, view, stage !== null) : null };
};

// why: a lap that was cut goes on from here, and the button that begins a new one must not say so.
const withLap = (steps: Steps, view: GameView): Steps => {
  const { main } = steps;
  const isCut = view.laps.some(lap => lap.segment === view.segment && !isLapOn(view, lap));
  return main === null || !isCut ? steps : { ...steps, main: { ...main, label: "كمّلوا اللفّة" } };
};

// what: the next thing the host can do from here, with one smaller choice, and a way to stop a round.
export const stepsFor = (view: GameView, isOpen: boolean): Steps =>
  withPlan(withLap(stepsOf(view, isOpen), view), view);
