import { drawFresh } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { isExcused, withoutAbsent } from "#game/excused.ts";
import type { SecretTurn } from "#game/in-hand.ts";
import { heldIn, pay, queueFor, returnTurn, spendTurn } from "#game/lap.ts";
import type { Sketch } from "#game/party-types.ts";
import { atTable, personAt, phonesHere, withoutEmptySeats, withPerson } from "#game/people.ts";
import { hasRudeWord } from "#game/rude-text.ts";
import {
  ARTIST_POINTS,
  FEWEST_AT_PARTY,
  LATER_SKETCH_POINTS,
  MOST_ARTIST_POINTS,
  SETTLE_MS,
  SKETCH_POINTS,
  SKETCH_SECONDS,
  SKETCH_TRIES_SHOWN,
} from "#game/rules.ts";
import { isSameAnswer, isWithin } from "#game/same-text.ts";
import { tapTime } from "#game/tap-time.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";

const onStage = (game: Game, stage: Sketch, change: Partial<Sketch>): Game => ({
  ...game,
  stage: { ...stage, ...change },
});

const over = (game: Game, stage: Sketch): Game => onStage(game, stage, { step: "over", endsAt: null, left: null });

const readyFor = (game: Game, next: Pick<Sketch, "id" | "no" | "queue" | "gains">): Game | null => {
  const [artist, ...rest] = next.queue.filter(person => personAt(game, person) !== undefined);
  if (artist === undefined || atTable(game).length < FEWEST_AT_PARTY) return null;
  const { id, no, gains } = next;
  const stage: Sketch = {
    kind: "sketch",
    id,
    step: "ready",
    no,
    total: no + rest.length,
    queue: rest,
    artist,
    card: null,
    isSwapped: false,
    paper: "",
    holder: null,
    found: {},
    tries: [],
    endsAt: null,
    left: null,
    gains,
  };
  return { ...game, stage };
};

export const startSketch = (game: Game, context: Context): Outcome => {
  const table = withoutAbsent(withoutEmptySeats(game), "sketch", context);
  if (atTable(table).length < FEWEST_AT_PARTY) return "needsThreePlayers";
  if (context.bank.sketches.length === 0) return "nothingLeft";
  // why: whoever missed their turn when a round was stopped has it in the next one.
  const next = {
    id: context.newId(),
    no: 1,
    queue: queueFor(table, "sketch", context.random),
    gains: heldIn(table, "sketch"),
  };
  return readyFor(table, next) ?? "needsThreePlayers";
};

const goOn = (game: Game, stage: Sketch): Game => readyFor(game, { ...stage, no: stage.no + 1 }) ?? over(game, stage);

export const secretOfSketch = ({ step, artist, holder }: Sketch): SecretTurn => ({
  person: artist,
  isReady: step === "ready",
  isSecretOut: step === "shown" || step === "over",
  holder,
});

const withCard = (game: Game, stage: Sketch, { bank, random, newId }: Context): Outcome => {
  const drawn = drawFresh({ items: bank.sketches, used: game.used.sketches, level: game.settings.level, random });
  if (drawn === null) return "nothingLeft";
  const used = { ...game.used, sketches: drawn.used };
  return onStage({ ...game, used }, stage, { card: drawn.item, paper: newId() });
};

export const beginSketch = (game: Game, stage: Sketch, holder: string | null, context: Context): Outcome => {
  if (stage.step !== "ready") return "movedOn";
  const counted = notePlayed(spendTurn(game, "sketch", stage.artist), "sketch", context);
  const endsAt = context.now + SKETCH_SECONDS * 1000;
  return withCard(counted, { ...stage, step: "drawing", holder, endsAt }, context);
};

// why: nobody may hunt for an easy word, and whoever has begun to guess has seen something of this one.
export const changeSketch = (game: Game, stage: Sketch, context: Context): Outcome => {
  if (stage.step !== "drawing" || stage.isSwapped) return "movedOn";
  if (Object.keys(stage.found).length > 0) return "late";
  const endsAt = context.now + SKETCH_SECONDS * 1000;
  return withCard(game, { ...stage, isSwapped: true, tries: [], endsAt, left: null }, context);
};

export const takeSketch = (game: Game, stage: Sketch, device: string): Outcome =>
  stage.step === "drawing" ? onStage(game, stage, { holder: device }) : "movedOn";

const inOrder = ({ found }: Sketch) =>
  Object.entries(found)
    .sort(([, a], [, b]) => a - b)
    .map(([person]) => person);

