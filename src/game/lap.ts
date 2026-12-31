import { shuffle, type Random } from "#game/chance.ts";
import { partsAs, withFewest, withPart } from "#game/parts.ts";
import { atTable, award, personAt, withPerson } from "#game/people.ts";
import { FULL_POINTS } from "#game/rules.ts";
import type { Award, Game, Lap, LapPart, Outcome, Part, Segment } from "#game/types.ts";

// why: in each of these segments one person at a time has a chance to earn that the others do not have.
export const LAPS: readonly { segment: Segment; part: LapPart }[] = [
  { segment: "talk", part: "talk" },
  { segment: "story", part: "story" },
  { segment: "wisdom", part: "wisdom" },
  { segment: "poll", part: "poll" },
  { segment: "taboo", part: "describe" },
  { segment: "tale", part: "tale" },
  { segment: "mates", part: "mates" },
];

export const lapPartIn = (segment: Segment) => LAPS.find(lap => lap.segment === segment)?.part ?? null;

export const isLapPart = (part: Part): part is LapPart => LAPS.some(lap => lap.part === part);

export const withLap = (game: Game, part: LapPart, lap: Lap | undefined): Game => ({
  ...game,
  laps: { ...game.laps, [part]: lap },
});

// why: whoever comes later gets a turn as well, but the points of the others do not wait for it.
const newLap = (game: Game, part: LapPart, opener: string): Lap => {
  const before = personAt(game, opener)?.parts[part] ?? 0;
  const members = atTable(game).filter(({ parts }) => parts[part] <= before);
  return { members: members.map(({ id }) => id), had: [], first: null };
};

// what: this person has had their chance in the lap: they took it, did not want it, or are not here.
export const countIn = (game: Game, part: Part, person: string): Game => {
  if (!isLapPart(part)) return game;
  const { members, had, first } = game.laps[part] ?? newLap(game, part, person);
  const lap = { members, had: [...new Set([...had, person])], first: first === person ? null : first };
  // why: a new lap waits for everyone again, so it must not say of anyone that they were not here.
  const excused = game.laps[part] === undefined ? game.excused.filter(one => one.part !== part) : game.excused;
  return withLap({ ...game, excused }, part, lap);
};

export const notExcused = (game: Game, part: Part, person: string): Game =>
  game.excused.some(one => one.part === part && one.person === person)
    ? { ...game, excused: game.excused.filter(one => one.part !== part || one.person !== person) }
    : game;

export const spendTurn = (game: Game, part: Part, person: string): Game =>
  withPart(
    countIn(notExcused(withPerson(game, person, { isPassed: false }), part, person), part, person),
    person,
    part
  );

// why: whoever was cut off while they talked or were rated has not had their turn, and is the first to be called again.
export const returnTurn = (game: Game, part: Part, person: string): Game => {
  const back = withPart(game, person, part, -1);
  const lap = isLapPart(part) ? game.laps[part] : undefined;
  if (!isLapPart(part) || lap === undefined) return back;
  return withLap(back, part, { ...lap, had: lap.had.filter(id => id !== person), first: person });
};

interface Playing {
  part: Part;
  person: string;
}

// why: a turn is still being played until its points are given, and it can be cut off until then.
export const playingNow = ({ stage }: Game): Playing | null => {
  switch (stage?.kind) {
    case "turn":
      return stage.phase === "talking" || stage.phase === "rating" ? { part: stage.deck, person: stage.speaker } : null;
    case "taboo":
      return stage.step === "talking" ? { part: "describe", person: stage.speaker } : null;
    case "tale":
      return stage.step === "telling" || stage.step === "voting" ? { part: "tale", person: stage.teller } : null;
    default:
      return null;
  }
};

export const waitingIn = (game: Game, part: LapPart) => {
  const lap = game.laps[part];
  if (lap === undefined) return [];
  const playing = playingNow(game);
  const isOwed = (id: string) => !lap.had.includes(id) || (playing?.part === part && playing.person === id);
  return lap.members.filter(id => personAt(game, id) !== undefined && isOwed(id));
};

// why: whoever earned first must not be ahead of people who never got their chance, so these points wait.
export const pay = (game: Game, part: Part, awards: Award[]): Game => {
  if (!isLapPart(part) || game.laps[part] === undefined) return award(game, awards);
  return award(
    game,
    awards.map(one => ({ ...one, lap: part }))
  );
};

// what: the host gives points by hand, and says which question they are for when they are for one.
export const payByHand = (game: Game, person: string, ask: string | undefined): Outcome => {
  if (personAt(game, person) === undefined) return "unknownPerson";
  const { stage } = game;
  const part = stage?.kind === "round" && stage.ask.id === ask ? lapPartIn(stage.segment) : null;
  const paid = [{ person, points: FULL_POINTS, ask }];
  return part === null ? award(game, paid) : pay(game, part, paid);
};

export const heldBy = ({ ledger }: Game, person: string) =>
  ledger.reduce((sum, one) => (one.person === person && one.lap !== undefined ? sum + one.points : sum), 0);

// why: a round that goes on where it was cut shows what everyone earned in the whole lap when it ends.
export const heldIn = ({ ledger }: Game, part: LapPart | null) =>
  ledger
    .filter(({ lap }) => lap !== undefined && lap === part)
    .reduce<Record<string, number>>((sums, { person, points }) => {
      sums[person] = (sums[person] ?? 0) + points;
      return sums;
    }, {});

// why: a round has one name from its first question to its results, whoever is being rated in between.
export const playName = ({ segment, stage }: Game) => {
  const id = stage?.kind === "turn" ? (stage.round?.id ?? stage.id) : stage?.id;
  return `${segment} ${id ?? ""}`;
};

const settle = (game: Game, part: LapPart): Game => {
  const fixed = game.ledger.filter(({ lap }) => lap === part);
  const people = game.people.map(person => {
    const points = fixed.filter(one => one.person === person.id).reduce((sum, one) => sum + one.points, 0);
    return points === 0 ? person : { ...person, points: Math.round((person.points + points) * 10) / 10 };
  });
  const ledger = game.ledger.map(({ lap, ...one }) => (lap === undefined || lap === part ? one : { ...one, lap }));
  const finishedLap = {
    part,
    hasPoints: fixed.length > 0,
    here: atTable(game).map(({ id }) => id),
    during: playName(game),
  };
  return withLap({ ...game, people, ledger, finishedLap }, part, undefined);
};

export const settleLaps = (game: Game): Game =>
  LAPS.reduce(
    (now, { part }) => (now.laps[part] !== undefined && waitingIn(now, part).length === 0 ? settle(now, part) : now),
    game
  );

export interface OpenLap {
  segment: Segment;
  waiting: string[];
}

export const openLaps = (game: Game): OpenLap[] =>
  LAPS.filter(({ part }) => game.ledger.some(({ lap }) => lap === part)).map(({ segment, part }) => ({
    segment,
    waiting: waitingIn(game, part),
  }));

export const queueFor = (game: Game, part: LapPart, random: Random) => {
  const { had = [], first = null } = game.laps[part] ?? {};
  const due = shuffle(
    withFewest(atTable(game), partsAs(part)).map(({ id }) => id),
    random
  );
  const rank = (id: string) => {
    if (id === first) return 0;
    return had.includes(id) ? 2 : 1;
  };
  return due.sort((a, b) => rank(a) - rank(b));
};
