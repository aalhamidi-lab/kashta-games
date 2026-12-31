import { isHandedAround } from "#game/asks/in-turn.ts";
import { playersOf } from "#game/players.ts";
import { START_PURSE } from "#game/rules.ts";
import type { Context, Game } from "#game/types.ts";

// why: what everyone starts with is paid with their first result, and shown from the start, or a loser seems to win.
export const purseAhead = (game: Game, person: string, context: Context) => {
  const { stage } = game;
  if (stage?.kind !== "round" || stage.isOver || stage.ask.kind !== "sure") return 0;
  const { ask, gains, queue } = stage;
  // why: in a lap nothing counts before everyone has played, so nobody is shown points for a turn that is still to come.
  if (person in gains || (isHandedAround(ask) && queue.length + Object.keys(gains).length > 0)) return 0;
  const isAsked = ask.step !== "out" && playersOf(game, ask, context).some(({ id }) => id === person);
  return isAsked || person in ask.sure ? START_PURSE : 0;
};
