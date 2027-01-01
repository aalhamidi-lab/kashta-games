import { shuffle } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { isTonight } from "#game/evening.ts";
import { atTable } from "#game/people.ts";
import { LONGEST_TITLES_MS, TITLE_MS } from "#game/rules.ts";
import type { Deed, Deeds, Title, Titles } from "#game/titles-types.ts";
import type { Context, Game, Outcome } from "#game/types.ts";

// why: what was done fewer times says nothing, and whoever leads in a few things gets the one that comes first here.
const LEAST: [Deed, number][] = [
  ["quran", 3],
  ["prophets", 2],
  ["religion", 2],
  ["history", 2],
  ["home", 3],
  ["world", 3],
  ["wild", 2],
  ["folk", 2],
  ["poetry", 2],
  ["general", 2],
  ["hidden", 1],
  ["fooled", 3],
  ["laugh", 3],
  ["tale", 2],
  ["sketch", 3],
  ["dial", 2],
  ["describe", 3],
  ["calm", 3],
  ["guessed", 3],
  ["talk", 1],
  ["sure", 2],
  ["mates", 3],
  ["first", 3],
  ["spotted", 2],
  ["search", 6],
  ["memory", 8],
  ["hunt", 10],
  ["dish", 3],
  ["word", 2],
  ["right", 3],
];

// why: one right answer is still worth a title of its own, and only the titles of the religion ask for more.
const ENOUGH_ONCE: readonly Deed[] = ["history", "home", "world", "wild", "folk", "poetry", "general"];

const TOPICS: ReadonlySet<Deed> = new Set<Deed>(["quran", "prophets", "religion", ...ENOUGH_ONCE]);

interface Player {
  person: string;
  deeds: Deeds;
}

const countOf = ({ deeds }: Player, deed: Deed) => deeds[deed] ?? 0;

const bestAt = (players: Player[], [deed, least]: [Deed, number]) => {
  const most = Math.max(0, ...players.map(player => countOf(player, deed)));
  const holders = most < least ? [] : players.filter(player => countOf(player, deed) === most);
  // why: a title that half of the table shares says nothing about any of them.
  return holders.length * 2 > players.length && players.length > 2 ? [] : holders;
};

const titleOf = ({ person, deeds }: Player, deed: Deed, isBest: boolean): Title => ({
  person,
  deed,
  isBest,
  nth: 0,
  count: deeds[deed] ?? 0,
});

// what: among the topics it is the one they knew the most of, and a tie goes to the one that comes first.
const strongest = (player: Player, deeds: Deed[]) => {
  const topics = deeds.filter(deed => TOPICS.has(deed));
  const most = Math.max(...topics.map(deed => countOf(player, deed)));
  return topics.find(deed => countOf(player, deed) === most) ?? deeds[0];
};

const bestTitles = (players: Player[]) => {
  const leads = LEAST.map(one => ({ deed: one[0], holders: bestAt(players, one) }));
  return players.flatMap(player => {
    const deed = strongest(
      player,
      leads.filter(({ holders }) => holders.includes(player)).map(lead => lead.deed)
    );
    return deed === undefined ? [] : [titleOf(player, deed, true)];
  });
};

// what: whoever is first in nothing is told what they did well all the same, and best something nobody else has.
const ownTitle = (player: Player, before: Title[]): Title => {
  const good = [
    ...LEAST.filter(([deed, least]) => countOf(player, deed) >= least).map(([deed]) => deed),
    ...ENOUGH_ONCE.filter(deed => countOf(player, deed) > 0),
  ];
  const fresh = good.filter(one => before.every(title => title.deed !== one));
  const deed = strongest(player, fresh) ?? good[0];
  if (deed !== undefined) return titleOf(player, deed, false);
  const nth = before.filter(title => title.deed === "joined" || title.deed === null).length;
  return countOf(player, "joined") > 0
    ? { ...titleOf(player, "joined", false), nth }
    : { person: player.person, deed: null, isBest: false, nth, count: 0 };
};

export const titlesFor = (players: Player[]): Title[] => {
  const given = bestTitles(players);
  const others = players.filter(({ person }) => given.every(title => title.person !== person));
  for (const player of others) given.push(ownTitle(player, given));
  return given;
};

export const openTitles = (game: Game, context: Context): Outcome => {
  const { now, random, newId } = context;
  const people = atTable(game);
  if (people.length < 2) return "needsTwoPlayers";
  const deeds = isTonight(game.diary.at, now) ? game.diary.of : {};
  const players = people.map(({ id }) => ({ person: id, deeds: deeds[id] ?? {} }));
  if (players.every(({ deeds: done }) => Object.values(done).every(count => count === 0))) return "nothingPlayed";
  const each = Math.min(TITLE_MS, Math.floor(LONGEST_TITLES_MS / people.length));
  const stage: Titles = {
    kind: "titles",
    id: newId(),
    opensAt: now,
    each,
    endsAt: now + each * people.length,
    isOut: false,
    given: shuffle(titlesFor(players), random),
  };
  return notePlayed({ ...game, segment: "titles", stage }, "titles", context);
};

// why: a host may not want to wait for the titles that are still to come.
export const showTitles = (game: Game, id: string): Outcome => {
  const { stage } = game;
  if (stage?.kind !== "titles" || stage.id !== id || stage.isOut) return "movedOn";
  return { ...game, stage: { ...stage, isOut: true } };
};

export const stepTitles = (game: Game, stage: Titles, { now }: Context): Game =>
  stage.isOut || now < stage.endsAt ? game : { ...game, stage: { ...stage, isOut: true } };
