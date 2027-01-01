import { rightPicks } from "#game/asks/choice.ts";
import { hitsOf } from "#game/asks/hunt.ts";
import { pointsForAim } from "#game/dial.ts";
import { isCaught } from "#game/outsider.ts";
import type { Bluff, Funny, Outsider, PartyStage, Taboo, Tale } from "#game/party-types.ts";
import { HIGH_RATING, SURE_POINTS } from "#game/rules.ts";
import type { Deed } from "#game/titles-types.ts";
import { topicOf } from "#game/topics.ts";
import type { Ask, ChoiceAsk, DishAsk, Game, RecallAsk, Segment, SureAsk, Turn, WordAsk } from "#game/types.ts";

export interface Done {
  person: string;
  deed: Deed;
  count: number;
}

const MOST_SURE = Math.max(...SURE_POINTS);

const once = (deed: Deed, people: readonly string[]): Done[] => people.map(person => ({ person, deed, count: 1 }));

const keysWhere = <T>(all: Record<string, T>, isIt: (one: T) => boolean) =>
  Object.entries(all).flatMap(([person, one]) => (isIt(one) ? [person] : []));

const onTopic = (category: string, knew: string[]): Done[] => {
  const topic = topicOf(category);
  return topic === undefined ? [] : once(topic, knew);
};

// why: nobody is the fastest in a verse, and whoever knows it has a title of its own.
const inChoice = (game: Game, ask: ChoiceAsk, segment: Segment): Done[] => {
  if (segment === "poll") return once("joined", Object.keys(ask.picks));
  const right = rightPicks(ask).map(({ person }) => person);
  // why: around one phone the host presses for everyone, and whoever is pressed first was not faster.
  const isRace = !game.isOnePhone && Object.keys(ask.picks).length > 1;
  return [
    ...once("joined", Object.keys(ask.picks)),
    ...onTopic(ask.category, right),
    ...(segment === "verse" ? [] : [...once("right", right), ...once("first", isRace ? right.slice(0, 1) : [])]),
  ];
};

const inSure = ({ picks, right, sure, category }: SureAsk): Done[] => {
  const knew = keysWhere(picks, ({ option }) => option === right);
  return [
    ...once("joined", Object.keys(picks)),
    ...onTopic(category, knew),
    ...once("right", knew),
    ...once(
      "sure",
      knew.filter(person => sure[person] === MOST_SURE)
    ),
  ];
};

const inWord = ({ solved, tries }: WordAsk): Done[] => [
  ...once("joined", [...new Set([...Object.keys(tries), ...Object.keys(solved)])]),
  ...once("word", Object.keys(solved)),
];

const inDish = ({ tries }: DishAsk): Done[] => {
  const people = new Set(tries.flatMap(({ person }) => (person === null ? [] : [person])));
  const rightOf = (who: string) => tries.filter(({ person, isRight }) => person === who && isRight).length;
  return [...people].flatMap(person => [
    { person, deed: "joined", count: 1 },
    { person, deed: "dish", count: rightOf(person) },
  ]);
};

const inRecall = ({ picks, seen }: RecallAsk): Done[] =>
  Object.entries(picks).flatMap(([person, { options }]) => [
    { person, deed: "joined", count: 1 },
    { person, deed: "memory", count: options.filter(option => seen.includes(option)).length },
  ]);

const inTiles = (tried: Record<string, { isRight: boolean }>, topic: Deed): Done[] => {
  const knew = keysWhere(tried, ({ isRight }) => isRight);
  return [...once("joined", Object.keys(tried)), ...once(topic, knew), ...once("right", knew)];
};

