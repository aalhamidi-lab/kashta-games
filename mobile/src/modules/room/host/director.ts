import type { Observable } from "@legendapp/state";

import {
  closeRating,
  closeTalk,
  nextFastQuestion,
  nextPuzzle,
  nextQuizQuestion,
  nextStep,
  revealFast,
  revealPuzzle,
  revealQuiz,
  showLetters,
  subjectOf,
  type Game,
  type Inputs,
  type Prepared,
  type Step,
} from "@/modules/game";
import type { Clock } from "@/modules/room/clock";
import type { Saver } from "@/modules/room/host/saver";
import type { HostState, HostTransport, RoomState } from "@/modules/room/room.types";

const RETRY_AFTER_MS = 1500;

interface DirectorOptions {
  state$: Observable<RoomState>;
  host$: Observable<HostState>;
  clock: Pick<Clock, "now">;
  transport: Pick<HostTransport, "answersTo" | "outcomeOf" | "ratingsFor" | "saveSecret">;
  saver: Saver;
  inputs: () => Inputs;
}

export const createDirector = ({ state$, host$, clock, transport, saver, inputs }: DirectorOptions) => {
  let isBusy = false;
  let retryAt = 0;

  const game = () => state$.game.peek();
  const content = () => host$.content.peek();

  // why: a tap while the secret travels changes the game, and a question drawn for the old game would undo that tap.
  const ask = async (draw: (game: Game) => Prepared) => {
    const before = saver.changeCount();
    const drawn = draw(game());
    if (drawn.secret !== null) await transport.saveSecret(drawn.secret);

    const isUndisturbed = saver.changeCount() === before;
    if (isUndisturbed) saver.commit(drawn.game);
    return isUndisturbed;
  };

  const settle = async <Result>(
    read: (subject: string) => Promise<Result>,
    reveal: (game: Game, result: Result) => Game
  ) => {
    const subject = subjectOf(game());
    if (subject === null) return;

    const result = await read(subject);
    if (subjectOf(game()) === subject) saver.commit(reveal(game(), result));
  };

  const run = async (step: Step) => {
    const { bank } = content();
    switch (step.type) {
      case "closeTalk":
        saver.commit(closeTalk(game(), clock.now()));
        break;
      case "closeRating":
        await settle(transport.ratingsFor, closeRating);
        break;
      case "revealQuiz":
        await settle(transport.answersTo, (current, answers) => revealQuiz(current, answers, bank, clock.now()));
        break;
      case "nextQuiz":
        saver.commit(nextQuizQuestion(game(), content(), inputs()));
        break;
      case "revealFast":
        await settle(transport.outcomeOf, (current, { winner }) => revealFast(current, winner, bank, clock.now()));
        break;
      case "nextFast":
        await ask(current => nextFastQuestion(current, content(), inputs()));
        break;
      case "revealPuzzle":
        await settle(transport.outcomeOf, (current, outcome) => revealPuzzle(current, outcome, bank, clock.now()));
        break;
      case "nextPuzzle":
        await ask(current => nextPuzzle(current, content(), inputs()));
        break;
      case "showLetters":
        saver.commit(showLetters(game(), step.count, bank));
        break;
    }
  };

  const work = async (job: () => Promise<unknown>) => {
    if (isBusy) return;

    isBusy = true;
    try {
      await job();
    } finally {
      isBusy = false;
    }
  };

  const askUntilHeard = async (draw: (game: Game) => Prepared): Promise<void> => {
    if (!(await ask(draw))) await askUntilHeard(draw);
  };

  return {
    isBusy: () => isBusy,
    reveal: (step: Step) => work(() => run(step)),
    open: (draw: (game: Game) => Prepared) => work(() => askUntilHeard(draw)),
    tick: async () => {
      if (!saver.isSettled() || clock.now() < retryAt) return;

      const step = nextStep(game(), state$.signals.peek(), clock.now());
      if (step === null) return;
      try {
        await work(() => run(step));
      } catch {
        retryAt = clock.now() + RETRY_AFTER_MS;
      }
    },
  };
};

export type Director = ReturnType<typeof createDirector>;
