import { pickOne } from "#game/chance.ts";
import { FACES, MAX_NAME } from "#game/rules.ts";
import { isSameName, tidyName } from "#game/same-text.ts";
import type { Award, Context, Game, Outcome, Person, Round } from "#game/types.ts";

const oneDecimal = (value: number) => Math.round(value * 10) / 10;

export const average = (values: number[]) =>
  oneDecimal(values.reduce((total, value) => total + value, 0) / values.length);

export const atTable = (game: Game) => game.people.filter(person => !person.isGone);

export const personAt = (game: Game, id: string) => atTable(game).find(person => person.id === id);

export const personOn = (game: Game, device: string) => atTable(game).find(person => person.device === device);

export const phonesHere = (game: Game, { present }: Context) =>
  atTable(game).filter(({ device }) => device !== null && present.has(device));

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

// why: someone who joins late starts from the fewest turns at the table, not from zero, so they get one turn per lap.
const fewestTurns = (people: Person[]) => (people.length === 0 ? 0 : Math.min(...people.map(({ turns }) => turns)));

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

const newSeat = (game: Game, { name, device }: Newcomer, context: Context): Game => {
  const turns = fewestTurns(atTable(game));
  const leftBefore = game.people.find(person => person.isGone && isSameName(person.name, name));
  if (leftBefore !== undefined) return withPerson(game, leftBefore.id, { name, device, turns, isGone: false });

  const face = freeFace(game, context.random);
  const person: Person = { id: context.newId(), name, face, device, isGone: false, points: 0, turns };
  return { ...game, people: [...game.people, person] };
};

export const sit = (game: Game, newcomer: Newcomer, context: Context): Outcome => {
  const name = tidyName(newcomer.name).slice(0, MAX_NAME);
  if (name === "") return "nameEmpty";
  if (newcomer.device !== null && personOn(game, newcomer.device) !== undefined) return "alreadySeated";

  const people = atTable(game);
  const sitting = people.find(person => isSameName(person.name, name));
  if (sitting !== undefined) return takeSeat(game, newcomer, sitting, context);
  return people.length < game.settings.seats ? newSeat(game, { ...newcomer, name }, context) : "tableFull";
};

const isSpeaking = ({ stage }: Game, id: string) =>
  stage?.kind === "turn" && stage.phase !== "done" && stage.speaker === id;

export const leave = (game: Game, id: string): Outcome => {
  if (personAt(game, id) === undefined) return "unknownPerson";

  const left = withPerson(game, id, { isGone: true, device: null });
  return isSpeaking(game, id) ? { ...left, stage: null } : left;
};

// why: a person who left keeps their row while they have points, and disappears with the next stage when they do not.
export const withoutEmptySeats = (game: Game): Game => ({
  ...game,
  people: game.people.filter(({ isGone, points }) => !isGone || points !== 0),
});

export const chooseFace = (game: Game, id: string, face: number): Outcome => {
  const isTaken = atTable(game).some(person => person.id !== id && person.face === face);
  return isTaken ? "faceTaken" : withPerson(game, id, { face });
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
const withGains = ({ stage }: Game, awards: Award[]) =>
  stage?.kind === "round" ? { ...stage, gains: awards.reduce(addGain, stage.gains) } : stage;

export const award = (game: Game, awards: Award[]): Game => ({
  ...game,
  people: awards.reduce(withPoints, game.people),
  ledger: [...game.ledger, ...awards].slice(-LEDGER_LENGTH),
  stage: withGains(game, awards),
});

export const undoAward = (game: Game): Game => {
  const last = game.ledger.at(-1);
  if (last === undefined) return game;

  const back = { person: last.person, points: -last.points };
  const people = withPoints(game.people, back);
  return { ...game, people, ledger: game.ledger.slice(0, -1), stage: withGains(game, [back]) };
};

export const clearPoints = (game: Game): Game =>
  withoutEmptySeats({ ...game, ledger: [], people: game.people.map(person => ({ ...person, points: 0 })) });
