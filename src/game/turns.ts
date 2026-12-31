import { isHandedAround } from "#game/asks/in-turn.ts";
import { guestsHere } from "#game/boards.ts";
import { shuffle } from "#game/chance.ts";
import { isExcused } from "#game/excused.ts";
import { beginLap, isHandPart, lapPartIn, pay, spendTurn } from "#game/lap.ts";
import { atTable, award, isOnOnePhone } from "#game/people.ts";
import type { Award, Context, Game, Round, RoundKind } from "#game/types.ts";

const idsOf = (people: { id: string }[]) => people.map(({ id }) => id);

// why: a lap that was cut goes on with whoever is still to play, and a new one is for everyone.
export const turnsIn = (game: Game, segment: RoundKind, context: Context) => {
  const part = lapPartIn(segment);
  const lap = part === null ? undefined : game.laps[part];
  const here = idsOf(atTable(game));
  if (lap !== undefined) return shuffle(here, context.random).filter(id => !lap.had.includes(id));
  // why: somebody who plays alone has nobody to hand the phone to, and gets a whole round instead.
  return isOnOnePhone(game, context) && here.length > 1 ? shuffle(here, context.random) : [];
};

export const hadIn = (game: Game, segment: RoundKind) => {
  const part = lapPartIn(segment);
  if (part === null || !isHandPart(part)) return {};
  const had = (game.laps[part]?.had ?? []).filter(id => !isExcused(game, part, id));
  return Object.fromEntries(had.map(id => [id, 0]));
};

// why: everyone gets as many turns. Whoever comes in the middle plays at the end, and nobody waits for who left.
export const queueNow = (game: Game, { ask, queue, gains, segment }: Round, owner: string | null) => {
  const here = idsOf(atTable(game));
  const waiting = queue.filter(id => here.includes(id));
  if (owner === null) {
    // why: whoever got a phone while the board was on has just played on it with everyone.
    if (ask.isRevealed) return waiting;
    const guests = idsOf(guestsHere(game, segment));
    return [...waiting.filter(id => guests.includes(id)), ...guests.filter(id => !waiting.includes(id))];
  }
  const part = lapPartIn(segment);
  const isOwed = (id: string) => !(id in gains) && (part === null || !isExcused(game, part, id));
  return [...waiting, ...here.filter(id => id !== owner && !queue.includes(id) && isOwed(id))];
};

// what: whoever had their turn with this question, while others still have to get theirs.
const playersIn = (game: Game, { ask, queue, boards }: Round) => {
  const here = idsOf(atTable(game));
  if (isHandedAround(ask)) return here.length > 1 ? here.filter(id => id === ask.player) : [];
  return boards > 0 && queue.length > 0 ? here.filter(id => !queue.includes(id)) : [];
};

const membersOf = (game: Game, round: Round) => {
  const { ask, gains, queue } = round;
  if (!isHandedAround(ask)) return [...playersIn(game, round), ...queue];
  // why: the lap may have ended without somebody who came late, and nobody plays twice because of them.
  return idsOf(atTable(game)).filter(id => id === ask.player || !(id in gains));
};

// why: whoever played and took nothing has had their turn as well.
export const withPlayers = (game: Game, round: Round): Round => {
  const { ask, gains } = round;
  const players = isHandedAround(ask) ? [ask.player] : playersIn(game, round);
  return { ...round, gains: { ...Object.fromEntries(players.map(id => [id, 0])), ...gains } };
};

export const withLapFor = (game: Game, round: Round): Game => {
  const part = lapPartIn(round.segment);
  if (part === null) return game;
  return beginLap(game, part, { members: membersOf(game, round), terms: round.terms });
};

// what: gives the points of a question, which wait for as long as somebody has not had the same chance.
export const payBoard = (game: Game, round: Round, awards: Award[]): Game => {
  const part = lapPartIn(round.segment);
  const players = playersIn(game, round);
  if (part === null || !isHandPart(part) || players.length === 0) return award(game, awards);
  const played = players.reduce((now, id) => spendTurn(now, part, id), withLapFor(game, round));
  return pay(played, part, awards);
};
