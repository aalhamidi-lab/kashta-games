import { mayMiss } from "#game/excused.ts";
import { countedVotes, isCaught } from "#game/outsider.ts";
import { playsFor } from "#game/party-rights.ts";
import type { Outsider, Pair, Taboo, TabooCard } from "#game/party-types.ts";
import { describesOn, judgesFor, mustHandOver } from "#game/party.ts";
import { atTable, personOn } from "#game/people.ts";
import type { Actor, Context, Game } from "#game/types.ts";

export interface SecretCard {
  person: string;
  // why: whoever is out of it gets no word, and that is how they know.
  word: string | null;
}

export interface OutsiderView extends Pick<
  Outsider,
  "kind" | "id" | "topic" | "step" | "order" | "seen" | "pair" | "endsAt" | "hasLeft" | "gains"
> {
  total: number;
  turn: Pair | null;
  mine: SecretCard | null;
  held: SecretCard | null;
  // what: the people without a phone of their own who are played for on this one.
  guests: string[];
  voted: string[];
  outsider: string | null;
  votes: Record<string, string>;
  isCaught: boolean;
  options: string[];
  guess: number | null;
  word: string | null;
}

export interface TabooView extends Omit<Taboo, "card" | "cardAt" | "holder" | "queue"> {
  // why: only whoever describes and the judge may read it, and everyone else is still guessing.
  card: TabooCard | null;
  isDescribing: boolean;
  isJudging: boolean;
  // what: whoever describes lost their phone, and this one waits to be handed to them.
  mustHandOver: boolean;
  next: string | null;
  mayMiss: boolean;
}

const NOT_FOUND = { outsider: null, votes: {}, isCaught: false, options: [] };

const foundIn = (stage: Outsider) => ({
  outsider: stage.outsider,
  votes: Object.fromEntries(countedVotes(stage)),
  isCaught: isCaught(stage),
  options: stage.options,
});

export const outsiderView = (game: Game, stage: Outsider, actor: Actor, context: Context): OutsiderView => {
  const { kind, id, topic, step, order, seen, pair, endsAt, hasLeft, gains, outsider, word, open } = stage;
  const me = personOn(game, actor.device)?.id;
  const cardOf = (person: string): SecretCard => ({ person, word: person === outsider ? null : word });
  const isFound = step === "guessing" || step === "done";
  const here = atTable(game).filter(person => order.includes(person.id) && person.id !== me);
  return {
    ...{ kind, id, topic, step, order, seen, pair, endsAt, hasLeft, gains },
    total: stage.pairs.length,
    turn: step === "asking" ? (stage.pairs[pair] ?? null) : null,
    mine: me !== undefined && order.includes(me) ? cardOf(me) : null,
    held: open?.device === actor.device ? cardOf(open.person) : null,
    guests: here.filter(person => playsFor(game, actor, person.id, context)).map(person => person.id),
    voted: Object.keys(stage.votes),
    ...(isFound ? foundIn(stage) : NOT_FOUND),
    guess: stage.guess,
    word: step === "done" ? word : null,
  };
};

export const tabooView = (game: Game, stage: Taboo, actor: Actor, context: Context): TabooView => {
  const { card, cardAt: _, holder: __, queue, ...shown } = stage;
  const isDescribing = describesOn(game, stage, actor, context);
  const isJudging = judgesFor(game, stage, actor, context);
  const next = queue.find(id => atTable(game).some(person => person.id === id)) ?? null;
  return {
    ...shown,
    card: isDescribing || isJudging ? card : null,
    isDescribing,
    isJudging,
    mustHandOver: mustHandOver(game, stage, actor, context),
    next,
    mayMiss: mayMiss(game, stage.speaker, next === null, context),
  };
};
