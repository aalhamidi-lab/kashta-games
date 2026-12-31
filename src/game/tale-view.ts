import { mayMiss } from "#game/excused.ts";
import { playsFor } from "#game/party-rights.ts";
import type { Tale } from "#game/party-types.ts";
import { atTable, personOn } from "#game/people.ts";
import { mayCloseVoting } from "#game/tale.ts";
import type { Actor, Context, Game } from "#game/types.ts";

export interface TaleView extends Pick<
  Tale,
  "kind" | "id" | "step" | "no" | "total" | "teller" | "topic" | "endsAt" | "gains"
> {
  // what: whether this phone plays for whoever tells: their own, or a host's while theirs is not here.
  isTelling: boolean;
  // why: only on the teller's own phone, to remind them of what they chose.
  mine: boolean | null;
  guests: string[];
  voted: string[];
  // why: it leaves the server only when everyone has voted, not even for a host, who votes too.
  isTrue: boolean | null;
  votes: Record<string, boolean>;
  next: string | null;
  mayMiss: boolean;
  mayClose: boolean;
}

export const taleView = (game: Game, stage: Tale, actor: Actor, context: Context): TaleView => {
  const { kind, id, step, no, total, teller, topic, endsAt, gains, queue, isTrue, votes } = stage;
  const me = personOn(game, actor.device)?.id;
  const isShown = step === "shown";
  const guests = atTable(game).filter(
    person => ![me, teller].includes(person.id) && playsFor(game, actor, person.id, context)
  );
  const next = queue.find(one => atTable(game).some(person => person.id === one)) ?? null;
  return {
    ...{ kind, id, step, no, total, teller, topic, endsAt, gains },
    isTelling: playsFor(game, actor, teller, context),
    mine: me === teller ? isTrue : null,
    guests: guests.map(person => person.id),
    voted: Object.keys(votes),
    isTrue: isShown ? isTrue : null,
    votes: isShown ? votes : {},
    next,
    mayMiss: mayMiss(game, teller, next === null, context),
    mayClose: mayCloseVoting(game, stage),
  };
};
