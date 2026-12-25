import { clueWorth } from "#game/asks/clue.ts";
import { isUntold } from "#game/asks/mates.ts";
import { choosesAt, purseOf, sureOf } from "#game/asks/sure.ts";
import type { Actor, ChoiceAsk, ClueAsk, MatesAsk, MazeAsk, Round, RoundKind, SureAsk } from "#game/types.ts";
import type { AskViewBase } from "#game/view-base.ts";

export interface OptionsView extends AskViewBase {
  category: string;
  text: string;
  options: string[];
  mine: number | null;
  isMineRight: boolean | null;
  right: number | null;
  reference: string;
  counts: number[] | null;
}

export interface ChoiceView extends OptionsView {
  kind: "choice";
}

export interface SureView extends OptionsView {
  kind: "sure";
  player: string | null;
  canPlay: boolean;
  step: SureAsk["step"];
  choosesAt: number;
  // what: how many points this phone plays for, and below it the same for everyone once nobody can change it.
  mySure: number | null;
  sure: Record<string, number> | null;
  purses: Record<string, number>;
}

export interface ClueView extends OptionsView {
  kind: "clue";
  clues: string[];
  total: number;
  worth: number;
}

export interface MazeView extends OptionsView, Pick<MazeAsk, "grid" | "start" | "words" | "scorpions"> {
  kind: "maze";
  date: number | null;
}

export interface MatesView extends OptionsView {
  kind: "mates";
  about: string;
  isAloud: boolean;
  // what: whether the guesses are in and it only has to be said, and whether this phone may say it.
  isUntold: boolean;
  canTell: boolean;
  guesses: Record<string, number>;
}

const countsOf = ({ options, picks }: ChoiceAsk) =>
  options.map((_, option) => Object.values(picks).filter(pick => pick.option === option).length);

const withOptions = (
  ask: ChoiceAsk | SureAsk | MatesAsk | ClueAsk | MazeAsk,
  me: string | null,
  isJudged: boolean
): Omit<OptionsView, keyof AskViewBase> => {
  const { category, text, options, right, reference, isRevealed } = ask;
  const mine = me === null ? null : (ask.picks[me]?.option ?? null);
  return {
    category,
    text,
    options,
    mine,
    isMineRight: isJudged && mine !== null && right !== null ? mine === right : null,
    right: isRevealed ? right : null,
    reference: isRevealed ? reference : "",
    counts: isRevealed && ask.kind === "choice" && right === null ? countsOf(ask) : null,
  };
};

// why: only the race tells a phone at once whether it was right. The quiz keeps it for the reveal, or it would spread.
export const choiceView = (ask: ChoiceAsk, segment: RoundKind, me: string | null, base: AskViewBase): ChoiceView => ({
  ...base,
  ...withOptions(ask, me, ask.isRevealed || segment === "fast"),
  kind: "choice",
});

// why: a clue that is not out yet stays out of here, or a curious phone would read it first.
export const clueView = (ask: ClueAsk, me: string | null, base: AskViewBase): ClueView => {
  const shown = ask.isRevealed ? ask.clues.length : ask.shown;
  return {
    ...base,
    ...withOptions(ask, me, ask.isRevealed),
    kind: "clue",
    clues: ask.clues.slice(0, shown),
    total: ask.clues.length,
    worth: clueWorth(ask.shown),
  };
};

// why: the date is on the board only for whoever named the last saying right.
export const mazeView = (ask: MazeAsk, me: string | null, base: AskViewBase): MazeView => ({
  ...base,
  ...withOptions(ask, me, ask.isRevealed),
  kind: "maze",
  grid: ask.grid,
  start: ask.start,
  words: ask.words,
  scorpions: ask.scorpions,
  date: me !== null && ask.fed.includes(me) ? ask.date : null,
});

// why: the question stays out of here until everyone has said how sure they are, or a curious phone would know it first.
export const sureView = (round: Round, ask: SureAsk, player: string | null, base: AskViewBase): SureView => {
  const { step, sure, isRevealed } = ask;
  const everyone = [...new Set([...Object.keys(sure), ...base.done, ...base.waiting])];
  const hidden = step === "out" ? {} : { text: "", options: [] };
  const said = player === null ? null : (sure[player] ?? null);
  return {
    ...base,
    ...withOptions(ask, player, isRevealed),
    ...hidden,
    kind: "sure",
    player: ask.player,
    canPlay: player !== null,
    step,
    choosesAt: choosesAt(ask),
    mySure: step === "choosing" || player === null ? said : sureOf(ask, player),
    sure: step === "choosing" ? null : Object.fromEntries(everyone.map(id => [id, sureOf(ask, id)])),
    purses: Object.fromEntries(everyone.map(id => [id, purseOf(round, id)])),
  };
};

interface Viewer {
  actor: Actor;
  me: string | null;
}

export const matesView = (ask: MatesAsk, { actor, me }: Viewer, base: AskViewBase): MatesView => {
  const { about, isAloud, isRevealed, picks } = ask;
  const guesses = Object.entries(picks).filter(([person]) => person !== about);
  const untold = isUntold(ask);
  return {
    ...base,
    ...withOptions(ask, me, isRevealed && me !== about),
    kind: "mates",
    about,
    isAloud,
    isUntold: untold,
    canTell: untold && (actor.isHost || me === about),
    guesses: isRevealed ? Object.fromEntries(guesses.map(([person, { option }]) => [person, option])) : {},
  };
};
