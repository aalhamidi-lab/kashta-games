import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh } from "#game/chance.ts";
import { phonesHere } from "#game/people.ts";
import { SAME_SECONDS } from "#game/rules.ts";
import type { Context, Game, SameAsk } from "#game/types.ts";

const MOST_PAIRS = 4;
const HOUR = 3600;

// what: everyone who said that it is them as well, in the order they said it.
export const alikeIn = ({ said }: SameAsk) =>
  Object.entries(said)
    .filter(([, { isMe }]) => isMe)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person]) => person);

const earlierIn = ({ stage }: Game, no: number) =>
  no > 0 && stage?.kind === "round" && stage.ask.kind === "same" ? [...stage.ask.before, alikeIn(stage.ask)] : [];

export const newSame = (game: Game, no: number, context: Context): NewAsk | null => {
  const { bank, random, newId } = context;
  const drawn = drawFresh({ items: bank.habits, used: game.used.habits, random });
  if (drawn === null) return null;

  return {
    used: { ...game.used, habits: drawn.used },
    ask: {
      ...UNTIMED,
      kind: "same",
      id: newId(),
      text: drawn.item.text,
      said: {},
      before: earlierIn(game, no),
    },
    // why: hands go up in the room when there are no phones, and only the host knows when they have been counted.
    seconds: phonesHere(game, context).length > 0 ? SAME_SECONDS : HOUR,
  };
};

interface Bond {
  pair: string[];
  times: number;
  closeness: number;
}

const EXACT = 1000;

// why: what few said brings two closer than what everyone said, and with many people that settles most ties.
const bondsIn = (people: string[]): Bond[] =>
  people.flatMap((one, place) =>
    people
      .slice(place + 1)
      .map(other => ({ pair: [one, other].sort(), times: 1, closeness: Math.round(EXACT / people.length) }))
  );

export interface Twins {
  times: number;
  pairs: string[][];
}

// what: the two who said it together most often, or every such pair when nothing tells them apart.
export const twinsIn = (ask: SameAsk): Twins => {
  const bonds = new Map<string, Bond>();
  for (const { pair, times, closeness } of [...ask.before, alikeIn(ask)].flatMap(bondsIn)) {
    const key = pair.join(" ");
    const earlier = bonds.get(key);
    bonds.set(key, {
      pair,
      times: times + (earlier?.times ?? 0),
      closeness: closeness + (earlier?.closeness ?? 0),
    });
  }
  const all = [...bonds.values()];
  const most = Math.max(0, ...all.map(({ times }) => times));
  const often = all.filter(({ times }) => times === most);
  const closest = Math.max(0, ...often.map(({ closeness }) => closeness));
  const pairs = often.filter(({ closeness }) => closeness === closest).map(({ pair }) => pair);
  return { times: most, pairs: pairs.slice(0, MOST_PAIRS) };
};
