import { personAt, personOn, phonesHere } from "#game/people.ts";
import type { Context, Game } from "#game/types.ts";

export const hereIn = (game: Game, { order }: { order: string[] }) =>
  order.filter(id => personAt(game, id) !== undefined);

// why: a phone that goes around needs as long as it needs, and then the host ends it.
export const endOf = (game: Game, people: string[], seconds: number, context: Context) => {
  const phones = new Set(phonesHere(game, context).map(({ id }) => id));
  return people.every(id => phones.has(id)) ? context.now + seconds * 1000 : null;
};

// why: a host who plays must not know the answers before the others, and whoever holds a phone that goes around may play.
export const hasReader = (game: Game, stage: { order: string[] }, context: Context) => {
  const { order } = stage;
  const phones = new Set(phonesHere(game, context).map(({ id }) => id));
  const isReader = (device: string) => context.present.has(device) && !playsIn(game, order, device);
  return hereIn(game, stage).every(id => phones.has(id)) && game.hosts.some(isReader);
};

export const playsIn = (game: Game, order: string[], device: string) =>
  order.includes(personOn(game, device)?.id ?? "");
