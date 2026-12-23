import { activeCategories, type Bank, type Content } from "@/modules/content";
import type { FastRound, Game, Inputs, Secret, Winner } from "@/modules/game/game.types";
import { drawQuestion, optionsOf, REVEAL_PAUSE_MS } from "@/modules/game/quiz";
import { addPoints } from "@/modules/game/scores";

export const COUNTDOWN_MS = 3000;
const FAST_POINTS = 10;
const FAST_WRONG_OPTIONS = 5;

// why: the server judges these answers itself, so it needs the secret before players see the question.
export interface Prepared {
  game: Game;
  secret: Secret | null;
}

export const nextFastQuestion = (game: Game, content: Content, inputs: Inputs): Prepared => {
  const round = game.fast;
  if (round === null) return { game, secret: null };

  const { bank, settings } = content;
  const drawn = drawQuestion(game, content, activeCategories(bank.questions, settings.cats), inputs.random);
  if (drawn === null) return { game: { ...game, fast: { ...round, active: false, q: null } }, secret: null };

  const { question, k } = drawn;
  const rid = inputs.newId();
  const opts = optionsOf(question, FAST_WRONG_OPTIONS, inputs.random);
  const go = inputs.now + COUNTDOWN_MS;
  const q = {
    rid,
    k,
    c: question.category,
    q: question.text,
    opts,
    secs: settings.qtime,
    go,
    end: go + settings.qtime * 1000,
    done: false,
    a: null,
    winner: null,
  };
  return {
    game: { ...drawn.game, fast: { ...round, n: round.n + 1, q } },
    secret: { rid, i: opts.indexOf(question.answer) },
  };
};

export const startFast = (game: Game, content: Content, inputs: Inputs): Prepared => {
  const round: FastRound = { active: true, total: content.settings.fcount, n: 0, q: null };
  return nextFastQuestion({ ...game, mode: "fast", fast: round }, content, inputs);
};

export const revealFast = (game: Game, winner: Winner | null, bank: Bank, now: number): Game => {
  const round = game.fast;
  if (!round?.q || round.q.done) return game;

  const source = bank.questions[round.q.k];
  const q = {
    ...round.q,
    done: true,
    a: source?.answer ?? null,
    ref: source?.reference ?? "",
    winner: winner?.name ?? null,
  };
  const active = round.active && round.n < round.total;
  const scored = winner === null ? game : addPoints(game, winner.name, FAST_POINTS);
  return { ...scored, fast: { ...round, active, next: now + REVEAL_PAUSE_MS, q } };
};

export const stopFast = (game: Game): Game => {
  const round = game.fast;
  if (round === null) return game;
  return { ...game, fast: { ...round, active: false, q: round.q?.done === true ? round.q : null } };
};
