import { drawFresh, pickOne, shuffle } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { leanOn, withLeans } from "#game/leans.ts";
import type { Outsider, Pair } from "#game/party-types.ts";
import { atTable, award, personAt, phonesHere, withoutEmptySeats } from "#game/people.ts";
import {
  CAUGHT_POINTS,
  FEWEST_AT_PARTY,
  GUESS_SECONDS,
  KNOWN_POINTS,
  OUTSIDER_OPTIONS,
  SETTLE_MS,
  UNCAUGHT_POINTS,
  VOTE_SECONDS,
} from "#game/rules.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";

const onStage = (game: Game, stage: Outsider, change: Partial<Outsider>): Game => ({
  ...game,
  stage: { ...stage, ...change },
});

// why: in a ring everyone asks once and is asked once.
const newPairs = (order: string[], { random }: Context): Pair[] => {
  const ring = shuffle(order, random);
  return ring.flatMap((from, place) => {
    const to = ring[(place + 1) % ring.length];
    return to === undefined ? [] : [{ from, to }];
  });
};

export const startOutsider = (game: Game, context: Context): Outcome => {
  const table = withoutEmptySeats(game);
  const order = atTable(table).map(({ id }) => id);
  if (order.length < FEWEST_AT_PARTY) return "needsThreePlayers";

  const { bank, random, newId } = context;
  const words = bank.outsiders.flatMap(({ id, topic, words: all, level }) =>
    all.map((word, place) => ({ id: `${id}:${place}`, topic, word, all, level }))
  );
  const drawn = drawFresh({ items: words, used: game.used.outsiders, level: game.settings.level, random });
  // why: here chance is the whole game. If everyone had to be it once, the last one would be known to all.
  const outsider = pickOne(order, random);
  if (drawn === null || outsider === undefined) return "nothingLeft";

  const { topic, word, all } = drawn.item;
  const others = shuffle(
    all.filter(other => other !== word),
    random
  ).slice(0, OUTSIDER_OPTIONS - 1);
  const stage: Outsider = {
    kind: "outsider",
    id: newId(),
    topic,
    word,
    options: shuffle([word, ...others], random),
    outsider,
    order,
    step: "cards",
    seen: [],
    open: null,
    pairs: newPairs(order, context),
    pair: 0,
    endsAt: null,
    votes: {},
    leans: {},
    guess: null,
    hasLeft: false,
    gains: {},
  };
  return { ...table, used: { ...table.used, outsiders: drawn.used }, stage };
};

const hereIn = (game: Game, { order }: Outsider) => order.filter(id => personAt(game, id) !== undefined);

const areOnPhones = (game: Game, people: string[], context: Context) => {
  const phones = new Set(phonesHere(game, context).map(({ id }) => id));
  return people.every(id => phones.has(id));
};

const toVoting = (game: Game, stage: Outsider, context: Context) => {
  // why: a phone that goes around needs as long as it needs, and then the host ends it.
  const isTimed = areOnPhones(game, hereIn(game, stage), context);
  return onStage(game, stage, {
    step: "voting",
    open: null,
    endsAt: isTimed ? context.now + VOTE_SECONDS * 1000 : null,
  });
};

const toGuessing = (game: Game, stage: Outsider, context: Context) => {
  const isTimed = areOnPhones(game, [stage.outsider], context);
  const endsAt = isTimed ? context.now + GUESS_SECONDS * 1000 : null;
  return onStage(notePlayed(game, "outsider", context), stage, {
    ...withLeans(stage),
    step: "guessing",
    open: null,
    endsAt,
  });
};

// why: whoever is out votes too, to stay hidden, and that vote does not count.
export const countedVotes = ({ votes, outsider }: Outsider) =>
  Object.entries(votes).filter(([voter]) => voter !== outsider);

export const isCaught = (stage: Outsider) => {
  const votes = countedVotes(stage).map(([, suspect]) => suspect);
  const votesFor = (id: string) => votes.filter(suspect => suspect === id).length;
  const against = votesFor(stage.outsider);
  return against > 0 && stage.order.every(id => id === stage.outsider || votesFor(id) < against);
};

const awardsOf = (stage: Outsider): Award[] => {
  const { outsider, word, options, guess } = stage;
  const votes = countedVotes(stage);
  const catchers = votes.filter(([, suspect]) => suspect === outsider);
  const forHiding = votes.length > 0 && !isCaught(stage) ? UNCAUGHT_POINTS : 0;
  const forKnowing = guess !== null && options[guess] === word ? KNOWN_POINTS : 0;
  const forOutsider = { person: outsider, points: forHiding + forKnowing };
  return [
    ...catchers.map(([person]) => ({ person, points: CAUGHT_POINTS })),
    ...(forOutsider.points > 0 ? [forOutsider] : []),
  ];
};

