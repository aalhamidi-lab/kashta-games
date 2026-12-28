import { hasHitAll } from "#game/asks/hunt.ts";
import { isHandedAround } from "#game/asks/in-turn.ts";
import { hasFoundAll } from "#game/asks/search.ts";
import { isOutOfTries } from "#game/asks/word.ts";
import { atTable, personAt, personOn, phonesHere } from "#game/people.ts";
import type { Actor, Ask, Context, Game, Person } from "#game/types.ts";

// what: whether this person has nothing left to do on this question.
export const isDone = (ask: Ask, person: string) => {
  switch (ask.kind) {
    case "choice":
    case "clue":
    case "recall":
    case "globe":
    case "mates":
      return person in ask.picks;
    case "sure":
      return person in (ask.step === "choosing" ? ask.sure : ask.picks);
    case "word":
      return person in ask.solved || isOutOfTries(ask, person);
    case "line":
    case "land":
      return person in ask.tried;
    case "dish":
      return false;
    case "same":
      return person in ask.said;
    case "balloons":
    case "whack":
      return hasHitAll(ask, person);
    case "search":
      return hasFoundAll(ask, person);
  }
};

// why: whoever has no phone plays on the host's, and what they get is theirs and not the host's.
export const playerOn = (game: Game, ask: Ask, actor: Actor, context: Context): Person | undefined => {
  const own = personOn(game, actor.device);
  if (!isHandedAround(ask) || own?.id === ask.player) return own;
  const hasOwnPhone = phonesHere(game, context).some(({ id }) => id === ask.player);
  return actor.isHost && !hasOwnPhone ? personAt(game, ask.player) : undefined;
};

// what: whoever this question waits for: everyone whose phone is here, or the one whose turn it is.
export const playersOf = (game: Game, ask: Ask, context: Context) => {
  // why: where everyone guesses out loud there is no phone to wait for.
  if (ask.kind === "mates" && ask.isAloud) return [];
  // why: one letter ends a turn and not the word, so nobody here is ever done.
  if (ask.kind === "dish") return [];
  return isHandedAround(ask) ? atTable(game).filter(({ id }) => id === ask.player) : phonesHere(game, context);
};

export const waitingFor = (game: Game, ask: Ask, context: Context) =>
  playersOf(game, ask, context).filter(({ id }) => !isDone(ask, id));

// why: whoever has no phone of their own plays on a host's, so there the hosts' phones are the ones to hear from.
const phonesOf = ({ hosts }: Game, { device }: Person, { present }: Context) =>
  device !== null && present.has(device) ? [device] : hosts.filter(host => present.has(host) || hosts.length === 1);

// why: an earlier tap may still be on its way until every phone that could send one has said that it has none.
export const isNothingOnItsWay = (game: Game, ask: Ask, context: Context) => {
  const { settled } = context;
  const players = playersOf(game, ask, context);
  if (settled.ask !== ask.id || players.length === 0) return false;
  return waitingFor(game, ask, context).every(person =>
    phonesOf(game, person, context).every(device => settled.devices.has(device))
  );
};

export const isEveryoneIn = (game: Game, ask: Ask, context: Context) =>
  playersOf(game, ask, context).length > 0 && waitingFor(game, ask, context).length === 0;
