import type { Command, GameView, OutsiderView, TabooView } from "#game/index.ts";

export interface Move {
  after: number;
  command: (now: number) => Command;
}

export const between = (least: number, most: number) => least + Math.random() * (most - least);
export const oneOf = (count: number) => Math.floor(Math.random() * count);

export const partyKey = (stage: OutsiderView | TabooView) =>
  stage.kind === "outsider"
    ? `${stage.id}-${stage.step}-${stage.pair}`
    : `${stage.id}-${stage.step}-${stage.no}-${stage.card?.id ?? ""}`;

// what: plays for its own person alone, reads its card, answers when it is asked, and votes as it likes.
export const outsiderMoves = ({ id: game, step, order, turn, pair, outsider, seen, voted, options }: OutsiderView) => {
  const movesOf = (me: string): Move[] => {
    if (step === "cards" && !seen.includes(me)) {
      return [{ after: between(2000, 5000), command: () => ({ type: "closeCard", game, person: me }) }];
    }
    if (step === "asking" && turn?.to === me) {
      return [{ after: between(7000, 11_000), command: () => ({ type: "nextPair", game, pair }) }];
    }
    if (step === "voting" && !voted.includes(me)) {
      const others = order.filter(one => one !== me);
      const suspect = others[oneOf(others.length)] ?? me;
      return [{ after: between(2000, 8000), command: () => ({ type: "vote", game, person: me, suspect }) }];
    }
    if (step !== "guessing" || outsider !== me) return [];
    const option = oneOf(options.length);
    return [{ after: between(4000, 8000), command: () => ({ type: "guessTopic", game, option }) }];
  };
  return movesOf;
};

export const tabooMoves = (
  { id: game, step, no, speaker, judge, card }: TabooView,
  { people, me }: GameView
): Move[] => {
  if (speaker !== me) return [];
  if (step === "ready") return [{ after: between(3000, 6000), command: () => ({ type: "describe", game, no }) }];
  if (step !== "talking" || card === null) return [];
  const guessers = people.filter(({ id, isGone }) => !isGone && id !== speaker && id !== judge);
  const person = guessers[oneOf(guessers.length)]?.id;
  const isPassed = person === undefined || oneOf(4) === 0;
  return [
    {
      after: between(5000, 9000),
      command: at =>
        isPassed ? { type: "passWord", game, card: card.id, at } : { type: "gotWord", game, card: card.id, person, at },
    },
  ];
};
