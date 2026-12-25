import { choosesAt, purseOf, sureOf } from "#game/asks/sure.ts";
import type { ChoiceAsk, Round, RoundKind, SureAsk } from "#game/types.ts";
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

const countsOf = ({ options, picks }: ChoiceAsk) =>
  options.map((_, option) => Object.values(picks).filter(pick => pick.option === option).length);

const withOptions = (
  ask: ChoiceAsk | SureAsk,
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
