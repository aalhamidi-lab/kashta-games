import { isCookGone, isDishOver, isTried, turnStart, withNextCook, withTry } from "#game/asks/dish.ts";
import { personAt, personOn, phonesHere } from "#game/people.ts";
import { close, runningRound, withAsk } from "#game/round.ts";
import { SETTLE_MS, TASTE_MS } from "#game/rules.ts";
import { tapTime } from "#game/tap-time.ts";
import type { Actor, Context, DishAsk, Game, Outcome, Round } from "#game/types.ts";
import { takeLetterTurn } from "#game/whose-letter.ts";

// why: whoever has no phone says the letter out loud, and the host presses it for them.
export const canCook = (game: Game, { cook }: DishAsk, actor: Actor, context: Context) => {
  if (cook === null || personAt(game, cook) === undefined) return false;
  if (personOn(game, actor.device)?.id === cook) return true;
  return actor.isHost && !phonesHere(game, context).some(({ id }) => id === cook);
};

const endTurn = (game: Game, round: Round, ask: DishAsk, context: Context): Game => {
  const { now } = context;
  const counted = ask.cook === null ? game : takeLetterTurn(game, ask.cook, context);
  if (isDishOver(ask)) return close(counted, { ...round, ask }, now, context);
  return withAsk(counted, round, withNextCook(counted, ask, now + TASTE_MS, context));
};

interface LetterTap {
  ask: string;
  letter: string;
  at: number;
}

export const pickLetter = (game: Game, actor: Actor, tap: LetterTap, context: Context): Outcome => {
  const round = runningRound(game);
  if (round?.ask.id !== tap.ask || round.ask.kind !== "dish" || round.ask.closedAt !== null) return "late";

  const { ask } = round;
  if (!canCook(game, ask, actor, context)) return "notYourTurn";
  const at = tapTime(tap.at, context.now);
  if (at < turnStart(ask)) return "tooEarly";
  if (at > ask.endsAt) return "late";
  return isTried(ask, tap.letter) ? "alreadyAnswered" : endTurn(game, round, withTry(ask, tap.letter), context);
};

export const stepDish = (game: Game, round: Round, ask: DishAsk, context: Context): Game => {
  const { now } = context;
  // why: whoever leaves on their turn salts nothing, and the one after them starts at once.
  if (isCookGone(game, ask) && ask.next !== null) {
    return withAsk(game, round, withNextCook(game, ask, Math.max(now, ask.opensAt), context));
  }
  // why: a letter pressed in the last moment may still be on its way.
  return now >= ask.endsAt + SETTLE_MS ? endTurn(game, round, withTry(ask, null), context) : game;
};
