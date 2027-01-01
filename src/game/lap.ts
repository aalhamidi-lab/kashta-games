import { clueWorth } from "#game/asks/clue.ts";
import { wordWorth } from "#game/asks/word.ts";
import { shuffle, type Random } from "#game/chance.ts";
import type { Level } from "#game/ladder.ts";
import { partsAs, withFewest, withPart } from "#game/parts.ts";
import type { Dial, Sketch } from "#game/party-types.ts";
import { atTable, award, personAt, withPerson } from "#game/people.ts";
import { FULL_POINTS } from "#game/rules.ts";
import type { Award, Game, HandPart, Lap, LapPart, Outcome, Part, Segment } from "#game/types.ts";

// why: in each of these segments one person at a time has a chance to earn that the others do not have.
const HAND_PARTS: readonly HandPart[] = ["balloons", "whack", "globe", "sure", "search"];

export const LAPS: readonly { segment: Segment; part: LapPart }[] = [
  { segment: "talk", part: "talk" },
  { segment: "story", part: "story" },
  { segment: "wisdom", part: "wisdom" },
  { segment: "poll", part: "poll" },
  { segment: "taboo", part: "describe" },
  { segment: "tale", part: "tale" },
  { segment: "sketch", part: "sketch" },
  { segment: "dial", part: "dial" },
  { segment: "mates", part: "mates" },
  ...HAND_PARTS.map(part => ({ segment: part, part })),
];

export const lapPartIn = (segment: Segment) => LAPS.find(lap => lap.segment === segment)?.part ?? null;

export const isHandPart = (part: LapPart): part is HandPart => HAND_PARTS.some(one => one === part);

export const isLapPart = (part: Part | LapPart): part is LapPart => LAPS.some(lap => lap.part === part);

export const withLap = (game: Game, part: LapPart, lap: Lap | undefined): Game => ({
  ...game,
  laps: { ...game.laps, [part]: lap },
});

// why: whoever comes later gets a turn as well, but the points of the others do not wait for it.
const newLap = (game: Game, part: LapPart, opener: string): Lap => {
  const count = partsAs(part);
  const sitting = personAt(game, opener);
  const before = sitting === undefined ? 0 : count(sitting);
  const members = atTable(game).filter(person => count(person) <= before);
  return { members: members.map(({ id }) => id), had: [], first: null };
};

export const beginLap = (game: Game, part: LapPart, { members, terms }: Pick<Lap, "members" | "terms">): Game => {
  const open = game.laps[part];
  if (open !== undefined) return open.terms ? game : withLap(game, part, { ...open, terms });
  return withLap(game, part, { members, had: [], first: null, terms });
};

// what: this person has had their chance in the lap: they took it, did not want it, or are not here.
export const countIn = (game: Game, part: Part | LapPart, person: string): Game => {
  if (!isLapPart(part)) return game;
  const { had, first, ...before } = game.laps[part] ?? newLap(game, part, person);
  const lap = { ...before, had: [...new Set([...had, person])], first: first === person ? null : first };
  // why: a new lap waits for everyone again, so it must not say of anyone that they were not here.
  const excused = game.laps[part] === undefined ? game.excused.filter(one => one.part !== part) : game.excused;
  return withLap({ ...game, excused }, part, lap);
};

export const withNobodyExcused = (game: Game, part: LapPart): Game =>
  game.laps[part] === undefined ? { ...game, excused: game.excused.filter(one => one.part !== part) } : game;

export const notExcused = (game: Game, part: Part | LapPart, person: string): Game =>
  game.excused.some(one => one.part === part && one.person === person)
    ? { ...game, excused: game.excused.filter(one => one.part !== part || one.person !== person) }
    : game;

export const spendTurn = (game: Game, part: Part | LapPart, person: string): Game =>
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

const craftPlaying = (stage: Sketch | Dial): Playing | null => {
  if (stage.step === "ready" || stage.step === "shown" || stage.step === "over") return null;
  return stage.kind === "sketch" ? { part: "sketch", person: stage.artist } : { part: "dial", person: stage.giver };
};

// why: a turn is still being played until its points are given, and it can be cut off until then.
export const playingNow = ({ stage }: Game): Playing | null => {
  switch (stage?.kind) {
    case "turn":
      return stage.phase === "talking" || stage.phase === "rating" ? { part: stage.deck, person: stage.speaker } : null;
    case "taboo":
      return stage.step === "talking" ? { part: "describe", person: stage.speaker } : null;
    case "tale":
      return stage.step === "telling" || stage.step === "voting" ? { part: "tale", person: stage.teller } : null;
    case "sketch":
    case "dial":
      return craftPlaying(stage);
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
export const pay = (game: Game, part: Part | LapPart, awards: Award[]): Game => {
  if (!isLapPart(part) || game.laps[part] === undefined) return award(game, awards);
  return award(
    game,
    awards.map(one => ({ ...one, lap: part }))
  );
};

// why: the screen says what an answer is worth right now, and whoever says it out loud gets no more and no less.
const worthByHand = ({ stage }: Game, id: string | undefined) => {
  if (stage?.kind !== "round" || stage.ask.id !== id) return FULL_POINTS;
  const { ask } = stage;
  if (ask.kind === "word") return wordWorth(ask.shown);
  return ask.kind === "clue" ? clueWorth(ask.shown) : FULL_POINTS;
};

// what: the host gives points by hand, and says which question they are for when they are for one.
export const payByHand = (game: Game, person: string, ask: string | undefined): Outcome => {
  if (personAt(game, person) === undefined) return "unknownPerson";
  const { stage } = game;
  const part = stage?.kind === "round" && stage.ask.id === ask ? lapPartIn(stage.segment) : null;
  const paid = [{ person, points: worthByHand(game, ask), ask }];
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
  const sums = heldIn(game, part);
  const people = game.people.map(person => {
    const points = sums[person.id] ?? 0;
    return points === 0 ? person : { ...person, points: Math.round((person.points + points) * 10) / 10 };
  });
  const ledger = game.ledger.map(({ lap, ...one }) => (lap === undefined || lap === part ? one : { ...one, lap }));
  const during = playName(game);
  // why: a round may hold several laps, and at its end everyone hears of the points of all of them.
  const hadPoints = game.finishedLap?.during === during && game.finishedLap.hasPoints;
  const finishedLap = {
    part,
    hasPoints: hadPoints || Object.values(sums).some(points => points > 0),
    here: atTable(game).map(({ id }) => id),
    during,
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
  hasPoints: boolean;
  // why: a host who picks another level in between has to read that the rest of the lap stays as it was.
  terms: { level: Level } | null;
}

// why: a lap without points holds nobody back, but whoever stands on its page wants to know that it is not over.
export const openLaps = (game: Game): OpenLap[] =>
  LAPS.map(({ segment, part }) => {
    const terms = game.laps[part]?.terms;
    return {
      segment,
      waiting: waitingIn(game, part),
      hasPoints: game.ledger.some(({ lap }) => lap === part),
      terms: terms ? { level: terms.level } : null,
    };
  }).filter(({ segment, waiting, hasPoints }) => hasPoints || (segment === game.segment && waiting.length > 0));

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
