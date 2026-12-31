import { pickOne } from "#game/chance.ts";
import { partsOnArrival } from "#game/parts.ts";
import { FACES, MAX_NAME, takesTurns } from "#game/rules.ts";
import { isSameText, tidyName } from "#game/same-text.ts";
import type { Award, Context, Game, Outcome, Person, Round, Turn } from "#game/types.ts";

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

export const average = (values: number[]) =>
  oneDecimal(values.reduce((total, value) => total + value, 0) / values.length);

// what: the mark in the middle, or halfway between the two in the middle.
export const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return average(sorted.slice(Math.ceil(sorted.length / 2) - 1, Math.floor(sorted.length / 2) + 1));
};

export const atTable = (game: Game) => game.people.filter(person => !person.isGone);

export const personAt = (game: Game, id: string) => atTable(game).find(person => person.id === id);

export const personOn = (game: Game, device: string) => atTable(game).find(person => person.device === device);

export const phonesHere = (game: Game, { present }: Context) =>
  atTable(game).filter(({ device }) => device !== null && present.has(device));

export const withoutPhone = (game: Game) => atTable(game).filter(({ device }) => device === null);

// why: a phone that goes around is there for the whole table, and a second one that is here ends that.
export const isOnOnePhone = (game: Game, context: Context) =>
  takesTurns(withoutPhone(game).length, phonesHere(game, context).length);

export const withPerson = (game: Game, id: string, change: Partial<Person>): Game => ({
  ...game,
  people: game.people.map(person => (person.id === id ? { ...person, ...change } : person)),
});

const freeFace = (game: Game, random: Context["random"]) => {
  const taken = new Set(atTable(game).map(({ face }) => face));
  const faces = Array.from({ length: FACES }, (_, face) => face);
  const free = faces.filter(face => !taken.has(face));
  return pickOne(free.length > 0 ? free : faces, random) ?? 0;
};

interface Newcomer {
  name: string;
  device: string | null;
  isReturning: boolean;
}

const isAway = ({ device }: Person, { connected }: Context) => device === null || !connected.has(device);

const takeSeat = (game: Game, newcomer: Newcomer, sitting: Person, context: Context): Outcome => {
  const canBeThem = newcomer.device !== null && isAway(sitting, context);
  if (!canBeThem) return "nameTaken";
  return newcomer.isReturning ? withPerson(game, sitting.id, { device: newcomer.device }) : "nameAway";
};

// why: a turn that is drawn is as good as taken, or a newcomer would end up two introductions behind.
const withDrawnTurn = ({ stage }: Game, people: Person[]) => {
  const speaker = stage?.kind === "turn" && stage.deck === "hello" && stage.phase === "ready" ? stage.speaker : null;
  return people.map(person =>
    person.id === speaker ? { ...person, parts: { ...person.parts, hello: person.parts.hello + 1 } } : person
  );
};

const newSeat = (game: Game, { name, device }: Newcomer, context: Context): Game => {
  const people = withDrawnTurn(game, atTable(game));
  const leftBefore = game.people.find(person => person.isGone && isSameText(person.name, name));
  if (leftBefore !== undefined) {
    const parts = partsOnArrival(people, leftBefore.parts);
    return withPerson(game, leftBefore.id, { name, device, parts, isGone: false });
  }

  const seat = { name, device, face: freeFace(game, context.random), parts: partsOnArrival(people) };
  const person: Person = { ...seat, id: context.newId(), isGone: false, isPassed: false, points: 0 };
  return { ...game, people: [...game.people, person] };
};

export const sit = (game: Game, newcomer: Newcomer, context: Context): Outcome => {
  const name = tidyName(newcomer.name).slice(0, MAX_NAME);
  if (name === "") return "nameEmpty";
  if (newcomer.device !== null && isDismissed(game, newcomer.device)) return "dismissed";
  if (newcomer.device !== null && personOn(game, newcomer.device) !== undefined) return "alreadySeated";

  const people = atTable(game);
  const sitting = people.find(person => isSameText(person.name, name));
  if (sitting !== undefined) return takeSeat(game, newcomer, sitting, context);
  return people.length < game.settings.seats ? newSeat(game, { ...newcomer, name }, context) : "tableFull";
};