const finish = (game: Game, stage: Outsider, guess: number | null): Game => {
  const done: Outsider = { ...stage, step: "done", guess, endsAt: null };
  const awards = awardsOf(done).filter(({ person }) => personAt(game, person) !== undefined);
  return award({ ...game, stage: done }, awards);
};

export const openCard = (game: Game, stage: Outsider, person: string, device: string): Outcome => {
  if (stage.step !== "cards" || !stage.order.includes(person) || stage.seen.includes(person)) return "movedOn";
  return onStage(game, stage, { open: { person, device } });
};

export const closeCard = (game: Game, stage: Outsider, person: string): Outcome => {
  if (stage.step !== "cards" || !stage.order.includes(person) || stage.seen.includes(person)) return "movedOn";
  return onStage(game, stage, {
    open: stage.open?.person === person ? null : stage.open,
    seen: [...stage.seen, person],
  });
};

export const nextPair = (game: Game, stage: Outsider, pair: number): Outcome =>
  stage.step === "asking" && stage.pair === pair && pair < stage.pairs.length
    ? onStage(game, stage, { pair: pair + 1 })
    : "movedOn";

export const askMore = (game: Game, stage: Outsider, context: Context): Outcome =>
  stage.step === "asking" && stage.pair >= stage.pairs.length
    ? onStage(game, stage, { pairs: [...stage.pairs, ...newPairs(hereIn(game, stage), context)] })
    : "movedOn";

export const vote = (game: Game, stage: Outsider, voter: string, suspect: string): Outcome => {
  if (stage.step !== "voting") return "late";
  if (voter in stage.votes) return "alreadyAnswered";
  if (voter === suspect || !stage.order.includes(voter) || !stage.order.includes(suspect)) return "movedOn";
  return onStage(game, stage, { votes: { ...stage.votes, [voter]: suspect } });
};

export const leanVote = (game: Game, stage: Outsider, voter: string, suspect: string): Outcome =>
  leanOn(stage, [voter, suspect], vote(game, stage, voter, suspect), change => onStage(game, stage, change));

export const guessTopic = (game: Game, stage: Outsider, option: number): Outcome =>
  stage.step === "guessing" && option < stage.options.length ? finish(game, stage, option) : "movedOn";

// what: the host goes on without waiting for the rest.
export const pushOutsider = (game: Game, stage: Outsider, context: Context): Outcome => {
  switch (stage.step) {
    case "cards":
      return onStage(game, stage, { step: "asking", open: null });
    case "asking":
      return toVoting(game, stage, context);
    case "voting":
      return toGuessing(game, stage, context);
    case "guessing":
      return finish(game, stage, null);
    case "done":
      return "movedOn";
  }
};

const whenLate = (game: Game, stage: Outsider, context: Context) =>
  stage.step === "voting" ? toGuessing(game, stage, context) : finish(game, stage, null);

const isLate = ({ endsAt }: Outsider, { now }: Context) => endsAt !== null && now >= endsAt + SETTLE_MS;

const toAsking = (game: Game, stage: Outsider) => onStage(game, stage, { step: "asking", open: null });

const pastBrokenPair = (game: Game, stage: Outsider, here: string[]) => {
  const pair = stage.pairs[stage.pair];
  const isBroken = pair !== undefined && !(here.includes(pair.from) && here.includes(pair.to));
  return isBroken ? onStage(game, stage, { pair: stage.pair + 1 }) : game;
};

export const stepOutsider = (game: Game, stage: Outsider, context: Context): Game => {
  const here = hereIn(game, stage);
  const { step, seen, votes, outsider } = stage;
  if (step === "done") return game;
  // why: without the one who was out there is nobody left to find, and the others are told who it was.
  if (!here.includes(outsider))
    return finish(game, { ...stage, open: null, votes: {}, leans: {}, hasLeft: true }, null);
  if (step === "cards") return here.every(id => seen.includes(id)) ? toAsking(game, stage) : game;
  if (step === "asking") return pastBrokenPair(game, stage, here);
  if (step === "voting" && here.every(id => id in votes)) return toGuessing(game, stage, context);
  return isLate(stage, context) ? whenLate(game, stage, context) : game;
};

export const outsiderWake = ({ endsAt }: Outsider) => (endsAt === null ? null : endsAt + SETTLE_MS);
