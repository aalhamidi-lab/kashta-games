import {
  boardsFor,
  hasBoards,
  isHuntKind,
  isPartyKind,
  isPuzzleKind,
  isRoundKind,
  isTalkDeck,
  needsFingers,
  PUZZLES_PER_ROUND,
  DISHES_PER_ROUND,
  SAMES_PER_ROUND,
  type ClosingView,
  type GameView,
  type RoundKind,
  type RoundView,
  type Titles,
  type TurnView,
} from "#game/index.ts";
import { counted, TURNS } from "#web/copy/arabic.ts";
import { ROUND_ITEM } from "#web/copy/segments.ts";
import { againSteps, isCutHere } from "#web/host/again-steps.ts";
import { partySteps } from "#web/host/party-steps.ts";
import { nextIn, withPlan } from "#web/host/planned-step.ts";
import { skipSteps } from "#web/host/skip-steps.ts";
import type { Step, Steps } from "#web/host/step.ts";
import { isAlone, turnsToCome } from "#web/table/one-phone.ts";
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

const otherSpeaker = (turn: TurnView, view: GameView): Step[] => {
  const { id, deck, left, isLast, mayMiss, speaker } = turn;
  if (peopleAt(view) < 2) return [];
  if (ONCE_EACH.has(deck) && left === 1) {
    return [{ label: "خلّصنا", command: { type: "segment", segment: deck } }];
  }
  return skipSteps(drawStep("غيّر المتكلم", id), { stage: id, person: speaker, mayMiss, isLast });
};

const nextTurnStep = ({ id, left, round }: TurnView): Step | null => {
  if (round !== null)
    return { label: left > 0 ? "الموقف الجاي" : "النتائج", command: { type: "next", ask: round.ask } };
  if (left > 0) return drawStep("اللي بعده", id);
  return null;
};

const doneSteps = (turn: TurnView, view: GameView): Steps => {
  const main = nextTurnStep(turn);
  if (main !== null || ONCE_EACH.has(turn.deck)) return { main };
  const { label, command } = drawStep("لفّة ثانية", turn.id);
  return againSteps(view, label, command);
};

const readySteps = (turn: TurnView, view: GameView): Steps => {
  const { id, deck, isChanged } = turn;
  // why: whoever could change their card again and again would be looking for one instead of talking.
  const isStuck = deck === "hello" && isChanged;
  const topics: Step[] =
    isStuck || deck === "poll" ? [] : [{ label: TOPIC[deck], command: { type: "changeTopic", turn: id } }];
  return {
    main: { label: "ابدأ", command: { type: "begin", turn: id } },
    others: [...topics, ...otherSpeaker(turn, view)],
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
          isOff: !turn.mayClose,
          // why: it shows up right where the talk was ended, and a second press there would throw the turn away.
          isAsked: raters.length === 0,
        },
      };
    case "done":
      return doneSteps(turn, view);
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
  if (hasBoards(segment)) return counted(boardsFor(segment), ROUND_ITEM[segment]);
  if (segment === "dish") return counted(DISHES_PER_ROUND, ROUND_ITEM[segment]);
  const { quizCount, fastCount } = view.settings;
  const count = segment === "fast" ? fastCount : quizCount;
  return counted(isPuzzleKind(segment) ? PUZZLES_PER_ROUND : count, ROUND_ITEM[segment]);
};

const startSteps = (segment: RoundKind, view: GameView): Steps => {
  const command = { type: "startRound" } as const;
  if (view.stage === null) return { main: { label: `ابدأ ${itemsIn(segment, view)}`, command } };
  const isInTurn = needsFingers(segment) && turnsToCome(view) > 0;
  const isLap = segment === "poll" || segment === "mates" || isInTurn;
  return isLap ? againSteps(view, "جولة ثانية", command) : { main: { label: "جولة ثانية", command } };
};

const HUNTING = { balloons: "البالونات طايرة…", whack: "الجلد شغّال…" } as const;

// why: with one phone the answers are said out loud, and there is no count of them to show.
const pollLabel = (view: GameView) => {
  if (isAlone(view)) return "جاوبت";
  return view.isOnePhone ? "الكل جاوب" : "اعرض النتيجة";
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

// why: only until the phone has arrived can the turn go to somebody else.
const turnChanges = ({ id, ask, queue, mayMiss }: RoundView, view: GameView, isOpen: boolean): Step[] => {
  const person = "player" in ask ? ask.player : null;
  if (isOpen || person === null || isAlone(view)) return [];
  const change: Step = { label: "غيّر اللاعب", command: { type: "passTurn", ask: ask.id } };
  return skipSteps(change, { stage: id, person, mayMiss, isLast: queue.length === 0 });
};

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
  const others = turnChanges(round, view, isOpen);
  const main: Step = { label, command: { type: "reveal", ask: ask.id }, isOff, isAsked: TOUCHED_ABOVE.has(segment) };
  return { main, others, stop };
};

// why: once the average is out nothing comes next by itself, and the host may still pick another segment.
const closingSteps = ({ id, count, isRevealed }: ClosingView): Steps =>
  isRevealed
    ? { main: null }
    : { main: { label: "اعرض التقييم", command: { type: "showMarks", evening: id }, isOff: count === 0 } };

// why: where an evening was mixed the next segment comes by itself, and otherwise the crowning follows the titles.
const titlesSteps = ({ id, isOut }: Titles, view: GameView): Steps => {
  if (!isOut) return { main: { label: "اعرضها كلها", command: { type: "showTitles", titles: id } } };
  const crown: Step = { label: "التتويج", command: { type: "segment", segment: "closing" } };
  return { main: nextIn(view) === undefined ? crown : null };
};

const stepsOf = (view: GameView, isOpen: boolean): Steps => {
  const { segment, stage } = view;
  if (stage?.kind === "turn") return turnSteps(stage, view);
  if (stage?.kind === "closing") return closingSteps(stage);
  if (stage?.kind === "titles") return titlesSteps(stage, view);
  if (segment === "titles") return { main: { label: "وزّع الألقاب", command: { type: "startRound" } } };
  if (isPartyView(stage)) return partySteps(stage, view);
  if (stage?.kind === "round" && !stage.isOver) return roundSteps(stage, view, isOpen);
  if (isTalkDeck(segment)) return { main: drawStep("اسحب", null) };
  if (isPartyKind(segment)) return { main: { label: "ابدأ الجولة", command: { type: "startRound" } } };
  return isRoundKind(segment) ? startSteps(segment, view) : { main: null };
};

// why: a lap that was cut goes on from here, and the button that begins a new one must not say so.
const withLap = (steps: Steps, view: GameView): Steps => {
  const { main } = steps;
  return main === null || !isCutHere(view) ? steps : { ...steps, main: { ...main, label: "كمّلوا اللفّة" } };
};

// what: the next thing the host can do from here, with one smaller choice, and a way to stop a round.
export const stepsFor = (view: GameView, isOpen: boolean): Steps =>
  withPlan(withLap(stepsOf(view, isOpen), view), view);
