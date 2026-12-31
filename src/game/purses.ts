import { isHandedAround } from "#game/asks/in-turn.ts";
import { playersOf } from "#game/players.ts";
import { START_PURSE } from "#game/rules.ts";
import type { Context, Game, Round, SureAsk } from "#game/types.ts";

const isYetToPlay = ({ queue }: Round, ask: SureAsk, person: string) =>
  person in ask.sure || (isHandedAround(ask) && queue.includes(person));

// why: what everyone starts with is paid with their first result, and shown from the start, or a loser seems to win.
export const purseAhead = (game: Game, person: string, context: Context) => {
  const { stage } = game;
  if (stage?.kind !== "round" || stage.isOver || stage.ask.kind !== "sure") return 0;
  const { ask, gains } = stage;
  if (person in gains) return 0;
  const isAsked = ask.step !== "out" && playersOf(game, ask, context).some(({ id }) => id === person);
  return isAsked || isYetToPlay(stage, ask, person) ? START_PURSE : 0;
};
