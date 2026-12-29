import { playsFor } from "#game/party-rights.ts";
import type { Bomb } from "#game/party-types.ts";
import type { Actor, Context, Game } from "#game/types.ts";

export interface BombView extends Pick<
  Bomb,
  "kind" | "id" | "step" | "no" | "total" | "order" | "holder" | "turn" | "picked" | "passes" | "lost" | "gains"
> {
  question: { text: string; options: string[] } | null;
  // why: the right one shows only once a wrong one was pressed, and by then another question is on its way.
  right: number | null;
  isHolding: boolean;
}

export const bombView = (game: Game, stage: Bomb, actor: Actor, context: Context): BombView => {
  const { question, explodesAt: _, latestAt: _latest, thawsAt, ...shown } = stage;
  const isOut = thawsAt !== null || stage.step === "boom";
  return {
    ...shown,
    question: question && { text: question.text, options: question.options },
    right: isOut && question !== null ? question.right : null,
    isHolding: playsFor(game, actor, stage.holder, context),
  };
};