export const inAsk = (game: Game, ask: Ask, segment: Segment): Done[] => {
  switch (ask.kind) {
    case "choice":
      return inChoice(game, ask, segment);
    case "sure":
      return inSure(ask);
    case "word":
      return inWord(ask);
    case "dish":
      return inDish(ask);
    case "line":
      return inTiles(ask.tried, "poetry");
    case "land":
      return inTiles(ask.tried, "home");
    case "recall":
      return inRecall(ask);
    case "search":
      return Object.entries(ask.found).flatMap(([person, words]) => [
        { person, deed: "joined", count: 1 },
        { person, deed: "search", count: words.length },
      ]);
    case "balloons":
    case "whack":
      return Object.keys(ask.hits).flatMap(person => [
        { person, deed: "joined", count: 1 },
        { person, deed: "hunt", count: hitsOf(ask, person).filter(({ isRight }) => isRight).length },
      ]);
    case "globe":
      return [
        ...once("joined", Object.keys(ask.picks)),
        ...once(
          "world",
          keysWhere(ask.picks, ({ country }) => country === ask.country)
        ),
      ];
    case "mates": {
      const guesses = Object.keys(ask.picks).filter(person => person !== ask.about);
      return [
        ...once("joined", Object.keys(ask.picks)),
        ...once(
          "mates",
          guesses.filter(person => ask.picks[person]?.option === ask.right)
        ),
      ];
    }
    case "same":
      return once("joined", Object.keys(ask.said));
    case "clue":
      return [
        ...once("joined", Object.keys(ask.picks)),
        ...once(
          "prophets",
          keysWhere(ask.picks, ({ option }) => option === ask.right)
        ),
      ];
  }
};

const inOutsider = (stage: Outsider): Done[] => {
  const votes = Object.entries(stage.votes);
  const spotted = votes.filter(([, suspect]) => suspect === stage.outsider).map(([person]) => person);
  const isHidden = votes.length > 0 && !stage.hasLeft && !isCaught(stage);
  return [
    ...once("joined", stage.order),
    ...once(
      "spotted",
      spotted.filter(person => person !== stage.outsider)
    ),
    ...once("hidden", isHidden ? [stage.outsider] : []),
  ];
};

const inTaboo = ({ said, speaker }: Taboo): Done[] => {
  const got = said.filter(({ result }) => result === "got");
  const people = got.flatMap(({ by }) => (by === null ? [] : [by]));
  return [
    { person: speaker, deed: "joined", count: 1 },
    { person: speaker, deed: "describe", count: got.length },
    ...once("guessed", people),
  ];
};

const votesFor = ({ votes, answers }: Bluff | Funny, person: string) => {
  const own = new Set(answers.flatMap(({ id, authors }) => (authors.includes(person) ? [id] : [])));
  return Object.entries(votes).filter(([voter, vote]) => voter !== person && own.has(vote)).length;
};

const inBluff = (stage: Bluff): Done[] => {
  const truth = stage.answers.find(({ kind }) => kind === "true")?.id;
  return [
    ...once("joined", Object.keys(stage.lies)),
    ...once(
      "spotted",
      keysWhere(stage.votes, vote => vote === truth)
    ),
    ...stage.order.map((person): Done => ({ person, deed: "fooled", count: votesFor(stage, person) })),
  ];
};

const inTale = ({ votes, teller, isTrue }: Tale): Done[] => {
  const right = keysWhere(votes, vote => vote === isTrue);
  const wrong = Object.keys(votes).length - right.length;
  return [
    ...once("joined", [teller, ...Object.keys(votes)]),
    ...once("spotted", right),
    { person: teller, deed: "tale", count: wrong },
  ];
};

export const inParty = (stage: PartyStage): Done[] => {
  switch (stage.kind) {
    case "outsider":
      return inOutsider(stage);
    case "taboo":
      return inTaboo(stage);
    case "bomb":
      return [
        ...once("joined", stage.order),
        ...Object.entries(stage.passes).map(([person, count]): Done => ({ person, deed: "calm", count })),
      ];
    case "bluff":
      return inBluff(stage);
    case "funny":
      return [
        ...once("joined", Object.keys(stage.endings)),
        ...stage.order.map((person): Done => ({ person, deed: "laugh", count: votesFor(stage, person) })),
      ];
    case "tale":
      return inTale(stage);
    case "sketch": {
      const knew = Object.keys(stage.found);
      return [...once("joined", [stage.artist, ...knew]), { person: stage.artist, deed: "sketch", count: knew.length }];
    }
    case "dial":
      return [
        ...once("joined", [stage.giver, ...Object.keys(stage.aims)]),
        ...once(
          "dial",
          keysWhere(stage.aims, place => pointsForAim(stage.target, place) > 0)
        ),
      ];
  }
};

export const inTurn = ({ deck, speaker, score }: Turn): Done[] => {
  if (score === null || deck === "hello" || deck === "kind") return [];
  return [
    { person: speaker, deed: "joined", count: 1 },
    { person: speaker, deed: "talk", count: score >= HIGH_RATING ? 1 : 0 },
  ];
};
