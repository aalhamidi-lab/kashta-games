import { drawFresh, type Random } from "#game/chance.ts";
import { notePlayed } from "#game/closing.ts";
import { isExcused, withoutAbsent } from "#game/excused.ts";
import type { SecretTurn } from "#game/in-hand.ts";
import { heldIn, pay, queueFor, returnTurn, spendTurn } from "#game/lap.ts";
import { hasNumberWord } from "#game/number-words.ts";
import type { Dial } from "#game/party-types.ts";
import { atTable, personAt, withoutEmptySeats, withPerson } from "#game/people.ts";
import { hasRudeWord } from "#game/rude-text.ts";
import {
  AIM_SECONDS,
  DIAL_ZONES,
  FEWEST_AT_PARTY,
  GIVER_POINTS,
  HINT_SECONDS,
  MOST_GIVER_POINTS,
  SETTLE_MS,
  TARGET_EDGE,
} from "#game/rules.ts";
import { isWithin } from "#game/same-text.ts";
import type { Award, Context, Game, Outcome } from "#game/types.ts";
import { endOf } from "#game/writers.ts";

const WHOLE_DIAL = 100;
// why: «آيس كريم» is one thing in two words, and a sentence would say too much.
const MOST_HINT_WORDS = 2;

const onStage = (game: Game, stage: Dial, change: Partial<Dial>): Game => ({
  ...game,
  stage: { ...stage, ...change },
});

const over = (game: Game, stage: Dial): Game => onStage(game, stage, { step: "over", endsAt: null });

const readyFor = (game: Game, next: Pick<Dial, "id" | "no" | "queue" | "gains">): Game | null => {
  const [giver, ...rest] = next.queue.filter(person => personAt(game, person) !== undefined);
  if (giver === undefined || atTable(game).length < FEWEST_AT_PARTY) return null;
  const { id, no, gains } = next;
  const stage: Dial = {
    kind: "dial",
    id,
    step: "ready",
    no,
    total: no + rest.length,
    queue: rest,
    giver,
    ends: null,
    target: 0,
    isSwapped: false,
    holder: null,
    hint: "",
    order: [],
    aims: {},
    leans: {},
    endsAt: null,
    gains,
  };
  return { ...game, stage };
};

export const startDial = (game: Game, context: Context): Outcome => {
  const table = withoutAbsent(withoutEmptySeats(game), "dial", context);
  if (atTable(table).length < FEWEST_AT_PARTY) return "needsThreePlayers";
  if (context.bank.dials.length === 0) return "nothingLeft";
  // why: whoever missed their turn when a round was stopped has it in the next one.
  const next = {
    id: context.newId(),
    no: 1,
    queue: queueFor(table, "dial", context.random),
    gains: heldIn(table, "dial"),
  };
  return readyFor(table, next) ?? "needsThreePlayers";
};

const goOn = (game: Game, stage: Dial): Game => readyFor(game, { ...stage, no: stage.no + 1 }) ?? over(game, stage);

export const secretOfDial = ({ step, giver, holder }: Dial): SecretTurn => ({
  person: giver,
  isReady: step === "ready",
  // why: once the word is out the phone may go on, and nobody has to take the secret over any more.
  isSecretOut: step !== "ready" && step !== "hinting",
  holder,
});

// why: the whole of the nearest zone has to lie on the dial, at either end.
const drawTarget = (random: Random) => TARGET_EDGE + Math.floor(random() * (WHOLE_DIAL - 2 * TARGET_EDGE + 1));

const withEnds = (game: Game, stage: Dial, { bank, random, now }: Context): Outcome => {
  const drawn = drawFresh({ items: bank.dials, used: game.used.dials, level: game.settings.level, random });
  if (drawn === null) return "nothingLeft";
  return onStage({ ...game, used: { ...game.used, dials: drawn.used } }, stage, {
    ends: drawn.item,
    target: drawTarget(random),
    endsAt: now + HINT_SECONDS * 1000,
  });
};

export const beginDial = (game: Game, stage: Dial, holder: string | null, context: Context): Outcome => {
  if (stage.step !== "ready") return "movedOn";
  const counted = notePlayed(spendTurn(game, "dial", stage.giver), "dial", context);
  return withEnds(counted, { ...stage, step: "hinting", holder }, context);
};

export const changeDial = (game: Game, stage: Dial, context: Context): Outcome =>
  stage.step === "hinting" && !stage.isSwapped ? withEnds(game, { ...stage, isSwapped: true }, context) : "movedOn";

