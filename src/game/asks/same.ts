import { UNTIMED, type NewAsk } from "#game/asks/new-ask.ts";
import { drawFresh } from "#game/chance.ts";
import { phonesHere } from "#game/people.ts";
import { SAME_SECONDS } from "#game/rules.ts";
import type { Context, Game, SameAsk } from "#game/types.ts";

const MOST_GROUPS = 4;
const MOST_SHARED = 2;
const HOUR = 3600;

export const alikeIn = ({ said }: SameAsk) =>
  Object.entries(said)
    .filter(([, { isMe }]) => isMe)
    .sort(([, a], [, b]) => a.at - b.at)
    .map(([person]) => person);

const toldIn = (ask: SameAsk) => ({ text: ask.text, alike: alikeIn(ask) });

const earlierIn = ({ stage }: Game, no: number) =>
  no > 0 && stage?.kind === "round" && stage.ask.kind === "same" ? [...stage.ask.before, toldIn(stage.ask)] : [];

export const newSame = (game: Game, no: number, context: Context): NewAsk | null => {
  const { bank, random, newId } = context;
  const drawn = drawFresh({ items: bank.habits, used: game.used.habits, level: game.settings.level, random });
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
  groups: string[][];
  // what: sentences that everyone in the one group said, those that few others said first.
  shared: string[];
}

const isWhole = (group: string[], pairs: string[][]) =>
  pairs.filter(([one = ""]) => group.includes(one)).length === (group.length * (group.length - 1)) / 2;

// why: three who always agree are one group of three, and not three pairs.
const groupsIn = (pairs: string[][]) => {
  let groups: string[][] = [];
  for (const pair of pairs) {
    const touched = groups.filter(group => group.some(person => pair.includes(person)));
    groups = [...groups.filter(group => !touched.includes(group)), [...new Set([...touched.flat(), ...pair])]];
  }
  return groups.every(group => isWhole(group, pairs)) ? groups : pairs;
};

const sharedBy = (group: string[], told: SameAsk["before"]) =>
  told
    .filter(({ alike }) => group.every(person => alike.includes(person)))
    .sort((a, b) => a.alike.length - b.alike.length)
    .slice(0, MOST_SHARED)
    .map(({ text }) => text);

// what: those who said it together most often, or every such group when nothing tells them apart.
export const twinsIn = (ask: SameAsk): Twins => {
  const told = [...ask.before, toldIn(ask)];
  const bonds = new Map<string, Bond>();
  for (const { pair, times, closeness } of told.flatMap(({ alike }) => bondsIn(alike))) {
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
  const groups = groupsIn(often.filter(({ closeness }) => closeness === closest).map(({ pair }) => pair));
  const [only = [], ...others] = groups;
  return { times: most, groups: groups.slice(0, MOST_GROUPS), shared: others.length > 0 ? [] : sharedBy(only, told) };
};
