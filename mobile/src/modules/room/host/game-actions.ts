import type { Observable } from "@legendapp/state";

import {
  addPoints,
  changeTopic,
  clearPoints,
  closeTalk,
  drawTurn,
  isPuzzleKind,
  isQuizKind,
  isTalkDeck,
  nextQuizQuestion,
  selectSegment,
  startFast,
  startPuzzles,
  startQuiz,
  startTalk,
  stopFast,
  stopPuzzles,
  stopQuiz,
  undoPoints,
  type Blocked,
  type Game,
  type Inputs,
  type Prepared,
  type Segment,
  type Step,
} from "@/modules/game";
import type { Director } from "@/modules/room/host/director";
import type { Saver } from "@/modules/room/host/saver";
import type { Notify } from "@/modules/room/room-state";
import type { HostState, RoomState } from "@/modules/room/room.types";
import { formatError } from "@/utils/format-error";

const MANUAL_POINTS = 10;

const BLOCKED_NOTICE: Record<Blocked, string> = {
  noPlayers: "ما فيه لاعبين مسجلين",
  needsTwoPlayers: "كلمة طيبة تحتاج لاعبين اثنين على الأقل",
  noContent: "ما فيه محتوى لهذي الفقرة",
};

const stopRound = (game: Game) => {
  if (isQuizKind(game.mode)) return stopQuiz(game);
  return game.mode === "fast" ? stopFast(game) : stopPuzzles(game);
};

const revealStep = (segment: Segment): Step => {
  if (isTalkDeck(segment)) return { type: "closeRating" };
  if (isQuizKind(segment)) return { type: "revealQuiz" };
  return { type: segment === "fast" ? "revealFast" : "revealPuzzle" };
};

interface GameActionsOptions {
  state$: Observable<RoomState>;
  host$: Observable<HostState>;
  saver: Saver;
  director: Director;
  inputs: () => Inputs;
  notify: Notify;
}

export const createGameActions = ({ state$, host$, saver, director, inputs, notify }: GameActionsOptions) => {
  const game = () => state$.game.peek();
  const content = () => host$.content.peek();

  const commitOrExplain = (drawn: Game | Blocked) => {
    if (typeof drawn === "string") notify(BLOCKED_NOTICE[drawn]);
    else saver.commit(drawn);
  };

  const openSecretRound = async (start: (game: Game) => Prepared) => {
    if (start(game()).secret === null) {
      notify(BLOCKED_NOTICE.noContent);
      return;
    }
    try {
      await director.open(start);
    } catch {
      notify("ما قدرت أجهز السؤال");
    }
  };

  return {
    selectSegment: (segment: Segment) => {
      saver.commit(selectSegment(game(), segment));
    },
    drawTurn: () => {
      commitOrExplain(drawTurn(game(), content(), inputs()));
    },
    changeTopic: () => {
      saver.commit(changeTopic(game(), content(), inputs()));
    },
    startTalk: () => {
      saver.commit(startTalk(game(), inputs().now));
    },
    stopTalk: () => {
      saver.commit(closeTalk(game(), inputs().now));
    },
    startRound: async () => {
      const { mode } = game();
      if (isQuizKind(mode)) commitOrExplain(startQuiz(game(), content(), inputs()));
      else if (mode === "fast") await openSecretRound(current => startFast(current, content(), inputs()));
      else if (isPuzzleKind(mode)) await openSecretRound(current => startPuzzles(current, content(), inputs()));
    },
    revealNow: async () => {
      try {
        await director.reveal(revealStep(game().mode));
      } catch (error) {
        notify(formatError(error));
      }
    },
    nextPoll: () => {
      saver.commit(nextQuizQuestion(game(), content(), inputs()));
    },
    stopRound: () => {
      saver.commit(stopRound(game()));
    },
    givePoints: (name: string) => {
      saver.commit(addPoints(game(), name, MANUAL_POINTS));
    },
    undoPoints: () => {
      saver.commit(undoPoints(game()));
    },
    clearPoints: () => {
      saver.commit(clearPoints(game()));
    },
  };
};
