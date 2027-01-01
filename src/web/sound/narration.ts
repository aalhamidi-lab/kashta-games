import type { GameView, OutsiderView, PersonView, RoundKind, RoundView, Segment, StageView } from "#game/index.ts";
import { SCRIPT, type Moment } from "#web/sound/narrator-script.ts";
import { isWithoutFaces } from "#web/stage/plain-faces.ts";
import { hasEnded } from "#web/table/has-ended.ts";
import { isPartyView, type PartyView } from "#web/table/party-view.ts";

export interface Line {
  moment: Moment;
  // what: how long the effects of the same moment sound before it.
  wait: number;
}

const AFTER_PAGE_MS = 500;
const AFTER_VERDICT_MS = 1000;
const AFTER_DRUM_MS = 1500;
const AFTER_APPLAUSE_MS = 2600;
const FEW = 3;

const isSaid = (segment: Segment): segment is Exclude<Segment, "idle" | "verse" | "prophet"> => segment in SCRIPT;

// why: in these alone a question has one right answer, and everyone gives theirs on a phone.
const HAS_RIGHT: ReadonlySet<RoundKind> = new Set<RoundKind>(["quiz", "fast", "word", "line", "land", "sure", "globe"]);

// why: around one phone the answers are said aloud, and the host is still to give the points.
const canJudge = (segment: RoundKind, table: PersonView[], isOnePhone: boolean) =>
  table.length >= FEW && HAS_RIGHT.has(segment) && !isOnePhone;

const verdictOn = ({ segment, ask }: RoundView, { people, isOnePhone }: GameView): Moment | null => {
  const table = people.filter(({ isGone }) => !isGone);
  if (!canJudge(segment, table, isOnePhone)) return null;
  const right = new Set(ask.awards.filter(({ points }) => points > 0).map(({ person }) => person));
  if (table.every(({ id }) => right.has(id))) return "allRight";
  return right.size === 0 && ask.done.length >= FEW ? "noneRight" : null;
};

const roundLine = (before: RoundView, after: RoundView, view: GameView): Line | null => {
  const isOut = after.ask.isRevealed && !(before.ask.id === after.ask.id && before.ask.isRevealed);
  const moment = isOut ? verdictOn(after, view) : null;
  return moment === null ? null : { moment, wait: AFTER_VERDICT_MS };
};

const outsiderMoment = ({ step, hasLeft, isCaught }: OutsiderView): Moment | null => {
  if (hasLeft || step !== "guessing") return null;
  return isCaught ? "caught" : "escaped";
};

const partyMoment = (stage: PartyView): Moment | null => {
  switch (stage.kind) {
    case "bomb":
      return stage.step === "boom" ? "boom" : null;
    case "bluff":
      return stage.step === "shown" ? "shown" : null;
    case "outsider":
      return outsiderMoment(stage);
    case "taboo":
    case "funny":
    case "tale":
    case "sketch":
    case "dial":
      return null;
  }
};

const partyLine = (before: PartyView, after: PartyView): Line | null => {
  const moment = before.step === after.step ? null : partyMoment(after);
  return moment === null ? null : { moment, wait: AFTER_DRUM_MS };
};

const lineWithin = (first: StageView, next: StageView, view: GameView): Line | null => {
  if (first.kind === "round" && next.kind === "round") return roundLine(first, next, view);
  return isPartyView(first) && isPartyView(next) ? partyLine(first, next) : null;
};

const isQuiet = (stage: StageView) =>
  stage.kind === "closing" ||
  stage.kind === "titles" ||
  (stage.kind === "round" && (!isSaid(stage.segment) || isWithoutFaces(stage.ask)));

const stageLine = (before: GameView, after: GameView): Line | null => {
  const [first, next] = [before.stage, after.stage];
  if (first === null || next === null || isQuiet(next)) return null;
  if (hasEnded(next) && !hasEnded(first)) return { moment: "over", wait: AFTER_APPLAUSE_MS };
  return first.id === next.id ? lineWithin(first, next, after) : null;
};

const count = ({ people }: GameView) => people.filter(({ isGone }) => !isGone).length;

// what: what the narrator says about what has just changed. Beside verses, prophets and hadith there is only silence.
export const lineBetween = (before: GameView, after: GameView): Line | null => {
  const { segment, stage } = after;
  if (segment !== before.segment) return isSaid(segment) ? { moment: segment, wait: AFTER_PAGE_MS } : null;
  const isFirstGuest = segment === "idle" && stage === null && count(before) === 1 && count(after) === 2;
  return isFirstGuest ? { moment: "welcome", wait: AFTER_PAGE_MS } : stageLine(before, after);
};

const stepOf = ({ stage }: GameView) => {
  if (stage?.kind === "round") return `${stage.id} ${stage.ask.id} ${stage.ask.isRevealed} ${stage.isOver}`;
  return isPartyView(stage) ? `${stage.id} ${stage.step}` : (stage?.kind ?? "");
};

// why: a line that has not begun is dropped once the screens have moved on.
export const sceneOf = (view: GameView) => `${view.segment} ${stepOf(view)}`;