const turnOf = ({ stage }: Game, id: string): Turn | null =>
  stage?.kind === "turn" && stage.phase !== "done" && stage.speaker === id ? stage : null;

export const leave = (game: Game, id: string): Outcome => {
  if (personAt(game, id) === undefined) return "unknownPerson";

  const left = withPerson(game, id, { isGone: true, device: null });
  const turn = turnOf(game, id);
  // why: a round goes on without whoever has left, and someone else is called about the same answer.
  return turn === null ? left : { ...left, stage: turn.round };
};

const MOST_DISMISSED = 50;

// why: whoever the host sends out has the link in hand, and would be back at the table a second later.
export const dismiss = (game: Game, id: string): Outcome => {
  const person = personAt(game, id);
  const left = leave(game, id);
  if (typeof left === "string" || person === undefined) return left;
  const { device, name } = person;
  if (device === null || game.hosts.includes(device)) return left;
  return { ...left, dismissed: [...game.dismissed, { id, name, device }].slice(-MOST_DISMISSED) };
};

export const letBack = (game: Game, id: string): Outcome => ({
  ...game,
  dismissed: game.dismissed.filter(person => person.id !== id),
});

export const isDismissed = (game: Game, device: string) => game.dismissed.some(person => person.device === device);

// why: a person who left keeps their row while they have points, even points that do not count yet.
export const withoutEmptySeats = (game: Game): Game => ({
  ...game,
  people: game.people.filter(
    ({ id, isGone, points }) => !isGone || points !== 0 || game.ledger.some(one => one.person === id && one.lap)
  ),
});

export const chooseFace = (game: Game, id: string, face: number): Outcome => {
  const isTaken = atTable(game).some(person => person.id !== id && person.face === face);
  return isTaken ? "faceTaken" : withPerson(game, id, { face });
};

// why: a name is typed in a hurry, and a wrong one would stay on the big screen the whole evening.
export const rename = (game: Game, id: string, wanted: string): Outcome => {
  const name = tidyName(wanted).slice(0, MAX_NAME);
  if (name === "") return "nameEmpty";
  if (personAt(game, id) === undefined) return "unknownPerson";
  const isTaken = atTable(game).some(person => person.id !== id && isSameText(person.name, name));
  return isTaken ? "nameTaken" : withPerson(game, id, { name });
};

// why: only the latest awards can be taken back, and a room that lives for weeks must not grow without end.
const LEDGER_LENGTH = 500;

const withPoints = (people: Person[], { person: id, points }: Award) =>
  people.map(person => (person.id === id ? { ...person, points: oneDecimal(person.points + points) } : person));

const addGain = (gains: Round["gains"], { person, points }: Award) => ({
  ...gains,
  [person]: Math.max(0, (gains[person] ?? 0) + points),
});

// what: a round remembers what each person took in it, whether the game gave the points or the host did by hand.
const withGains = ({ stage }: Game, awards: Award[]) => {
  const add = (round: Round): Round => ({ ...round, gains: awards.reduce(addGain, round.gains) });
  if (stage?.kind === "turn" && stage.round !== null) return { ...stage, round: add(stage.round) };
  return stage !== null && "gains" in stage ? { ...stage, gains: awards.reduce(addGain, stage.gains) } : stage;
};

// why: points that do not count yet are only in the ledger, so those are never dropped.
const longest = (ledger: Award[]) => {
  const extra = ledger.length - LEDGER_LENGTH;
  return extra <= 0 ? ledger : ledger.filter(({ lap }, at) => at >= extra || lap !== undefined);
};

export const award = (game: Game, awards: Award[]): Game => ({
  ...game,
  people: awards.filter(({ lap }) => lap === undefined).reduce(withPoints, game.people),
  ledger: longest([...game.ledger, ...awards]),
  stage: withGains(game, awards),
});

export const undoAward = (game: Game): Game => {
  const last = game.ledger.at(-1);
  if (last === undefined) return game;

  const back = { person: last.person, points: -last.points };
  const people = last.lap === undefined ? withPoints(game.people, back) : game.people;
  return { ...game, people, ledger: game.ledger.slice(0, -1), stage: withGains(game, [back]) };
};

export const clearPoints = (game: Game): Game =>
  withoutEmptySeats({
    ...game,
    ledger: [],
    excused: [],
    people: game.people.map(person => ({ ...person, points: 0 })),
  });