export const takeDial = (game: Game, stage: Dial, device: string): Outcome =>
  stage.step === "hinting" ? onStage(game, stage, { holder: device }) : "movedOn";

const aimersIn = (game: Game, { giver }: Dial) =>
  atTable(game)
    .map(({ id }) => id)
    .filter(id => id !== giver);

export const giveHint = (game: Game, stage: Dial, text: string, context: Context): Outcome => {
  const { step, ends } = stage;
  if (step !== "hinting" || ends === null) return "late";
  // why: «٧٠ من ١٠٠» or «حار شوي» says where the needle is, and leaves nothing to think about.
  if (/[\d٠-٩]/.test(text) || hasNumberWord(text)) return "hintHasNumber";
  if (isWithin(ends.from, text) || isWithin(ends.to, text)) return "hintHasEnd";
  if (text.split(/\s+/).length > MOST_HINT_WORDS) return "hintTooLong";
  if (hasRudeWord(text)) return "notNice";
  const order = aimersIn(game, stage);
  return onStage(game, stage, { step: "aiming", hint: text, order, endsAt: endOf(game, order, AIM_SECONDS, context) });
};

interface Aim {
  person: string;
  place: number;
  isFinal: boolean;
}

// why: a needle that was moved and not fixed when the time runs out still counts where it stands.
export const aimDial = (game: Game, stage: Dial, { person, place, isFinal }: Aim): Outcome => {
  if (stage.step !== "aiming") return "late";
  if (!stage.order.includes(person)) return "movedOn";
  if (person in stage.aims) return "alreadyAnswered";
  const where = { [person]: place };
  return onStage(
    game,
    stage,
    isFinal ? { aims: { ...stage.aims, ...where } } : { leans: { ...stage.leans, ...where } }
  );
};

export const pointsForAim = (target: number, place: number) =>
  DIAL_ZONES.find(({ within }) => Math.abs(target - place) <= within)?.points ?? 0;

const awardsOf = (game: Game, { aims, target, giver }: Dial): Award[] => {
  const near = Object.entries(aims)
    .map(([person, place]) => ({ person, points: pointsForAim(target, place) }))
    .filter(({ person, points }) => points > 0 && personAt(game, person) !== undefined);
  const given = Math.min(near.length * GIVER_POINTS, MOST_GIVER_POINTS);
  const isHere = personAt(game, giver) !== undefined;
  return given > 0 && isHere ? [...near, { person: giver, points: given }] : near;
};

const show = (game: Game, stage: Dial): Game => {
  const shown: Dial = { ...stage, step: "shown", aims: { ...stage.leans, ...stage.aims }, endsAt: null };
  return pay({ ...game, stage: shown }, "dial", awardsOf(game, shown));
};

// what: the host goes on without waiting for the rest.
export const pushDial = (game: Game, stage: Dial): Outcome => {
  if (stage.step === "aiming") return show(game, stage);
  return stage.step === "shown" ? goOn(game, stage) : "movedOn";
};

// why: whoever stepped out has their turn at the end of the round.
export const passGiver = (game: Game, stage: Dial): Outcome => {
  if (stage.step !== "ready" || stage.queue.length === 0) return "movedOn";
  const queue = isExcused(game, "dial", stage.giver) ? stage.queue : [...stage.queue, stage.giver];
  return readyFor(withPerson(game, stage.giver, { isPassed: true }), { ...stage, queue }) ?? "movedOn";
};

export const goOnWithoutGiver = (game: Game, stage: Dial): Game => goOn(game, { ...stage, no: stage.no - 1 });

export const stopDial = (game: Game, stage: Dial): Game => {
  const { step, no, giver } = stage;
  const isCut = step === "hinting" || step === "aiming";
  const left = isCut ? returnTurn(game, "dial", giver) : game;
  return no > 1 || step === "shown" ? over(left, stage) : { ...left, stage: null };
};

const isDone = (game: Game, { step, order, aims, endsAt }: Dial, { now }: Context) => {
  if (endsAt !== null && now >= endsAt + SETTLE_MS) return true;
  const here = order.filter(id => personAt(game, id) !== undefined);
  return step === "aiming" && here.every(id => id in aims);
};

export const stepDial = (game: Game, stage: Dial, context: Context): Game => {
  const { step, giver } = stage;
  if (step === "shown" || step === "over") return game;
  if (atTable(game).length < FEWEST_AT_PARTY) return stopDial(game, stage);
  if (personAt(game, giver) === undefined) return goOnWithoutGiver(game, stage);
  return step !== "ready" && isDone(game, stage, context) ? show(game, stage) : game;
};