const awardsOf = (game: Game, stage: Sketch): Award[] => {
  const knew = inOrder(stage).filter(person => personAt(game, person) !== undefined);
  const guessed = knew.map((person, place) => ({ person, points: SKETCH_POINTS[place] ?? LATER_SKETCH_POINTS }));
  const drawn = Math.min(knew.length * ARTIST_POINTS, MOST_ARTIST_POINTS);
  const isHere = personAt(game, stage.artist) !== undefined;
  return drawn > 0 && isHere ? [...guessed, { person: stage.artist, points: drawn }] : guessed;
};

const show = (game: Game, stage: Sketch): Game => {
  const shown: Sketch = { ...stage, step: "shown", endsAt: null, left: null };
  return pay({ ...game, stage: shown }, "sketch", awardsOf(game, shown));
};

interface SketchGuess {
  person: string;
  text: string;
  at: number;
}

export const guessSketch = (
  game: Game,
  stage: Sketch,
  { person, text, at }: SketchGuess,
  context: Context
): Outcome => {
  const { step, card, found, tries, artist, endsAt } = stage;
  const tappedAt = tapTime(at, context.now);
  if (card === null || endsAt === null) return "late";
  if (step !== "drawing" || tappedAt > endsAt) return "late";
  if (person === artist || personAt(game, person) === undefined) return "movedOn";
  if (person in found) return "alreadyAnswered";
  if ([card.word, ...card.alike].some(word => isSameAnswer(text, word))) {
    return onStage(game, stage, { found: { ...found, [person]: tappedAt } });
  }
  if (hasRudeWord(text)) return "notNice";
  // why: «باب البيت» for a door would put the word on everyone's screen among the wrong guesses.
  if ([card.word, ...card.alike].some(word => isWithin(word, text))) return "nearlyIt";
  // why: the wrong guesses are half of the fun, so the latest of them stand beside the drawing.
  return onStage(game, stage, { tries: [...tries, { id: context.newId(), person, text }].slice(-SKETCH_TRIES_SHOWN) });
};

// what: around one phone they call it out, and whoever draws presses the name of the first who knew it.
export const knewSketch = (game: Game, stage: Sketch, person: string, { now }: Context): Outcome => {
  if (stage.step !== "drawing") return "late";
  if (person === stage.artist || personAt(game, person) === undefined) return "movedOn";
  return show(game, { ...stage, found: { [person]: now } });
};

// why: somebody called it out in the last seconds, and the time it takes to find their name is not theirs to lose.
export const nameSketch = (game: Game, stage: Sketch, isNaming: boolean, { now }: Context): Outcome => {
  const { step, endsAt, left } = stage;
  if (step !== "drawing") return "late";
  if (isNaming) return endsAt === null ? game : onStage(game, stage, { endsAt: null, left: Math.max(0, endsAt - now) });
  return left === null ? game : onStage(game, stage, { endsAt: now + left, left: null });
};

// what: the host goes on without waiting for the clock.
export const pushSketch = (game: Game, stage: Sketch): Outcome => {
  if (stage.step === "drawing") return show(game, stage);
  return stage.step === "shown" ? goOn(game, stage) : "movedOn";
};

// why: whoever stepped out has their turn at the end of the round.
export const passArtist = (game: Game, stage: Sketch): Outcome => {
  if (stage.step !== "ready" || stage.queue.length === 0) return "movedOn";
  const queue = isExcused(game, "sketch", stage.artist) ? stage.queue : [...stage.queue, stage.artist];
  return readyFor(withPerson(game, stage.artist, { isPassed: true }), { ...stage, queue }) ?? "movedOn";
};

export const goOnWithoutArtist = (game: Game, stage: Sketch): Game => goOn(game, { ...stage, no: stage.no - 1 });

export const stopSketch = (game: Game, stage: Sketch): Game => {
  const { step, no, artist } = stage;
  const left = step === "drawing" ? returnTurn(game, "sketch", artist) : game;
  return no > 1 || step === "shown" ? over(left, stage) : { ...left, stage: null };
};

const doEveryoneKnow = (game: Game, { artist, found }: Sketch, context: Context) => {
  const guessers = phonesHere(game, context).filter(({ id }) => id !== artist);
  return guessers.length > 0 && guessers.every(({ id }) => id in found);
};

export const stepSketch = (game: Game, stage: Sketch, context: Context): Game => {
  const { step, artist, endsAt } = stage;
  if (step === "shown" || step === "over") return game;
  if (atTable(game).length < FEWEST_AT_PARTY) return stopSketch(game, stage);
  if (personAt(game, artist) === undefined) return goOnWithoutArtist(game, stage);
  if (step === "ready") return game;
  const isLate = endsAt !== null && context.now >= endsAt + SETTLE_MS;
  return isLate || doEveryoneKnow(game, stage, context) ? show(game, stage) : game;
};
